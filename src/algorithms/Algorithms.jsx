import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Code2, Copy, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { lessonHash, lessons } from './registry'
import { labels } from './labels'
import './algorithms.css'

function Select({ label, value, onChange, children }) {
  return <span className="algo-select">
    <select aria-label={label} value={value} onChange={e => onChange(Number(e.target.value))}>{children}</select>
    <ChevronDown size={15} aria-hidden="true"/>
  </span>
}

function Code({ code, lines, t }) {
  const source = useRef(null)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => setNotice(''), 1900)
    return () => clearTimeout(timeout)
  }, [notice])
  useLayoutEffect(() => {
    const el = source.current
    const active = el.querySelectorAll('.executing')
    if (!active.length) return
    const first = active[0]
    const last = active[active.length - 1]
    const bottom = last.offsetTop + last.offsetHeight
    if (first.offsetTop < el.scrollTop || bottom > el.scrollTop + el.clientHeight) {
      el.scrollTop = Math.max(first.offsetTop - 32, bottom - el.clientHeight + 15)
    }
  }, [lines])
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setNotice('copied')
    } catch {
      const selection = window.getSelection()
      selection.selectAllChildren(source.current)
      setNotice('copyFailed')
    }
  }
  return <div className="algo-source">
    <div className="algo-source-title">
      <Code2 size={18}/> JavaScript
      <span role="status">{notice && t[notice]}</span>
      <button className="icon" type="button" title={t.copy} aria-label={t.copy} onClick={copy}>
        {notice === 'copied' ? <Check size={17}/> : <Copy size={16}/>}
      </button>
    </div>
    <pre ref={source} tabIndex={0} aria-label={t.code}><code>{code.split('\n').map((line, i) =>
      <span className={lines.includes(i + 1) ? 'executing' : ''} key={i} data-line={i + 1}>
        {line.split(/(\b(?:function|let|const|if|else|return|while|for|of|new|in|continue|break)\b)/g).map((token, j) =>
          j % 2 ? <b key={j}>{token}</b> : token
        )}{'\n'}
      </span>)}</code></pre>
  </div>
}

function Walkthrough({ lesson, locale }) {
  const t = labels[locale]
  const { Diagram, examples } = lesson
  const [example, setExample] = useState(0)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const player = useRef(null)
  const input = examples[example]
  const steps = useMemo(() => lesson.trace(input, locale), [lesson, input, locale])
  const last = steps.length - 1
  const step = steps[index]
  const action = playing ? t.pause : index === last ? t.replay : t.play
  function seek(next) {
    setPlaying(false)
    setIndex(next)
  }
  function toggle() {
    if (index === last) setIndex(0)
    setPlaying(!playing)
  }
  useEffect(() => {
    if (!playing) return
    if (index === last) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => setIndex(index + 1), 1750 / speed)
    return () => clearTimeout(timer)
  }, [playing, index, last, speed])
  useEffect(() => {
    const stop = () => { if (document.hidden) setPlaying(false) }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setPlaying(false)
    })
    observer.observe(player.current)
    document.addEventListener('visibilitychange', stop)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', stop)
    }
  }, [])

  return <article className="algo-player" ref={player} aria-labelledby="algo-title">
    <div className="algo-scene" key={example}>
      <div className="algo-question">
        <h3 id="algo-title">{lesson.title[locale]}</h3>
        <Select label={t.example} value={example} onChange={n => { seek(0); setExample(n) }}>
          {examples.map((_, i) => <option key={i} value={i}>{t.example} {i + 1}</option>)}
        </Select>
        <p>{lesson.describe(input, locale)}</p>
      </div>
      <div className="algo-figure">
        <Diagram step={step} input={input} labels={t} locale={locale}/>
      </div>
    </div>
    <div className="algo-controls">
      <button className="icon" title={t.reset} aria-label={t.reset} onClick={() => seek(0)}><RotateCcw size={17}/></button>
      <button className="icon" title={t.previous} aria-label={t.previous} disabled={!index}
        onClick={() => seek(index - 1)}><SkipBack size={17} fill="currentColor"/></button>
      <button className="algo-play icon" title={action} aria-label={action} onClick={toggle}>
        {playing ? <Pause size={17} fill="currentColor"/> : <Play size={17} fill="currentColor"/>}
      </button>
      <button className="icon" title={t.next} aria-label={t.next} disabled={index === last}
        onClick={() => seek(index + 1)}><SkipForward size={17} fill="currentColor"/></button>
      <input type="range" min="0" max={last} value={index} aria-label={t.step}
        aria-valuetext={index + 1 + ' / ' + steps.length} onChange={event => seek(Number(event.target.value))}/>
      <Select label={t.speed} value={speed} onChange={setSpeed}>
        {[0.5, 1, 1.5, 2].map(n => <option value={n} key={n}>{n}×</option>)}
      </Select>
    </div>
    <div className="algo-explanation">
      <div className="algo-details">
        <strong>{t.step} {index + 1} / {steps.length}</strong>
        <span>{t.time} <b>{lesson.time}</b></span>
        <span>{t.space} <b>{lesson.space}</b></span>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h4>{step.title}</h4>
        <p>{step.text}</p>
      </div>
    </div>
    <Code code={lesson.code} lines={step.lines} t={t}/>
  </article>
}

function Standalone({ lesson, locale }) {
  const [html, setHtml] = useState(null)
  const [attempt, retry] = useState(0)
  const t = labels[locale]
  useEffect(() => {
    let current = true
    setHtml(null)
    lesson.load().then(page => { if (current) setHtml(page) }, () => { if (current) setHtml(false) })
    return () => { current = false }
  }, [lesson, attempt])
  if (html === null) return <p role="status">{t.loading}</p>
  if (html === false) return <p role="alert">{t.loadError} <button onClick={() => retry(attempt + 1)}>{t.retry}</button></p>
  return <iframe className="algo-standalone" title={lesson.title[locale]} sandbox="allow-scripts" srcDoc={html}/>
}

export function LessonPicker({ lesson, locale, onSelect }) {
  return <nav aria-label={labels[locale].choose} className="algo-topics">
    {lessons.map(item => {
      const Icon = item.icon ?? Code2
      return <a key={item.id} href={lessonHash(item)} aria-current={lesson === item ? 'true' : undefined}
        onClick={event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          onSelect(item)
        }}>
        <Icon size={17}/>{item.title[locale]}
      </a>
    })}
  </nav>
}

export default function Algorithms({ lesson, locale, paused }) {
  const { View } = lesson
  if (View) return <View key={lesson.id} locale={locale} paused={paused}/>
  if (lesson.load) return <Standalone key={lesson.id} lesson={lesson} locale={locale}/>
  return <Walkthrough key={lesson.id} lesson={lesson} locale={locale}/>
}
