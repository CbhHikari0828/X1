import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, Minus, Pause, Play, Plus, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import { labels } from '../labels'
import { createLesson, phases } from './timeline'
import Scenes from './Scenes'
import Guide from './Guide'
import './jvm.css'

function Listing({ source, steps, step, index, seek, locale }) {
  const zh = locale === 'zh'
  const t = labels[locale]
  const [mode, setMode] = useState(step.phase === 'gc' ? 'gc' : 'source')
  const [copy, setCopy] = useState('')
  const listing = useRef(null)
  const bytes = mode === 'bytes'
  const instructions = steps.flatMap((s, i) => s.pc == null ? [] : [{ ...s, index: i }])
  const disassembly = instructions.map(s => s.method + ' @' + s.pc + '  ' + s.op).join('\n')
  const gc = mode === 'gc'
  const text = bytes ? disassembly : gc ? step.algorithm : source
  const options = [
    ['source', 'Demo.java'],
    ['bytes', zh ? '字节码' : 'Bytecode'],
    ...(step.phase === 'gc' ? [['gc', zh ? '回收伪代码' : 'GC pseudocode']] : []),
  ]
  useEffect(() => {
    const el = listing.current
    const row = el.querySelector('.current')
    if (!row) { el.scrollTop = 0; return }
    if (row.offsetTop < el.scrollTop || row.offsetTop + row.offsetHeight > el.scrollTop + el.clientHeight) {
      el.scrollTop = Math.max(0, row.offsetTop - el.clientHeight * .4)
    }
  }, [index, mode, text])
  useEffect(() => {
    if (!copy) return
    const timer = setTimeout(() => setCopy(''), 1800)
    return () => clearTimeout(timer)
  }, [copy])
  async function copyText() {
    try {
      await navigator.clipboard.writeText(text)
      setCopy('copied')
    } catch {
      window.getSelection()?.selectAllChildren(listing.current)
      setCopy('copyFailed')
    }
  }
  return <div className="jvm-listing">
    <div className="jvm-tabs">
      {options.map(([value, label]) => <button type="button" aria-pressed={value === mode} key={value}
        onClick={() => { setMode(value); setCopy('') }}>{label}</button>)}
      <button className="icon" aria-label={t.copy} title={t.copy} onClick={copyText}>
        {copy === 'copied' ? <Check size={16}/> : <Copy size={16}/>}
      </button>
      {copy && <small role="status">{t[copy]}</small>}
    </div>
    <div ref={listing} className="jvm-lines" tabIndex={0} role="region" aria-label={options.find(([id]) => id === mode)[1]}>
      {bytes ? instructions.map(s =>
        <button type="button" key={s.index} className={s.index === index ? 'current' : ''}
          aria-current={s.index === index ? 'step' : undefined} onClick={() => seek(s.index)}>
          <span>{s.method}</span><b>{s.pc}</b><code>{s.op}</code>
        </button>
      ) : <pre><code>{text.split('\n').map((line, i) =>
        <span key={i} data-line={i + 1} className={i + 1 === (step.phase === 'gc' && !gc ? 12 : step.line) ? 'current' : ''}>
          {line.split(/(\b(?:int|public|static|class|return|new|null|void|while|for|if|in)\b)/g)
            .map((token, j) => j % 2 ? <b key={j}>{token}</b> : token)}{'\n'}
        </span>)}</code></pre>}
    </div>
  </div>
}

