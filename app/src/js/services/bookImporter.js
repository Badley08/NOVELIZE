const SUPPORTED_EXTENSIONS = new Set(['epub', 'pdf', 'docx', 'txt', 'md', 'markdown', 'cbz'])

function extensionOf(name) {
  return name.split('.').pop()?.toLowerCase() ?? ''
}

function readableTitle(fileName) {
  return fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Livre sans titre'
}

function splitTextIntoChapters(text) {
  const normalized = text.replace(/\r\n?/g, '\n').trim()
  if (!normalized) return []

  const parts = normalized.split(/(?=^(?:#{1,3}\s+.+|chapitre\s+\S.*|chapter\s+\S.*|prologue\b|épilogue\b).*$)/gim)
    .map((part) => part.trim())
    .filter(Boolean)

  const source = parts.length > 1 ? parts : [normalized]
  return source.flatMap((part, index) => {
    const lines = part.split('\n')
    const heading = lines[0].match(/^(?:#{1,3}\s+)?(.+)$/)?.[1]?.trim()
    const hasHeading = /^(?:#{1,3}\s+|chapitre\s+\S|chapter\s+\S|prologue\b|épilogue\b)/i.test(lines[0])
    const body = (hasHeading ? lines.slice(1) : lines).join('\n').trim() || lines[0]
    const textPages = body.match(/[\s\S]{1,7000}(?:\s|$)/g) ?? [body]

    return textPages.map((content, pageIndex) => ({
      title: textPages.length > 1 ? `${heading || `Partie ${index + 1}`} · ${pageIndex + 1}` : heading || `Partie ${index + 1}`,
      text: content.trim(),
      images: [],
    }))
  }).filter((chapter) => chapter.text)
}

async function blobToDataUrl(blob) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null)
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(blob)
  })
}

async function importEpub(file) {
  const { default: ePub } = await import('epubjs')
  const buffer = await file.arrayBuffer()
  const book = ePub(buffer)
  try {
    const [metadata] = await Promise.all([book.loaded.metadata, book.ready])
    const navigation = await book.loaded.navigation
    const titleByHref = new Map()
    const addNavigationItems = (items) => {
      for (const item of items ?? []) {
        if (item.href) titleByHref.set(item.href.split('#')[0], item.label?.trim())
        addNavigationItems(item.subitems)
      }
    }
    addNavigationItems(navigation.toc)

    let cover = null
    try {
      const coverUrl = await book.coverUrl()
      if (coverUrl) {
        const res = await fetch(coverUrl)
        if (res.ok) cover = await blobToDataUrl(await res.blob())
      }
    } catch {
      // Cover extraction is optional
    }

    const chapters = []
    for (const section of book.spine.items) {
      const doc = await section.load(book.load.bind(book))
      let text = ''
      const blocks = doc?.querySelectorAll?.('p, h1, h2, h3, h4, h5, h6, li, blockquote, pre')
      if (blocks?.length) {
        text = Array.from(blocks).map((el) => el.textContent?.trim()).filter(Boolean).join('\n\n')
      }
      if (!text) {
        text = (doc?.body?.innerText || doc?.body?.textContent || doc?.documentElement?.textContent || '').trim()
      }
      if (text) {
        chapters.push({
          title: titleByHref.get(section.href.split('#')[0]) || `Chapitre ${chapters.length + 1}`,
          href: section.href,
          text,
          images: [],
        })
      }
      section.unload?.()
    }

    if (!chapters.length) throw new Error('Aucun texte lisible n’a été trouvé dans cet EPUB.')

    return {
      title: metadata.title?.trim() || readableTitle(file.name),
      author: metadata.creator?.trim() || 'Auteur inconnu',
      cover,
      chapters,
    }
  } finally {
    book.destroy()
  }
}

async function renderPdfCover(document) {
  try {
    const page = await document.getPage(1)
    const viewport = page.getViewport({ scale: 0.45 })
    const canvas = window.document.createElement('canvas')
    canvas.width = Math.max(1, Math.floor(viewport.width))
    canvas.height = Math.max(1, Math.floor(viewport.height))
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    await page.render({ canvasContext: ctx, viewport }).promise
    return canvas.toDataURL('image/jpeg', 0.78)
  } catch {
    return null
  }
}

async function importPdf(file) {
  const [{ getDocument, GlobalWorkerOptions }, workerModule] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  GlobalWorkerOptions.workerSrc = workerModule.default
  const document = await getDocument({ data: await file.arrayBuffer() }).promise
  const metadata = await document.getMetadata().catch(() => null)
  const cover = await renderPdfCover(document)

  const pageTexts = []
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber)
    const content = await page.getTextContent()
    const raw = content.items.map((item) => item.str + (item.hasEOL ? '\n' : ' ')).join('')
    const text = raw.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
    if (text) pageTexts.push({ pageNumber, text })
  }

  if (!pageTexts.length) throw new Error('Aucun texte lisible n’a été trouvé dans ce PDF.')

  // Group long PDFs into 10-page sections to keep chapter navigation clean
  const groupSize = pageTexts.length > 18 ? 10 : 1
  const chapters = []
  for (let i = 0; i < pageTexts.length; i += groupSize) {
    const slice = pageTexts.slice(i, i + groupSize)
    const first = slice[0].pageNumber
    const last = slice[slice.length - 1].pageNumber
    chapters.push({
      title: groupSize === 1 ? `Page ${first}` : `Pages ${first}–${last}`,
      text: slice.map((item) => item.text).join('\n\n'),
      images: [],
    })
  }

  return {
    title: metadata?.info?.Title?.trim() || readableTitle(file.name),
    author: metadata?.info?.Author?.trim() || 'Auteur inconnu',
    cover,
    chapters,
  }
}

