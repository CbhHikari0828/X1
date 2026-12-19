import { useEffect, useRef, useState } from 'react'
import { Check, CheckCircle, Copy, Download, File, Globe, LoaderCircle, Printer, Upload, X } from 'lucide-react'
import { ToolError, toolMessages } from './toolMessages.js'

function FilePicker({ audio, file, pick, labels }) {
  const [drag, setDrag] = useState(false)
  const input = useRef(null)
  if (file) return <div className="file-row">
    <File />
    <span>{file.name}<small>{(file.size / 1024 / 1024).toFixed(2)} MB</small></span>
    <button className="icon" type="button" aria-label={labels.removeFile} onClick={() => pick(null)}><X size={18}/></button>
  </div>
  return <>
    <input hidden ref={input} type="file" accept={audio ? 'audio/*,video/*' : '.docx'}
      onChange={event => pick(event.target.files[0])}/>
    <button type="button" className={'drop' + (drag ? ' drag' : '')} onClick={() => input.current.click()}
      onDragOver={e => { e.preventDefault(); setDrag(true) }}
      onDragLeave={() => setDrag(false)}
      onDrop={event => {
        event.preventDefault()
        setDrag(false)
        if (event.dataTransfer.files.length) pick(event.dataTransfer.files[0])
      }}>
      <Upload />
      <span>{labels.chooseFile}</span>
      <small>{audio ? labels.audioTypes : labels.wordTypes}</small>
    </button>
  </>
}

function TextResult({ data, reset, labels }) {
  const [links, setLinks] = useState(!data.text && !!data.links?.length)
  const [text, setText] = useState(data.text)
  const [feedback, setFeedback] = useState('')
  const value = links ? data.links.join('\n') : text
  useEffect(() => {
    const timer = setTimeout(() => setFeedback(''), 2400)
    return () => clearTimeout(timer)
  }, [feedback])
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback('copied')
    } catch {
      setFeedback('copyFailed')
    }
  }
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\uFEFF', value], { type: 'text/plain;charset=utf-8' }))
    a.download = (data.title.replace(/[<>:"/\\|?*]/g, '_').slice(0, 80) || 'NewFac') + (links ? labels.linksSuffix : '') + '.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  return <div className="result">
    <h3>{data.title}</h3>
    {data.links && <div className="tabs">
      <button aria-pressed={!links} onClick={() => setLinks(false)}>{labels.content}</button>
      <button aria-pressed={links} onClick={() => setLinks(true)}>{labels.links} ({data.links.length})</button>
    </div>}
    <textarea value={value} aria-label={links ? labels.links : data.links ? labels.content : labels.transcript} readOnly={links}
      placeholder={links ? labels.noLinks : labels.noText}
      onChange={event => setText(event.target.value)}/>
    <div className="result-actions">
      <button onClick={reset}>{labels.back}</button>
      <button className="pill secondary" onClick={copy} disabled={!value}>
        {feedback === 'copied' ? <Check size={17}/> : <Copy size={17}/>}{labels.copy}
      </button>
      <button className="pill primary" onClick={download} disabled={!value}><Download size={17}/>{labels.save}</button>
    </div>
    {feedback && <p className="feedback" role="status">{labels[feedback]}</p>}
  </div>
}

async function extract(url, signal, locale) {
  const response = await fetch('/api/extract', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-NewFac-Locale': locale }, signal,
    body: JSON.stringify({ url: url.includes('://') ? url : 'https://' + url }),
  })
  const data = await response.json()
  if (!response.ok) throw new ToolError(data.error || toolMessages[locale].serviceUnavailable)
  return data
}

export default function ToolPanel({ tool, locale = 'en' }) {
  const labels = toolMessages[locale]
  const web = tool.id === 'web'
  const audio = tool.id === 'audio'
  const [file, setFile] = useState(null)
  const [language, setLanguage] = useState('chinese')
  const [url, setUrl] = useState('')
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const current = useRef(null)
  useEffect(() => () => current.current?.abort(), [])
  function reset() {
    current.current?.abort()
    setProgress('')
    setError('')
    setResult(null)
  }
  async function process(event) {
    event.preventDefault()
    const controller = new AbortController()
    current.current = controller
    const { signal } = controller
    setProgress(web ? labels.readingPage : labels.preparingFile)
    setError('')
    try {
      let data
      if (web) {
        data = await extract(url.trim(), signal, locale)
      } else if (audio) {
        const { transcribe } = await import('./transcribe')
        const text = await transcribe(file, { language, locale, signal, onProgress: setProgress })
        data = { text, title: file.name.replace(/\.[^.]+$/, '') }
      } else {
        const { prepareDocument } = await import('./document')
        data = await prepareDocument(file, { locale, signal })
      }
      if (!signal.aborted) setResult(data)
    } catch (err) {
      if (!signal.aborted) setError(err instanceof ToolError ? err.message :
        web ? labels.serviceUnavailable : labels.toolUnavailable)
    } finally {
      if (!signal.aborted) setProgress('')
    }
  }

  if (result?.print) return <div className="ready">
    <CheckCircle size={36} />
    <h3>{labels.ready}</h3>
    <p>{labels.printHelp}</p>
    <button className="pill primary" onClick={() => result.print()}><Printer size={18} />{labels.preview}</button>
    <button onClick={reset}>{labels.back}</button>
  </div>
  if (result) return <TextResult data={result} reset={reset} labels={labels}/>
  if (progress) return <div className="progress">
    <LoaderCircle className="spinner" size={34}/>
    <p role="status">{progress}</p>
    <button className="pill secondary" onClick={reset}>{labels.cancel}</button>
  </div>

  return <form onSubmit={process}>
    {web ? <label className="url">{labels.url}
      <span><Globe size={19}/><input placeholder="https://example.com" inputMode="url" value={url} required
        onChange={e => { setUrl(e.target.value); setError('') }} maxLength={4096}/></span>
    </label> : <FilePicker audio={audio} file={file} labels={labels} pick={value => { setFile(value); setError('') }}/>}
    {audio && <label className="language">{labels.audioLanguage}
      <select value={language} onChange={e => setLanguage(e.target.value)}>
        <option value="chinese">{labels.chinese}</option>
        <option value="english">{labels.english}</option>
      </select>
    </label>}
    <p>{web ? labels.webHelp : audio ? labels.audioHelp : labels.wordHelp}</p>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="pill primary" disabled={web ? !url.trim() : !file}>
      {web ? labels.extract : audio ? labels.transcribe : labels.prepare}
    </button>
  </form>
}
