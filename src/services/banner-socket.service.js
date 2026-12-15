const WS_PROTOCOL = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
const WS_URL = `${WS_PROTOCOL}//${window.location.host}/ws`

const INITIAL_RECONNECT_DELAY = 1000
const MAX_RECONNECT_DELAY = 10000

let socket = null
let reconnectTimer = null
let reconnectAttempts = 0

let pendingBannerMessage = null
let pendingPreparedMessage = null

const bannerListeners = new Set()
const preparedListeners = new Set()

function notifyListeners(listeners, state, label) {
  listeners.forEach((listener) => {
    try {
      listener(state)
    } catch (error) {
      console.error(`${label} state listener error:`, error)
    }
  })
}

function scheduleReconnect() {
  if (reconnectTimer) return

  const delay = Math.min(INITIAL_RECONNECT_DELAY * 2 ** reconnectAttempts, MAX_RECONNECT_DELAY)

  reconnectAttempts++

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    connect()
  }, delay)

  console.log(`Reconnecting to banner server in ${delay}ms`)
}

function flushPendingMessages() {
  if (socket?.readyState !== WebSocket.OPEN) return

  if (pendingBannerMessage) {
    socket.send(pendingBannerMessage)
    pendingBannerMessage = null
  }

  if (pendingPreparedMessage) {
    socket.send(pendingPreparedMessage)
    pendingPreparedMessage = null
  }
}

function connect() {
  if (
    socket &&
    (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN)
  ) {
    return
  }

  try {
    const connection = new WebSocket(WS_URL)
    socket = connection

    connection.addEventListener('open', () => {
      console.log('Connected to banner server')

      reconnectAttempts = 0
      flushPendingMessages()
    })

    connection.addEventListener('message', (event) => {
      try {
        const message = JSON.parse(event.data)

        if (message.type === 'banner:state') {
          notifyListeners(bannerListeners, message.payload, 'Banner')
        }

        if (message.type === 'prepared:state') {
          notifyListeners(preparedListeners, message.payload, 'Prepared')
        }
      } catch (error) {
        console.error('Invalid banner server response:', error)
      }
    })

    connection.addEventListener('close', () => {
      console.log('Disconnected from banner server')

      if (socket === connection) {
        socket = null
        scheduleReconnect()
      }
    })

    connection.addEventListener('error', (error) => {
      console.error('Banner WebSocket error:', error)
      connection.close()
    })
  } catch (error) {
    console.error('Unable to connect to banner server:', error)
    socket = null
    scheduleReconnect()
  }
}

function connectListener(listeners, onState) {
  if (onState) {
    listeners.add(onState)
  }

  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }

  connect()

  return () => {
    if (onState) {
      listeners.delete(onState)
    }
  }
}

export function connectBannerSocket(onState) {
  return connectListener(bannerListeners, onState)
}

export function connectPreparedSocket(onState) {
  return connectListener(preparedListeners, onState)
}

export function sendBannerUpdate(payload) {
  pendingBannerMessage = JSON.stringify({
    type: 'banner:update',
    payload,
  })

  if (socket?.readyState === WebSocket.OPEN) {
    flushPendingMessages()
    return
  }

  if (!socket || socket.readyState === WebSocket.CLOSED) {
    connect()
  }
}

export function sendPreparedUpdate(payload) {
  pendingPreparedMessage = JSON.stringify({
    type: 'prepared:update',
    payload,
  })

  if (socket?.readyState === WebSocket.OPEN) {
    flushPendingMessages()
    return
  }

  if (!socket || socket.readyState === WebSocket.CLOSED) {
    connect()
  }
}
