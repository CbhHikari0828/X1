import { ToolError, toolMessages } from './toolMessages.js'

async function decodeAudio(file, signal, labels) {
  if (!file?.size) throw new ToolError(labels.invalidAudio)
  if (file.size > 150 * 1024 * 1024) throw new ToolError(labels.audioTooLarge)

  let audio
  try {
    const bytes = await file.arrayBuffer()
    signal?.throwIfAborted()
    audio = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(bytes)
  } catch {
    signal?.throwIfAborted()
    throw new ToolError(labels.audioDecodingFailed)
  }
  signal?.throwIfAborted()
  if (audio.duration > 1800) throw new ToolError(labels.audioTooLong)

  // Whisper expects transferable, mono 16 kHz PCM. AudioBuffer owns its channel buffers.
  const samples = audio.getChannelData(0).slice()
  for (let channel = 1; channel < audio.numberOfChannels; channel++) {
    const next = audio.getChannelData(channel)
    for (let i = 0; i < samples.length; i++) samples[i] += next[i]
  }
  let peak = 0
  for (let i = 0; i < samples.length; i++) {
    samples[i] /= audio.numberOfChannels
    peak = Math.max(peak, Math.abs(samples[i]))
  }
  if (peak < 0.0001) throw new ToolError(labels.silentAudio)
  return samples
}

export async function transcribe(file, { language = 'chinese', locale = 'en', onProgress, signal } = {}) {
  const labels = toolMessages[locale]
  signal?.throwIfAborted()
  onProgress?.(labels.readingAudio)
  const samples = await decodeAudio(file, signal, labels)
  onProgress?.(labels.loadingModel)
  signal?.throwIfAborted()
  const worker = new Worker(new URL('./transcribe.worker.js', import.meta.url), { type: 'module' })
  let abort
  try {
    return await new Promise((resolve, reject) => {
      abort = () => reject(signal.reason)
      signal?.addEventListener('abort', abort, { once: true })
      worker.onerror = () => reject(new ToolError(labels.workerFailed))
      worker.onmessage = ({ data }) => {
        if (data.progress) onProgress?.(labels[data.progress](...data.args))
        else if (data.error) reject(new ToolError(labels[data.error]))
        else resolve(data.text)
      }
      worker.postMessage({ samples, language }, [samples.buffer])
    })
  } finally {
    signal?.removeEventListener('abort', abort)
    worker.terminate()
  }
}
