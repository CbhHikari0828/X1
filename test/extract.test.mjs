import assert from 'node:assert/strict'
import dns from 'node:dns'
import https from 'node:https'
import { Readable } from 'node:stream'
import test from 'node:test'
import { extractPage } from '../server/extract.mjs'
import viteConfig from '../vite.config.js'

const start = 'https://site.example/page'

function mockPage(t, body, headers = {}, status = headers.location ? 302 : 200) {
  return t.mock.method(https, 'get', (url, options, callback) => {
    const response = Readable.from([Buffer.from(body)])
    response.statusCode = status
    response.headers = { 'content-type': 'text/html', ...headers }
    callback(response)
    return response
  })
}

test('extracts visible text and unique absolute links without running scripts', async t => {
  mockPage(t, `<!doctype html><html><head><title>图文 &amp; 链接</title><base href="/docs/"></head>
    <body><nav><a href="/">首页</a></nav>
    <main><h1>标题</h1><p>中文 <em>内容</em>。</p><p hidden>草稿</p><script>throw Error()</script></main>
    <footer><a href="faq#top">FAQ</a><a href="/docs/faq">FAQ</a>
    <a href="javascript:void(0)">操作</a><a href="#top">返回顶部</a></footer></body></html>`)
  assert.deepEqual(await extractPage(start + '#part'), {
    title: '图文 & 链接', text: '标题\n中文 内容。', url: start,
    links: ['https://site.example/', 'https://site.example/docs/faq'],
  })
})

test('honors the declared encoding for plain text', async t => {
  mockPage(t, Buffer.from([0xd6, 0xd0, 0xce, 0xc4]), { 'content-type': 'text/plain; charset=gbk' })
  assert.equal((await extractPage(start)).text, '中文')
})

test('rejects credentials, unsupported protocols, private addresses and unusual ports', async () => {
  for (const url of ['file:///etc', 'https://a:b@site.example', 'http://site.example:8080',
    'http://localhost', 'http://127.1', 'http://0x7f000001', 'http://10.0.0.1', 'http://169.254.169.254',
    'http://[::ffff:127.0.0.1]', 'http://[::1]', 'http://[fc00::1]']) {
    await assert.rejects(extractPage(url), /HTTP/)
  }
})

test('rejects a private DNS answer even if a public address is listed first', async t => {
  t.mock.method(dns, 'lookup', (_, options, callback) => {
    process.nextTick(callback, null, [{ address: '8.8.8.8', family: 4 }, { address: '192.168.0.1', family: 4 }])
  })
  await assert.rejects(extractPage(start), /公开/)
})

test('checks the redirect destination before connecting', async t => {
  const get = mockPage(t, '', { location: 'https://[::1]/' })
  await assert.rejects(extractPage(start), /公开/)
  assert.equal(get.mock.callCount(), 1)
})

test('bounds redirect chains', async t => {
  const get = mockPage(t, '', { location: '/loop' })
  await assert.rejects(extractPage(start), /重定向/)
  assert.equal(get.mock.callCount(), 5)
})

test('limits response size even without Content-Length', async t => {
  mockPage(t, Buffer.alloc(2 * 1024 * 1024 + 1))
  await assert.rejects(extractPage(start), /2 MB/)
})

test('rejects non-text responses', async t => {
  mockPage(t, '', { 'content-type': 'application/octet-stream' })
  await assert.rejects(extractPage(start), /仅支持/)
})

test('skips the request if cancelled', async t => {
  const get = mockPage(t, 'unused')
  await assert.rejects(extractPage(start, { signal: AbortSignal.abort() }), /取消/)
  assert.equal(get.mock.callCount(), 0)
})

test('preserves the upstream status in English and Chinese errors', async t => {
  mockPage(t, '', {}, 404)
  await assert.rejects(extractPage(start, { locale: 'en' }), /site returned HTTP 404/)
  await assert.rejects(extractPage(start, { locale: 'zh' }), /网页返回 HTTP 404/)
})

test('the extraction API uses English by default and honors X-NewFac-Locale per request', async () => {
  const plugin = viteConfig.plugins.find(p => p.name === 'local-extract')
  const routes = new Map()
  plugin.configureServer({ middlewares: { use: (path, handler) => routes.set(path, handler) } })
  async function post(body, locale) {
    const req = Readable.from([JSON.stringify(body)])
    req.method = 'POST'
    req.headers = { 'content-type': 'application/json', 'x-newfac-locale': locale }
    let result
    await routes.get('/api/extract')(req, {
      on() {},
      writeHead(status) { result = { status } },
      end(json) { result.error = JSON.parse(json).error },
    })
    return result
  }

  assert.deepEqual(await post({}), { status: 400, error: 'Enter a valid URL.' })
  assert.deepEqual(await post({}, 'zh'), { status: 400, error: '请填写有效网址。' })
  const input = { url: 'http://127.0.0.1/' }
  const [english, chinese] = await Promise.all([post(input, 'en'), post(input, 'zh')])
  assert.deepEqual(english, { status: 422, error: 'Only public HTTP and HTTPS pages are supported.' })
  assert.deepEqual(chinese, { status: 422, error: '只能采集公开的 HTTP 或 HTTPS 网页。' })
  assert.deepEqual(await post(input, 'unknown'), english)
})