function Transport({ index, seek, total, speed, setSpeed, playing, toggle, locale }) {
  const t = labels[locale]
  const action = playing ? t.pause : index === total - 1 ? t.replay : t.play
  return <div className="jvm-controls">
    <button className="icon" title={t.reset} aria-label={t.reset} onClick={() => seek(0)}><RotateCcw size={17}/></button>
    <button className="icon" title={t.previous} aria-label={t.previous} disabled={index === 0} onClick={() => seek(index - 1)}><SkipBack size={17} fill="currentColor"/></button>
    <button className="icon jvm-play" aria-label={action} title={action} onClick={toggle}>{playing ? <Pause size={18} fill="currentColor"/> : <Play size={18} fill="currentColor"/>}</button>
    <button className="icon" title={t.next} aria-label={t.next} disabled={index === total - 1} onClick={() => seek(index + 1)}><SkipForward size={17} fill="currentColor"/></button>
    <input type="range" min="0" max={total - 1} value={index} aria-label={t.step}
      aria-valuetext={index + 1 + ' / ' + total} onChange={event => seek(Number(event.target.value))}/>
    <span>{index + 1} / {total}</span>
    <label className="algo-select">
      <select value={speed} onChange={event => setSpeed(Number(event.target.value))} aria-label={t.speed}>
        {[.5, 1, 1.5, 2, 3].map(n => <option value={n} key={n}>{n}×</option>)}
      </select>
      <ChevronDown size={14} aria-hidden="true"/>
    </label>
  </div>
}

export default function JvmLab({ locale, paused }) {
  const zh = locale === 'zh'
  const [input, setInput] = useState(5)
  const [retain, setRetain] = useState(false)
  const [index, setIndex] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(false)
  const player = useRef(null)
  const { steps, source } = useMemo(() => createLesson({ locale, input, retain }), [locale, input, retain])
  const last = steps.length - 1
  const step = steps[index]
  const at = phase => steps.findIndex(item => item.phase === phase)
  function seek(next) {
    setPlaying(false)
    setIndex(Math.min(last, Math.max(0, next)))
  }
  function toggle() {
    if (index === last) setIndex(0)
    setPlaying(!playing)
  }
  useEffect(() => {
    if (!playing) return
    if (index === last || document.querySelector('dialog[open]')) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => setIndex(index + 1), (step.pc == null ? 4600 : 3200) / speed)
    return () => clearTimeout(timer)
  }, [index, playing, speed, last, step.pc, paused])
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
  function jump(phase) {
    seek(at(phase))
    player.current.scrollIntoView({ behavior: 'instant', block: 'start' })
  }
  return <article className="jvm" aria-labelledby="lab-title">
    <div className="jvm-intro">
      <p>{zh ? '跟踪一段 Java 程序，从编译到执行，再看哪些对象能留在堆中。' :
        'Follow one Java program from source to output, then see what survives on the heap.'}</p>
      <div className="jvm-settings">
        <div className="jvm-input">
          <button disabled={input <= -5} aria-label={zh ? '减小参数' : 'Decrease argument'}
            onClick={() => { setInput(input - 1); setPlaying(false) }}><Minus size={15}/></button>
          <code>add({input})</code>
          <button disabled={input >= 5} aria-label={zh ? '增大参数' : 'Increase argument'}
            onClick={() => { setInput(input + 1); setPlaying(false) }}><Plus size={15}/></button>
        </div>
        <button role="switch" aria-checked={retain} className="jvm-switch"
          onClick={() => { setRetain(!retain); setPlaying(false) }}>
          <i/>{zh ? '保留静态引用' : 'Keep static reference'}
        </button>
      </div>
    </div>
    <nav className="jvm-chapters" aria-label={zh ? '实验章节' : 'Experiment chapters'}>
      {phases.map(([id, en, cn], i) => <button key={id} onClick={() => seek(at(id))}
        aria-current={step.phase === id ? 'step' : undefined}>
        <small>0{i + 1}</small>{zh ? cn : en}
      </button>)}
    </nav>
    <div className="jvm-player" ref={player}>
      <div className="jvm-stage">
        <Scenes step={step} prev={steps[index - 1]} locale={locale} paused={paused}/>
        <Transport {...{index, seek, total:steps.length, speed, setSpeed, playing, toggle, locale}}/>
      </div>
      <div className="jvm-side">
        <div className="jvm-caption" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
          <h2>{step.title}</h2>
          <p>{step.text}</p>
        </div>
        <Listing key={step.phase === 'gc' ? 'gc' : 'demo'} {...{ source, steps, step, index, seek, locale }}/>
      </div>
    </div>
    <Guide locale={locale} jump={jump} input={input} retain={retain}/>
  </article>
}
