import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { isIP } from 'node:net'
import ipaddr from 'ipaddr.js'
import { parseHTML } from 'linkedom'

const MAX_BYTES = 2 * 1024 * 1024
const MAX_REDIRECTS = 4
const MAX_LINKS = 500
const MAX_URL = 4096

const messages = {
  en: {
    invalidUrl: 'Enter an HTTP or HTTPS URL with the default port and no username or password.',
    publicOnly: 'Only public HTTP and HTTPS pages are supported.',
    compression: 'This page uses an unsupported compression format.',
    tooLarge: 'The page exceeds 2 MB. Try a smaller page.',
    http: status => `The site returned HTTP ${status}. Check the URL and your access permissions.`,
    unsupported: 'Only HTML and plain text pages are supported.',
    empty: 'No text or links found. The page may require sign-in or JavaScript.',
    redirects: 'Too many redirects. Enter the final URL.',
    cancelled: 'Extraction cancelled.',
    timeout: 'Extraction timed out. Try again later.',
    network: 'Could not read the page. Check the URL and your connection.',
  },
  zh: {
    invalidUrl: '请输入有效的 HTTP 或 HTTPS 网址，使用默认端口且不含账号密码。',
    publicOnly: '只能采集公开的 HTTP 或 HTTPS 网页。',
    compression: '暂不支持此网页的压缩格式。',
    tooLarge: '网页超过 2 MB，请换一个较小的页面。',
    http: status => `网页返回 HTTP ${status}，请检查网址或访问权限。`,
    unsupported: '仅支持 HTML 网页和纯文本页面。',
    empty: '未找到正文或链接，页面可能需要登录或运行 JavaScript。',
    redirects: '网页重定向次数过多，请使用最终网址。',
    cancelled: '已取消采集。',
    timeout: '采集超时，请稍后重试。',
    network: '无法读取网页，请检查网址和网络连接。',
  },
}

class PageError extends Error {
  constructor(code, status) {
    super(code)
    this.code = code
    this.status = status
  }
}

function isPublic(address) {
  const ip = ipaddr.parse(address)
  return ip.range() === 'unicast' && (ip.kind() === 'ipv4' || ip.match(ipaddr.parse('2000::'), 3))
}

function validate(url) {
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.port ||
      url.username || url.password || url.href.length > MAX_URL) {
    throw new PageError('invalidUrl')
  }
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host) ? !isPublic(host) : /(^|\.)(localhost|local|internal)\.?$/i.test(host)) {
    throw new PageError('publicOnly')
  }
  url.hash = ''
}

// Validate the addresses in the socket's own lookup. No second lookup can
// change the destination between validation and connecting.
function publicLookup(host, options, callback) {
  dns.lookup(host, { all: true }, (error, records) => {
    if (error) return callback(error)
    if (!records.length || records.some(({ address }) => !isPublic(address))) {
      return callback(new PageError('publicOnly'))
    }
    if (options.all) return callback(null, records)
    callback(null, records[0].address, records[0].family)
  })
}

function request(url, signal) {
  const transport = url.protocol === 'https:' ? https : http
  return new Promise((resolve, reject) => {
    transport.get(url, {
      agent: false,
      lookup: publicLookup,
      signal,
      headers: {
        'User-Agent': 'NewFac/0.1 (personal webpage reader)',
        Accept: 'text/html, application/xhtml+xml, text/plain',
        'Accept-Encoding': 'identity',
      },
    }, resolve).on('error', reject)
  })
}

async function readPage(response, contentType) {
  let size = 0
  const chunks = []
  const encodingHeader = response.headers['content-encoding']
  if (encodingHeader && encodingHeader !== 'identity') throw new PageError('compression')
  for await (const chunk of response) {
    size += chunk.length
    if (size > MAX_BYTES) throw new PageError('tooLarge')
    chunks.push(chunk)
  }
  const bytes = Buffer.concat(chunks)
  const charset = /charset\s*=\s*["']?([\w-]+)/i
  const encoding = contentType.match(charset)?.[1] ||
    bytes.subarray(0, 1024).toString('latin1').match(/<meta\s[^>]*>/gi)?.join(' ').match(charset)?.[1]
  try {
    return new TextDecoder(encoding).decode(bytes)
  } catch {
    return bytes.toString('utf8')
  }
}

function extractHtml(source, url) {
  const { document } = parseHTML(source)
  const title = document.querySelector('title')?.textContent.trim() || url.hostname
  const baseTag = URL.parse(document.querySelector('base[href]')?.getAttribute('href') || '', url)
  const base = baseTag?.href.length <= MAX_URL ? baseTag : url
  for (const node of document.querySelectorAll('title, script, style, noscript, template, svg, iframe, [hidden], [aria-hidden="true"]')) {
    node.remove()
  }
  const links = new Set()
  for (const anchor of document.querySelectorAll('a[href]')) {
    const href = anchor.getAttribute('href').trim()
    if (!href || href.startsWith('#') || href.length > MAX_URL) continue
    const target = URL.parse(href, base)
    if (!target || !['http:', 'https:'].includes(target.protocol) || target.username || target.password) continue
    target.hash = ''
    if (target.href !== url.href && target.href.length <= MAX_URL) links.add(target.href)
    if (links.size >= MAX_LINKS) break
  }
  // Keep navigation URLs in the link list but omit menus from the article.
  for (const node of document.querySelectorAll('nav, aside, footer, body > header, [role="navigation"]')) {
    node.remove()
  }
  const root = document.querySelector('main, [role="main"]') || document.querySelector('article') ||
    document.querySelector('body')
  const raw = root?.innerText ?? Array.from(document.childNodes, node =>
    node.nodeType === 3 ? node.textContent : node.innerText).join('\n')
  const text = raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean).join('\n')
  return { title, url: url.href, text, links: [...links] }
}

export async function extractPage(input, { signal, locale = 'zh' } = {}) {
  const timeout = AbortSignal.timeout(12000)
  const abort = signal ? AbortSignal.any([signal, timeout]) : timeout
  let url = typeof input === 'string' && URL.parse(input)
  try {
    for (let count = 0; count <= MAX_REDIRECTS; count++) {
      abort.throwIfAborted()
      validate(url)
      const response = await request(url, abort)
      try {
        const { statusCode, headers } = response
        if ([301, 302, 303, 307, 308].includes(statusCode) && headers.location) {
          url = URL.parse(headers.location, url)
          continue
        }
        if (statusCode !== 200) throw new PageError('http', statusCode)
        const type = headers['content-type'] || ''
        if (!/^(?:text\/(?:html|plain)|application\/xhtml\+xml)(?:\s*;|$)/i.test(type)) {
          throw new PageError('unsupported')
        }
        const source = await readPage(response, type)
        const result = /^text\/plain/i.test(type)
          ? { title: url.hostname, url: url.href, text: source.trim(), links: [] }
          : extractHtml(source, url)
        if (!result.text && !result.links.length) {
          throw new PageError('empty')
        }
        return result
      } finally {
        response.destroy()
      }
    }
    throw new PageError('redirects')
  } catch (error) {
    const text = locale === 'zh' ? messages.zh : messages.en
    if (signal?.aborted) throw new Error(text.cancelled)
    if (timeout.aborted) throw new Error(text.timeout)
    if (!(error instanceof PageError)) throw new Error(text.network)
    throw new Error(error.code === 'http' ? text.http(error.status) : text[error.code])
  }
}
