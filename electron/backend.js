import { startServer } from '../server/app.js'

try {
  const server = await startServer({
    host: '127.0.0.1',
    port: 3001,
    dataDirectory: process.argv[2],
  })

  process.parentPort.postMessage({
    type: 'ready',
    port: server.port,
  })

  process.parentPort.on('message', async (event) => {
    if (event.data?.type !== 'shutdown') return

    try {
      await server.stop()

      process.parentPort.postMessage({
        type: 'stopped',
      })

      process.exit(0)
    } catch (error) {
      console.error('Backend shutdown failed:', error)
      process.exit(1)
    }
  })

  process.parentPort.on('close', async () => {
    try {
      await server.stop()
    } catch (error) {
      console.error('Backend cleanup after parent disconnection failed:', error)
    }

    process.exit(0)
  })
} catch (error) {
  console.error('Backend startup failed:', error)

  process.parentPort.postMessage({
    type: 'error',
    message: error.message,
  })

  process.exit(1)
}
