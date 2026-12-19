import { env, pipeline } from '@huggingface/transformers'
import wasm from '../node_modules/@huggingface/transformers/dist/ort-wasm-simd-threaded.jsep.wasm?url'

// Serve the runtime with the site. Only model files are requested from the model host.
env.backends.onnx.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href }
env.backends.onnx.wasm.numThreads = 1
const host = import.meta.env.VITE_WHISPER_HOST || '/models/'
if (host?.startsWith('/')) {
  env.allowLocalModels = true
  env.allowRemoteModels = false
  env.localModelPath = host
} else if (host) {
  env.remoteHost = host
}

function formatChinese(text) {
  const punctuation = { ',': '，', '.': '。', '!': '！', '?': '？' }
  return text
    .replace(/(\p{Script=Han})\s*([,.!?])(?![.\d])/gu, (_, char, mark) => char + punctuation[mark])
    .replace(/([\p{Script=Han}，。！？]) +(?=\p{Script=Han})/gu, '$1')
}

self.onmessage = async ({ data: { samples, language } }) => {
  const progress = (key, ...args) => self.postMessage({ progress: key, args })
  const loaded = new Map()
  let lastMB = 0
  let recognize
  try {
    recognize = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-tiny', {
      device: 'wasm',
      dtype: 'q8',
      progress_callback: ({ status, file, loaded: bytes }) => {
        if (status !== 'progress') return
        loaded.set(file, bytes)
        const mb = Math.floor([...loaded.values()].reduce((a, b) => a + b, 0) / 1000000)
        if (mb > lastMB) progress('modelProgress', mb)
        lastMB = mb
      },
    })
  } catch {
    self.postMessage({ error: env.allowRemoteModels ? 'remoteModelFailed' : 'localModelFailed' })
    return
  }

  // The pipeline merges overlapping windows and calls streamer.end() once per window.
  const windowSeconds = 30
  const strideSeconds = 5
  const step = windowSeconds - 2 * strideSeconds
  const total = 1 + Math.max(0, Math.ceil((samples.length / 16000 - windowSeconds) / step))
  let completed = 0
  progress('transcribing', 1, total)
  try {
    const result = await recognize(samples, {
      language,
      task: 'transcribe',
      chunk_length_s: windowSeconds,
      stride_length_s: strideSeconds,
      streamer: {
        put() {},
        end() {
          if (++completed < total) progress('transcribing', completed + 1, total)
        },
      },
    })
    const text = result.text.trim()
    if (!text) self.postMessage({ error: 'noSpeech' })
    else self.postMessage({ text: language === 'chinese' ? formatChinese(text) : text })
  } catch {
    self.postMessage({ error: 'transcriptionFailed' })
  }
}
