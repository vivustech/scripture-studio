const API_BASE_URL = 'https://bible.helloao.org/api'

async function request(endpoint) {
  const response = await fetch(`${API_BASE_URL}/${endpoint}`)

  if (!response.ok) {
    throw new Error(`Scripture API error: ${response.status}`)
  }

  return response.json()
}

export async function getTranslations() {
  const data = await request('available_translations.json')
  return data.translations
}

export async function getBooks(translation) {
  const data = await request(`${translation}/books.json`)
  return data.books
}

export async function getChapter(translation, book, chapter) {
  const data = await request(`${translation}/${book}/${chapter}.simple.json`)

  return data.chapter.content
    .filter((item) => item.type === 'verse')
    .map((item) => ({
      number: item.number,
      text: item.text,
    }))
}
