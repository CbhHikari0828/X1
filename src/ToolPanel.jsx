import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Check, CircleAlert, CircleCheck, Copy, Download, FileAudio, FileText, Globe, Printer, Upload, X } from 'lucide-react'
import ToolArt from './ToolArt'
import { ToolError, toolMessages } from './toolMessages.js'

function fileSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 / 1024).toFixed(2) + ' MB'
}

function FilePicker({ audio, file, pick, labels, errorId }) {
  const [drag, setDrag] = useState(false)
  const input = useRef(null)
  const FileIcon = audio ? FileAudio : FileText
  if (file) return <div className="file-row">
    <FileIcon aria-hidden="true" />
    <span>{file.name}<small>{fileSize(file.size)}</small></span>
    <button className="icon" type="button" aria-label={labels.removeFile} aria-describedby={errorId} onClick={() => pick(null)}><X size={18}/></button>
  </div>
  return <>
    <input hidden ref={input} type="file" accept={audio ? 'audio/*,video/*' : '.docx'}
      onChange={event => pick(event.target.files[0])}/>
    <button type="button" className={'drop' + (drag ? ' drag' : '')} onClick={() => input.current.click()}
      onDragOver={e => { e.preventDefault(); setDrag(e.dataTransfer.types.includes('Files')) }}
      onDragLeave={() => setDrag(false)}
      onDrop={event => {
        event.preventDefault()
        setDrag(false)
        if (event.dataTransfer.files.length) pick(event.dataTransfer.files[0])
      }}>
      <span className="drop-symbol" aria-hidden="true">{drag ? <ArrowDownToLine /> : <Upload />}</span>
      <span>{drag ? labels.dropFile : labels.chooseFile}</span>
      <small>{audio ? labels.audioTypes : labels.wordTypes}</small>
    </button>
  </>
}

function ToolErrorNote({ message }) {
  return <p className="error" id="tool-error" role="alert">
    <CircleAlert size={18} aria-hidden="true"/>{message}
  </p>
}

function TextResult({ data, reset, labels }) {
  const [links, setLinks] = useState(!data.text && !!data.links?.length)
  const [text, setText] = useState(data.text)
  const [feedback, setFeedback] = useState('')
  const value = links ? data.links.join('\n') : text
  useEffect(() => {
    if (!feedback) return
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
    <div role="status">
      <h3><CircleCheck className="tool-success" aria-hidden="true" size={21}/>{data.title}</h3>
    </div>
    {data.links && <div className="tabs">
      <button aria-pressed={!links} onClick={() => { setLinks(false); setFeedback('') }}>{labels.content}</button>
      <button aria-pressed={links} onClick={() => { setLinks(true); setFeedback('') }}>{labels.links} ({data.links.length})</button>
    </div>}
    <textarea value={value} aria-label={links ? labels.links : data.links ? labels.content : labels.transcript} readOnly={links}
      placeholder={links ? labels.noLinks : labels.noText}
      onChange={event => { setText(event.target.value); setFeedback('') }}/>
    <div className="result-actions">
      <button onClick={reset}>{labels.back}</button>
      <button className="pill secondary" onClick={copy} disabled={!value} aria-live="polite">
        {feedback === 'copied' ? <><Check className="tool-success" aria-hidden="true" size={17}/>{labels.copied}</> :
          <><Copy size={17} aria-hidden="true"/>{labels.copy}</>}
      </button>
      <button className="pill primary" onClick={download} disabled={!value}><Download size={17}/>{labels.save}</button>
    </div>
    {feedback === 'copyFailed' && <ToolErrorNote message={labels.copyFailed}/>}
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
  const errorId = error ? 'tool-error' : undefined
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
    <CircleCheck className="tool-success" size={44} aria-hidden="true"/>
    <div role="status">
      <h3>{labels.ready}</h3>
      <small>{file.name} · {labels.pageCount(result.pages)}</small>
    </div>
    <p>{labels.printHelp}</p>
    <button className="pill primary" onClick={() => result.print()}><Printer size={18} />{labels.preview}</button>
    <button onClick={reset}>{labels.back}</button>
  </div>
  if (result) return <TextResult data={result} reset={reset} labels={labels}/>
  if (progress) return <div className="progress">
    <ToolArt id={tool.id}/>
    <p role="status">{progress}</p>
    <button className="pill secondary" onClick={reset}>{labels.cancel}</button>
  </div>

  return <form className={tool.id} onSubmit={process}>
    {web ? <label className="url">{labels.url}
      <span><Globe size={19} aria-hidden="true"/><input placeholder="https://example.com" inputMode="url" value={url} required
        aria-invalid={!!error} aria-describedby={errorId}
        onChange={e => { setUrl(e.target.value); setError('') }} maxLength={4096}/></span>
    </label> : <FilePicker audio={audio} file={file} labels={labels} errorId={errorId} pick={value => { setFile(value); setError('') }}/>}
    {error && <ToolErrorNote message={error}/>}
    {audio && <label className="language">{labels.audioLanguage}
      <select value={language} onChange={e => setLanguage(e.target.value)}>
        <option value="chinese">{labels.chinese}</option>
        <option value="english">{labels.english}</option>
      </select>
    </label>}
    <p>{web ? labels.webHelp : audio ? labels.audioHelp : labels.wordHelp}</p>
    <button className="pill primary" disabled={web ? !url.trim() : !file}>
      {web ? labels.extract : audio ? labels.transcribe : labels.prepare}
    </button>
  </form>
}
