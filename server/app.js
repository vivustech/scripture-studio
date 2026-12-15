import express from 'express'
import { createServer } from 'node:http'
import { WebSocketServer, WebSocket } from 'ws'
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SERVER_DIRECTORY = dirname(fileURLToPath(import.meta.url))
const PROJECT_DIRECTORY = dirname(SERVER_DIRECTORY)
const DIST_DIRECTORY = join(PROJECT_DIRECTORY, 'dist')

const SAVE_DEBOUNCE_MS = 300

const DEFAULT_STATE = {
  visible: true,
  scripture: {
    reference: 'John 3:16',
    text: 'For God so loved the world that He gave His only begotten Son, that whoever believes in Him should not perish but have everlasting life.',
    translation: 'NKJV',
  },
  style: {
    backgroundColor: '#202b45',
    textColor: '#ffffff',
    referenceColor: '#f5cf83',
    bannerWidth: 90,
  },
}

const DEFAULT_PREPARED_STATE = {
  passages: [
    {
      id: '4b327860-e8ad-47c1-8c2d-4bfeb123e64a',
      book: 'John',
      chapter: 3,
      verse: 16,
      reference: 'John 3:16',
      text: 'For God so loved the world that He gave His only begotten Son, that whoever believes in Him should not perish but have everlasting life.',
      translation: 'NKJV',
    },
  ],
  currentIndex: -1,
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isValidColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)
}

function normalizeBannerState(savedState, fallback = DEFAULT_STATE) {
  if (!isRecord(savedState)) {
    throw new Error('Saved banner state must be an object.')
  }

  const scripture = isRecord(savedState.scripture) ? savedState.scripture : {}
  const style = isRecord(savedState.style) ? savedState.style : {}

  return {
    visible: typeof savedState.visible === 'boolean' ? savedState.visible : fallback.visible,

    scripture: {
      reference:
        typeof scripture.reference === 'string'
          ? scripture.reference
          : fallback.scripture.reference,

      text: typeof scripture.text === 'string' ? scripture.text : fallback.scripture.text,

      translation:
        typeof scripture.translation === 'string'
          ? scripture.translation
          : fallback.scripture.translation,
    },

    style: {
      backgroundColor: isValidColor(style.backgroundColor)
        ? style.backgroundColor
        : fallback.style.backgroundColor,

      textColor: isValidColor(style.textColor) ? style.textColor : fallback.style.textColor,

      referenceColor: isValidColor(style.referenceColor)
        ? style.referenceColor
        : fallback.style.referenceColor,

      bannerWidth:
        typeof style.bannerWidth === 'number' &&
        Number.isFinite(style.bannerWidth) &&
        style.bannerWidth >= 60 &&
        style.bannerWidth <= 100
          ? style.bannerWidth
          : fallback.style.bannerWidth,
    },
  }
}

function normalizePreparedState(savedState, fallback = DEFAULT_PREPARED_STATE) {
  if (!isRecord(savedState)) {
    throw new Error('Saved prepared state must be an object.')
  }

  const sourcePassages = Array.isArray(savedState.passages)
    ? savedState.passages
    : fallback.passages

  const seenIds = new Set()

  const passages = sourcePassages
    .filter((passage) => {
      if (!isRecord(passage)) return false

      const chapter = Number(passage.chapter)
      const verse = Number(passage.verse)

      if (
        typeof passage.id !== 'string' ||
        !passage.id.trim() ||
        typeof passage.book !== 'string' ||
        !passage.book.trim() ||
        !Number.isSafeInteger(chapter) ||
        chapter < 1 ||
        !Number.isSafeInteger(verse) ||
        verse < 1
      ) {
        return false
      }

      if (seenIds.has(passage.id)) return false

      seenIds.add(passage.id)

      return true
    })
    .map((passage) => {
      const chapter = Number(passage.chapter)
      const verse = Number(passage.verse)
      const book = passage.book.trim()

      return {
        id: passage.id,
        book,
        chapter,
        verse,
        reference:
          typeof passage.reference === 'string' && passage.reference.trim()
            ? passage.reference
            : `${book} ${chapter}:${verse}`,
        text: typeof passage.text === 'string' ? passage.text : '',
        translation:
          typeof passage.translation === 'string' && passage.translation.trim()
            ? passage.translation
            : 'NKJV',
      }
    })

  const fallbackIndex = fallback.currentIndex

  const currentIndex =
    passages.length === 0
      ? -1
      : Number.isInteger(savedState.currentIndex) &&
          savedState.currentIndex >= 0 &&
          savedState.currentIndex < passages.length
        ? savedState.currentIndex
        : Number.isInteger(fallbackIndex) && fallbackIndex >= 0 && fallbackIndex < passages.length
          ? fallbackIndex
          : 0

  return {
    passages,
    currentIndex,
  }
}