async function importDocx(file) {
  const { default: mammoth } = await import('mammoth')
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
  const chapters = splitTextIntoChapters(result.value)
  if (!chapters.length) throw new Error('Aucun texte lisible n’a été trouvé dans ce document.')
  return { title: readableTitle(file.name), author: 'Auteur inconnu', cover: null, chapters }
}

async function importText(file) {
  const chapters = splitTextIntoChapters(await file.text())
  if (!chapters.length) throw new Error('Ce fichier ne contient pas de texte lisible.')
  return { title: readableTitle(file.name), author: 'Auteur inconnu', cover: null, chapters }
}

async function importCbz(file) {
  const { default: JSZip } = await import('jszip')
  const archive = await JSZip.loadAsync(file)
  const images = Object.values(archive.files)
    .filter((entry) => !entry.dir && /\.(avif|gif|jpe?g|png|webp)$/i.test(entry.name))
    .sort((left, right) => left.name.localeCompare(right.name, undefined, { numeric: true }))
    .map((entry) => entry.name)

  if (!images.length) throw new Error('Aucune page image n’a été trouvée dans cette archive CBZ.')
  let cover = null
  try {
    const firstEntry = archive.file(images[0])
    if (firstEntry) cover = await blobToDataUrl(await firstEntry.async('blob'))
  } catch {
    // Optional cover
  }
  return { title: readableTitle(file.name), author: 'Auteur inconnu', cover, chapters: [{ title: 'Pages', text: '', images }] }
}

export async function importBook(file) {
  const extension = extensionOf(file.name)
  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    throw new Error('Format non pris en charge. Choisissez un fichier EPUB, PDF, DOCX, TXT, MD ou CBZ.')
  }
  if (file.size === 0) throw new Error('Le fichier sélectionné est vide.')

  let parsed
  if (extension === 'epub') parsed = await importEpub(file)
  else if (extension === 'pdf') parsed = await importPdf(file)
  else if (extension === 'docx') parsed = await importDocx(file)
  else if (extension === 'cbz') parsed = await importCbz(file)
  else parsed = await importText(file)

  const blob = new Blob([await file.arrayBuffer()], { type: file.type || 'application/octet-stream' })
  return {
    id: crypto.randomUUID(),
    title: parsed.title,
    author: parsed.author,
    cover: parsed.cover || null,
    format: extension.toUpperCase(),
    fileName: file.name,
    file: blob,
    size: file.size,
    importedAt: Date.now(),
    lastReadAt: null,
    progress: { chapter: 0, page: 0, percent: 0 },
    chapters: parsed.chapters,
    favorite: false,
    bookmarks: [],
    highlights: [],
  }
}
