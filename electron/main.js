import { APP_CONFIG } from '@/config/app'
import { app, BrowserWindow, dialog, utilityProcess } from 'electron'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ELECTRON_DIRECTORY = dirname(fileURLToPath(import.meta.url))
const BACKEND_FILE = join(ELECTRON_DIRECTORY, 'backend.js')

const PORT = 3001
const APP_URL = `http://127.0.0.1:${PORT}`

let backendProcess = null
let mainWindow = null
let isQuitting = false
let shutdownTimer = null

const hasSingleInstanceLock = app.requestSingleInstanceLock()

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return

    if (mainWindow.isMinimized()) {
      mainWindow.restore()
    }

    mainWindow.focus()
  })

  app.whenReady().then(startApplication)
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 500,
    height: 900,
    minWidth: 400,
    minHeight: 650,
    title: APP_CONFIG.name,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.loadURL(APP_URL)

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function startApplication() {
  console.log(`Starting ${APP_CONFIG.name} backend...`)

  try {
    backendProcess = utilityProcess.fork(BACKEND_FILE, [app.getPath('userData')], {
      serviceName: `${APP_CONFIG.name} Backend`,
      stdio: 'inherit',
    })

    backendProcess.on('message', (message) => {
      if (message.type === 'ready') {
        console.log(`Backend ready on port ${message.port}`)
        createWindow()
      }

      if (message.type === 'error') {
        dialog.showErrorBox(
          `${APP_CONFIG.name}`,
          `Unable to start the backend:\n\n${message.message}`,
        )

        app.quit()
      }

      if (message.type === 'stopped') {
        app.quit()
      }
    })

    backendProcess.on('exit', (code) => {
      console.log(`Backend process exited with code ${code}`)
      backendProcess = null
      clearTimeout(shutdownTimer)
      shutdownTimer = null

      if (!isQuitting) {
        dialog.showErrorBox(`${APP_CONFIG.name}`, 'The application backend stopped unexpectedly.')

        app.quit()
      }
    })
  } catch (error) {
    backendProcess = null

    dialog.showErrorBox(`${APP_CONFIG.name}`, `Unable to launch the backend:\n\n${error.message}`)

    app.quit()
  }
}

app.on('before-quit', (event) => {
  if (isQuitting) return

  event.preventDefault()
  isQuitting = true

  if (!backendProcess) {
    app.quit()
    return
  }

  backendProcess.postMessage({
    type: 'shutdown',
  })

  shutdownTimer = setTimeout(() => {
    if (backendProcess) {
      backendProcess.kill()
      backendProcess = null
    }

    app.quit()
  }, 5000)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
