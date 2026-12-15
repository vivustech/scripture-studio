import { startServer } from './app.js'

let server = null
let shuttingDown = false

async function shutdown(signal) {
  if (shuttingDown) return

  shuttingDown = true
  console.log(`Received ${signal}`)

  try {
    await server?.stop()
    process.exit(0)
  } catch (error) {
    console.error('Unable to shut down application server:', error)
    process.exit(1)
  }
}

try {
  server = await startServer()

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
} catch (error) {
  console.error('Unable to start application server:', error)
  process.exit(1)
}