export async function startServer(options = {}) {
  const HOST = options.host || process.env.HOST || '127.0.0.1'
  const PORT = options.port ?? Number(process.env.PORT || 3001)

  const DATA_DIRECTORY =
    options.dataDirectory || process.env.SCRIPTURE_STUDIO_DATA_DIR || PROJECT_DIRECTORY

  await mkdir(DATA_DIRECTORY, { recursive: true })

  const STATE_FILE = join(DATA_DIRECTORY, 'banner-state.json')
  const TEMP_STATE_FILE = `${STATE_FILE}.tmp`

  const PREPARED_STATE_FILE = join(DATA_DIRECTORY, 'prepared-state.json')
  const TEMP_PREPARED_STATE_FILE = `${PREPARED_STATE_FILE}.tmp`

  const app = express()

  app.use(express.static(DIST_DIRECTORY))

  const httpServer = createServer(app)

  const wsServer = new WebSocketServer({
    server: httpServer,
    path: '/ws',
  })

  app.use(express.json({ limit: '1mb' }))

  let bannerState = structuredClone(DEFAULT_STATE)
  let preparedState = structuredClone(DEFAULT_PREPARED_STATE)

  let bannerSaveTimer = null
  let preparedSaveTimer = null

  let saveQueue = Promise.resolve()
  let stopping = false

  async function loadStateFile(file, normalize, fallback, label) {
    try {
      const data = await readFile(file, 'utf8')
      return normalize(JSON.parse(data), fallback)
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log(`No saved ${label} found. Using defaults.`)
      } else {
        console.error(`Unable to restore ${label}:`, error.message)
      }

      return structuredClone(fallback)
    }
  }

  async function loadStates() {
    bannerState = await loadStateFile(
      STATE_FILE,
      normalizeBannerState,
      DEFAULT_STATE,
      'banner state',
    )

    preparedState = await loadStateFile(
      PREPARED_STATE_FILE,
      normalizePreparedState,
      DEFAULT_PREPARED_STATE,
      'prepared state',
    )
  }

  function queueStateSave(file, tempFile, state, label) {
    const snapshot = JSON.stringify(state, null, 2)

    saveQueue = saveQueue
      .then(async () => {
        await writeFile(tempFile, snapshot, 'utf8')
        await rename(tempFile, file)
      })
      .catch((error) => {
        console.error(`Unable to save ${label}:`, error.message)
      })
  }

  function saveBannerState() {
    clearTimeout(bannerSaveTimer)

    bannerSaveTimer = setTimeout(() => {
      queueStateSave(STATE_FILE, TEMP_STATE_FILE, bannerState, 'banner state')
    }, SAVE_DEBOUNCE_MS)
  }

  function savePreparedState() {
    clearTimeout(preparedSaveTimer)

    preparedSaveTimer = setTimeout(() => {
      queueStateSave(PREPARED_STATE_FILE, TEMP_PREPARED_STATE_FILE, preparedState, 'prepared state')
    }, SAVE_DEBOUNCE_MS)
  }

  function broadcastState(type, payload) {
    const message = JSON.stringify({ type, payload })

    wsServer.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message)
      }
    })
  }

  function broadcastBannerState() {
    broadcastState('banner:state', bannerState)
  }

  function broadcastPreparedState() {
    broadcastState('prepared:state', preparedState)
  }

  wsServer.on('connection', (socket) => {
    console.log('Client connected')

    socket.send(
      JSON.stringify({
        type: 'banner:state',
        payload: bannerState,
      }),
    )

    socket.send(
      JSON.stringify({
        type: 'prepared:state',
        payload: preparedState,
      }),
    )

    socket.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString())

        if (!isRecord(message.payload)) return

        if (message.type === 'banner:update') {
          bannerState = normalizeBannerState(
            {
              ...bannerState,
              ...message.payload,
              scripture: {
                ...bannerState.scripture,
                ...message.payload.scripture,
              },
              style: {
                ...bannerState.style,
                ...message.payload.style,
              },
            },
            bannerState,
          )

          saveBannerState()
          broadcastBannerState()
          return
        }

        if (message.type === 'prepared:update') {
          preparedState = normalizePreparedState(message.payload, preparedState)

          savePreparedState()
          broadcastPreparedState()
        }
      } catch (error) {
        console.error('Invalid WebSocket message:', error.message)
      }
    })

    socket.on('close', () => {
      console.log('Client disconnected')
    })
  })

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'scripture-studio',
    })
  })

  app.get('/{*splat}', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      return next()
    }

    res.sendFile(join(DIST_DIRECTORY, 'index.html'))
  })

  await loadStates()

  await new Promise((resolve, reject) => {
    httpServer.once('error', reject)

    httpServer.listen(PORT, HOST, () => {
      httpServer.removeListener('error', reject)
      resolve()
    })
  })

  const address = httpServer.address()
  console.log(`Application server running at http://${HOST}:${address.port}`)

  async function stopServer() {
    if (stopping) return

    stopping = true

    console.log('Saving application state...')

    clearTimeout(bannerSaveTimer)
    clearTimeout(preparedSaveTimer)

    queueStateSave(STATE_FILE, TEMP_STATE_FILE, bannerState, 'banner state')
    queueStateSave(PREPARED_STATE_FILE, TEMP_PREPARED_STATE_FILE, preparedState, 'prepared state')

    await saveQueue

    console.log('Application state saved successfully.')

    wsServer.clients.forEach((client) => {
      client.close(1001, 'Server shutting down')
    })

    await new Promise((resolve) => {
      wsServer.close(() => resolve())
    })

    await new Promise((resolve, reject) => {
      httpServer.close((error) => {
        if (error) reject(error)
        else resolve()
      })
    })

    console.log('Application server stopped.')
  }

  return {
    app,
    httpServer,
    wsServer,
    port: address.port,
    host: HOST,
    stop: stopServer,
  }
}
