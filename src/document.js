import { renderAsync } from 'docx-preview'
import { ToolError, toolMessages } from './toolMessages.js'

// Keep the document's own styles inside the print frame. Embedded HTML, scripts
// and external resources must not run when a local Word file is opened.
function createPrintFrame(locale) {
  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  frame.style.cssText = 'position:fixed;inset:0;width:1px;height:1px;opacity:0;pointer-events:none;border:0'
  frame.srcdoc = `<!doctype html><html lang="${locale === 'zh' ? 'zh-CN' : 'en'}"><head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">
    <style>
      @page { size: A4; margin: 0 }
      body { margin: 0; font-family: "Times New Roman", SimSun, "Songti SC", serif }
      section.docx + section.docx { break-before: page }
      section.docx img { max-width: 100% }
      tr { break-inside: avoid }
    </style>
  </head><body></body></html>`
  return new Promise(resolve => {
    frame.onload = () => resolve(frame)
    document.body.append(frame)
  })
}

function setPaperSizes(doc, pages) {
  const sheet = doc.querySelector('style').sheet
  pages.forEach(({ style }, index) => {
    const { width, minHeight } = style
    if (!width || !minHeight) return
    style.page = `sheet${index}`
    sheet.insertRule(`@page ${style.page} { size: ${width} ${minHeight}; margin: 0 }`)
    // Chromium rounds fractional points when laying out a physical page.
    style.minHeight = `calc(${minHeight} - 1pt)`
  })
}

export async function prepareDocument(file, { signal, locale = 'en' } = {}) {
  const labels = toolMessages[locale]
  signal?.throwIfAborted()
  if (!file?.size || !/\.docx$/i.test(file.name)) {
    throw new ToolError(labels.invalidDocument)
  }
  if (file.size > 30 * 1024 * 1024) throw new ToolError(labels.documentTooLarge)

  const frame = await createPrintFrame(locale)
  function dispose() {
    signal?.removeEventListener('abort', dispose)
    frame.remove()
  }
  try {
    signal?.throwIfAborted()
    const doc = frame.contentDocument
    doc.title = file.name.replace(/\.docx$/i, '')
    await renderAsync(file, doc.body, undefined, {
      inWrapper: false,
      useBase64URL: true,
      renderAltChunks: false,
      ignoreLastRenderedPageBreak: false,
    })
    signal?.throwIfAborted()
    doc.querySelectorAll('a').forEach(link => link.removeAttribute('href'))
    const pages = doc.querySelectorAll('body > section.docx')
    if (!pages.length) throw new Error('Missing document body')
    setPaperSizes(doc, pages)
    await Promise.allSettled([doc.fonts.ready, ...Array.from(doc.images, image => image.decode())])
    signal?.throwIfAborted()
    signal?.addEventListener('abort', dispose, { once: true })
    return { pages: pages.length, print: () => frame.contentWindow.print(), dispose }
  } catch (error) {
    dispose()
    signal?.throwIfAborted()
    throw new ToolError(labels.documentFailed, { cause: error })
  }
}
