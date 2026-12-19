import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { extractPage } from './server/extract.mjs'

function addExtractor(server) {
  server.middlewares.use('/api/extract', async (req, res) => {
    const locale = req.headers['x-newfac-locale'] === 'zh' ? 'zh' : 'en'
    const respond = (status, value) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(value))
    }
    const reject = (status, en, zh) => respond(status, { error: locale === 'zh' ? zh : en })

    if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
      return reject(400, 'Send a POST request with a JSON body.', '需要 JSON 格式的 POST 请求。')
    }
    if (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host) {
      return reject(403, 'Start the extraction from the local NewFac site.', '请从本地工具站发起采集。')
    }

    const controller = new AbortController()
    res.on('close', () => controller.abort())
    let url
    try {
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 8192) return reject(413, 'The URL is too long. Try a shorter URL.', '网址过长，请精简后重试。')
      }
      url = JSON.parse(body).url
      if (typeof url !== 'string') throw new Error()
    } catch {
      return reject(400, 'Enter a valid URL.', '请填写有效网址。')
    }
    try {
      respond(200, await extractPage(url, { signal: controller.signal, locale }))
    } catch (error) {
      if (!controller.signal.aborted) respond(422, { error: error.message })
    }
  })
}

export default defineConfig({
  plugins: [react(), {
    name: 'local-extract',
    configureServer: addExtractor,
    configurePreviewServer: addExtractor,
  }],
  worker: { format: 'es' },
  // Discover the worker dependency before the first transcription starts.
  optimizeDeps: { include: ['@huggingface/transformers'] },
  server: { host: '127.0.0.1', cors: false, watch: { ignored: ['**/test/**', '**/docs/**'] } },
  preview: { host: '127.0.0.1', cors: false },
})
