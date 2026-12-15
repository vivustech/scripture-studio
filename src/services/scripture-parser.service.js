const REFERENCE_PATTERN = /^(.+?)\s+(\d+)(?::(\d+)(?:\s*[-–]\s*(\d+))?)?$/i

const BOOK_ABBREVIATIONS = {
  gen: 'Genesis',
  ge: 'Genesis',
  ex: 'Exodus',
  exod: 'Exodus',
  lev: 'Leviticus',
  num: 'Numbers',
  deut: 'Deuteronomy',
  deut: 'Deuteronomy',
  josh: 'Joshua',
  judg: 'Judges',
  ruth: 'Ruth',

  '1 sam': '1 Samuel',
  '2 sam': '2 Samuel',
  '1 ki': '1 Kings',
  '2 ki': '2 Kings',
  '1 kings': '1 Kings',
  '2 kings': '2 Kings',
  '1 chr': '1 Chronicles',
  '2 chr': '2 Chronicles',
  ezra: 'Ezra',
  neh: 'Nehemiah',
  est: 'Esther',

  job: 'Job',
  ps: 'Psalms',
  psa: 'Psalms',
  prov: 'Proverbs',
  eccl: 'Ecclesiastes',
  song: 'Song of Solomon',
  sos: 'Song of Solomon',
  isa: 'Isaiah',
  jer: 'Jeremiah',
  lam: 'Lamentations',
  ezek: 'Ezekiel',
  dan: 'Daniel',

  hos: 'Hosea',
  joel: 'Joel',
  amos: 'Amos',
  obad: 'Obadiah',
  jonah: 'Jonah',
  mic: 'Micah',
  nah: 'Nahum',
  hab: 'Habakkuk',
  zeph: 'Zephaniah',
  hag: 'Haggai',
  zech: 'Zechariah',
  mal: 'Malachi',

  matt: 'Matthew',
  mt: 'Matthew',
  mk: 'Mark',
  mrk: 'Mark',
  lk: 'Luke',
  jn: 'John',
  joh: 'John',
  acts: 'Acts',
  rom: 'Romans',

  '1 cor': '1 Corinthians',
  '2 cor': '2 Corinthians',
  '1 co': '1 Corinthians',
  '2 co': '2 Corinthians',
  gal: 'Galatians',
  eph: 'Ephesians',
  phil: 'Philippians',
  col: 'Colossians',

  '1 thess': '1 Thessalonians',
  '2 thess': '2 Thessalonians',
  '1 thes': '1 Thessalonians',
  '2 thes': '2 Thessalonians',
  '1 tim': '1 Timothy',
  '2 tim': '2 Timothy',
  tit: 'Titus',
  phlm: 'Philemon',
  heb: 'Hebrews',
  jas: 'James',
  '1 pet': '1 Peter',
  '2 pet': '2 Peter',
  '1 pe': '1 Peter',
  '2 pe': '2 Peter',
  '1 jn': '1 John',
  '2 jn': '2 John',
  '3 jn': '3 John',
  jude: 'Jude',
  rev: 'Revelation',
}

export function parseScriptureReference(value) {
  if (typeof value !== 'string' || !value.trim()) return null

  const normalized = value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*:\s*/g, ':')
    .replace(/\s*[-–]\s*/g, '-')
    .replace(/-$/, '')

  const match = normalized.match(REFERENCE_PATTERN)

  if (!match) return null

  const [, book, chapter, startVerse, endVerse] = match

  const parsedChapter = Number(chapter)
  const parsedStart = startVerse ? Number(startVerse) : null
  const parsedEnd = endVerse ? Number(endVerse) : parsedStart

  if (!Number.isInteger(parsedChapter) || parsedChapter < 1) {
    return null
  }

  if (parsedStart !== null && (!Number.isInteger(parsedStart) || parsedStart < 1)) {
    return null
  }

  if (parsedEnd !== null && (!Number.isInteger(parsedEnd) || parsedEnd < parsedStart)) {
    return null
  }

  const normalizedBook = book.trim().toLowerCase()

  return {
    book:
      BOOK_ABBREVIATIONS[normalizedBook] ||
      book.trim().replace(/\b\w/g, (char) => char.toUpperCase()),
    chapter: parsedChapter,
    startVerse: parsedStart,
    endVerse: parsedEnd,
  }
}
