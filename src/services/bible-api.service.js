import {
  getCachedTranslations,
  cacheTranslations,
  getCachedBooks,
  cacheBooks,
  getCachedChapter,
  cacheChapter,
} from '@/services/scripture-cache.service'

const API_BASE_URL = 'https://bible.helloao.org/api'

async function fetchJson(url) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Bible API request failed: ${response.status} ${response.statusText}`)
  }

  return response.json()
}

async function fetchWithCache(getCached, saveCache, fetchData) {
  try {
    const cached = await getCached()

    if (cached !== null) {
      return cached
    }
  } catch (error) {
    console.warn('Scripture cache read failed:', error)
  }

  const data = await fetchData()

  try {
    await saveCache(data)
  } catch (error) {
    console.warn('Scripture cache write failed:', error)
  }

  return data
}

export function getAvailableTranslations() {
  return fetchWithCache(getCachedTranslations, cacheTranslations, () =>
    fetchJson(`${API_BASE_URL}/available_translations.json`),
  )
}

export function getBooks(translationId) {
  const id = translationId?.trim()

  if (!id) {
    throw new Error('A translation ID is required.')
  }

  return fetchWithCache(
    () => getCachedBooks(id),
    (data) => cacheBooks(id, data),
    () => fetchJson(`${API_BASE_URL}/${encodeURIComponent(id)}/books.json`),
  )
}

export async function getChapter(translationId, bookId, chapter) {
  const translation = translationId?.trim()
  const book = bookId?.trim()
  const chapterNumber = Number(chapter)

  if (!translation || !book || !Number.isSafeInteger(chapterNumber) || chapterNumber < 1) {
    throw new Error('A valid translation, book, and chapter are required.')
  }

  let data = null

  try {
    data = await getCachedChapter(translation, book, chapterNumber)
  } catch (error) {
    console.warn('Chapter cache read failed:', error)
  }

  if (data === null) {
    data = await fetchJson(
      `${API_BASE_URL}/${encodeURIComponent(translation)}/${encodeURIComponent(book)}/${chapterNumber}.simple.json`,
    )

    try {
      await cacheChapter(translation, book, chapterNumber, data)
    } catch (error) {
      console.warn('Chapter cache write failed:', error)
    }
  }

  if (Array.isArray(data?.chapter?.content)) {
    data = {
      ...data,
      chapter: {
        ...data.chapter,
        content: data.chapter.content.map((verse) => {
          if (typeof verse?.text !== 'string') return verse

          return {
            ...verse,
            text: verse.text.replace(/^\s*¶\s*/u, ''),
          }
        }),
      },
    }
  }

  return data
}
