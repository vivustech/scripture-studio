const DB_NAME = 'scripture-studio'
const DB_VERSION = 1
const STORE_NAME = 'scripture-cache'

const CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

let databasePromise = null

function isExpired(entry) {
  return !Number.isFinite(entry?.expiresAt) || entry.expiresAt <= Date.now()
}

function cleanupExpiredEntries(database) {
  return new Promise((resolve, reject) => {
    let transaction

    try {
      transaction = database.transaction(STORE_NAME, 'readwrite')

      const store = transaction.objectStore(STORE_NAME)
      const request = store.openCursor()

      request.onsuccess = () => {
        const cursor = request.result

        if (!cursor) return

        if (isExpired(cursor.value)) {
          cursor.delete()
        }

        cursor.continue()
      }

      request.onerror = () => reject(request.error)

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    } catch (error) {
      reject(error)
    }
  })
}

function openDatabase() {
  if (databasePromise) return databasePromise

  databasePromise = new Promise((resolve, reject) => {
    let request

    try {
      request = indexedDB.open(DB_NAME, DB_VERSION)
    } catch (error) {
      databasePromise = null
      reject(error)
      return
    }

    request.onupgradeneeded = () => {
      const database = request.result

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: 'key',
        })
      }
    }

    request.onsuccess = async () => {
      const database = request.result

      database.onversionchange = () => {
        database.close()
        databasePromise = null
      }

      try {
        await cleanupExpiredEntries(database)
      } catch (error) {
        console.warn('Scripture cache cleanup failed:', error)
      }

      resolve(database)
    }

    request.onerror = () => {
      databasePromise = null
      reject(request.error)
    }
  })

  return databasePromise
}

async function getEntry(key) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    let cachedData = null

    try {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      const store = transaction.objectStore(STORE_NAME)
      const request = store.get(key)

      request.onsuccess = () => {
        const entry = request.result

        if (!entry || isExpired(entry)) {
          if (entry) {
            store.delete(key)
          }

          return
        }

        cachedData = entry.data
      }

      request.onerror = () => reject(request.error)

      transaction.oncomplete = () => resolve(cachedData)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    } catch (error) {
      reject(error)
    }
  })
}

async function saveEntry(key, data) {
  const database = await openDatabase()
  const cachedAt = Date.now()

  return new Promise((resolve, reject) => {
    try {
      const transaction = database.transaction(STORE_NAME, 'readwrite')

      transaction.objectStore(STORE_NAME).put({
        key,
        data,
        cachedAt,
        expiresAt: cachedAt + CACHE_MAX_AGE_MS,
      })

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    } catch (error) {
      reject(error)
    }
  })
}

export function getCachedTranslations() {
  return getEntry('translations')
}

export function cacheTranslations(data) {
  return saveEntry('translations', data)
}

export function getCachedBooks(translationId) {
  return getEntry(`books:${translationId}`)
}

export function cacheBooks(translationId, data) {
  return saveEntry(`books:${translationId}`, data)
}

export function getCachedChapter(translationId, bookId, chapter) {
  return getEntry(`chapter:${translationId}:${bookId}:${chapter}`)
}

export function cacheChapter(translationId, bookId, chapter, data) {
  return saveEntry(`chapter:${translationId}:${bookId}:${chapter}`, data)
}

export async function clearTranslationCache(translationId) {
  const id = translationId?.trim()

  if (!id) {
    throw new Error('A translation ID is required.')
  }

  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    try {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      const store = transaction.objectStore(STORE_NAME)
      const request = store.openCursor()

      request.onsuccess = () => {
        const cursor = request.result

        if (!cursor) return

        const key = String(cursor.key)

        if (key === `books:${id}` || key.startsWith(`chapter:${id}:`)) {
          cursor.delete()
        }

        cursor.continue()
      }

      request.onerror = () => reject(request.error)

      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    } catch (error) {
      reject(error)
    }
  })
}
