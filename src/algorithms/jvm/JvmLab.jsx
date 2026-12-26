import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, Minus, Plus, SlidersHorizontal } from 'lucide-react'
import { labels } from '../labels'
import { createLesson, phases } from './timeline'
import Scenes from './Scenes'
import SlideControls from './SlideControls'
import Guide from './Guide'
import './jvm.css'

function useCompactLayout() {
  const query = useMemo(() => matchMedia('(max-width: 960px), (max-height: 510px)'), [])
  const [compact, setCompact] = useState(query.matches)
  useEffect(() => {
    const resize = () => setCompact(query.matches)
    query.addEventListener('change', resize)
    return () => query.removeEventListener('change', resize)
  }, [query])
  return compact
}

function Parameters({ zh, input, setInput, retain, setRetain }) {
  const [placement, setPlacement] = useState(null)
  const panelId = useId()
  const root = useRef(null)
  const toggle = useRef(null)
  const label = zh ? '实验参数' : 'Parameters'
  const open = placement !== null

  useEffect(() => {
    if (!open) return
    function dismissOutside(event) {
      if (!root.current.contains(event.target)) setPlacement(null)
    }
    function escape(event) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setPlacement(null)
      toggle.current.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('focusin', dismissOutside)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('focusin', dismissOutside)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open])

  function togglePanel() {
    if (open) return setPlacement(null)
    const { top, bottom } = toggle.current.getBoundingClientRect()
    setPlacement(innerHeight - bottom < 154 && top > 154 ? 'above' : 'below')
  }

  return <div className="jvm-options" ref={root}>
    <button className="jvm-settings-toggle" ref={toggle} type="button" onClick={togglePanel}
      aria-expanded={open} aria-controls={panelId} aria-label={label} title={label}>
      <SlidersHorizontal size={16} aria-hidden="true"/><span>{label}</span>
    </button>
    <div className="jvm-settings" id={panelId} role="group" aria-label={label} hidden={!open} data-position={placement}>
      <div className="jvm-argument">
        <span>{zh ? '实参' : 'Argument'}</span>
        <div className="jvm-input">
          <button type="button" disabled={input <= -5} aria-label={zh ? '减小参数' : 'Decrease argument'}
            onClick={() => setInput(input - 1)}><Minus size={15}/></button>
          <code aria-live="polite">add({input})</code>
          <button type="button" disabled={input >= 5} aria-label={zh ? '增大参数' : 'Increase argument'}
            onClick={() => setInput(input + 1)}><Plus size={15}/></button>
        </div>
      </div>
      <button type="button" role="switch" aria-checked={retain} className="jvm-switch"
        onClick={() => setRetain(!retain)}>
        {zh ? '保留静态引用' : 'Keep static reference'}<i/>
      </button>
    </div>
  </div>
}

function syntax(line) {
  return line.split(/(\b(?:int|public|static|class|return|new|null|void|while|for|if|in)\b)/g)
    .map((token, j) => j % 2 ? <b key={j}>{token}</b> : token)
}

function Highlight({ text, term, code }) {
  const start = term ? text.indexOf(term) : -1
  const format = value => code ? syntax(value) : value
  if (start < 0) return format(text)
  return <>{format(text.slice(0, start))}<mark>{term}</mark>{format(text.slice(start + term.length))}</>
}

function Listing({ source, steps, step, index, seek, locale, id, expanded }) {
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
  const showRoot = step.phase === 'gc' && !gc
  const currentLine = showRoot ? 12 : step.line
  const term = showRoot ? 'saved' : step.focus.source
  const options = [
    ['source', 'Demo.java'],
    ['bytes', zh ? '字节码' : 'Bytecode'],
    ...(step.phase === 'gc' ? [['gc', zh ? '回收伪代码' : 'GC pseudocode']] : []),
  ]
  useLayoutEffect(() => {
    if (!expanded) return
    const el = listing.current
    const row = el.querySelector('.current')
    if (!row) { el.scrollTop = 0; return }
    function revealCurrent() {
      const top = row.offsetTop - el.scrollTop
      if (top < 8 || top + row.offsetHeight > el.clientHeight - 8) {
        el.scrollTop = Math.max(0, row.offsetTop - el.clientHeight * .4)
      }
    }
    revealCurrent()
    const observer = new ResizeObserver(revealCurrent)
    observer.observe(el)
    return () => observer.disconnect()
  }, [index, mode, text, expanded])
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
  return <div className="jvm-listing" id={id} hidden={!expanded}>
    <div className="jvm-tabs">
      {options.map(([value, label]) => <button type="button" aria-pressed={value === mode} key={value} aria-label={label}
        onClick={() => { setMode(value); setCopy('') }}>
        {value === 'gc' ? <><span>{label}</span><span className="jvm-short">{zh ? '伪代码' : 'GC'}</span></> : label}
      </button>)}
      <button className="icon" aria-label={t.copy} title={t.copy} onClick={copyText}>
        {copy === 'copied' ? <Check size={16}/> : <Copy size={16}/>}
      </button>
      {copy && <small role="status">{t[copy]}</small>}
    </div>
    <div ref={listing} className="jvm-lines" tabIndex={0} role="region" aria-label={options.find(([id]) => id === mode)[1]}>
      {bytes ? instructions.map(s =>
        <button type="button" key={s.index} className={s.index === index ? 'current' : ''}
          aria-current={s.index === index ? 'step' : undefined} onClick={() => seek(s.index)}>
          <span>{s.method}</span><b>{s.pc}</b><code>
            {s.index === index ? <Highlight text={s.op} term={s.op.split(' ')[1] ?? s.op}/> : s.op}
          </code>
        </button>
      ) : <pre><code>{text.split('\n').map((line, i) =>
        <span key={i} data-line={i + 1} className={i + 1 === currentLine ? 'current' : ''}>
          <Highlight text={line} term={i + 1 === currentLine ? term : null} code/>{'\n'}
        </span>)}</code></pre>}
    </div>
  </div>
}

export default function JvmLab({ locale, paused, presenting }) {
  const zh = locale === 'zh'
  const [input, setInput] = useState(5)
  const [retain, setRetain] = useState(false)
  const [index, setIndex] = useState(0)
  const compact = useCompactLayout()
  const layout = presenting ? 'presentation' : compact ? 'mobile' : 'desktop'
  const [codeVisibility, setCodeVisibility] = useState({ desktop: true, mobile: false, presentation: false })
  const expanded = codeVisibility[layout]
  const codeId = useId()
  const codeLabel = expanded ? (zh ? '收起代码' : 'Hide code') : (zh ? '查看代码' : 'Show code')
  const chapterLabel = zh ? '实验章节' : 'Experiment chapters'
  const stage = useRef(null)
  const player = useRef(null)
  const { steps, source } = useMemo(() => createLesson({ locale, input, retain }), [locale, input, retain])
  const step = steps[index]
  const at = phase => steps.findIndex(item => item.phase === phase)
  function jump(phase) {
    setIndex(at(phase))
    player.current.scrollIntoView({ behavior: 'instant', block: 'start' })
  }
  return <article className="jvm" aria-labelledby="lab-title">
    <div className="jvm-intro">
      <p>{zh ? '跟踪一段 Java 程序，从编译到执行，再看哪些对象能留在堆中。' :
        'Follow one Java program from source to output, then see what survives on the heap.'}</p>
      {compact && <div className="jvm-picker">
        <select className="jvm-chapter-select" aria-label={chapterLabel} value={step.phase}
          onChange={event => setIndex(at(event.target.value))}>
          {phases.map(([id, en, cn], i) => <option value={id} key={id}>0{i + 1} · {zh ? cn : en}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden="true"/>
      </div>}
      <Parameters {...{ zh, input, setInput, retain, setRetain }}/>
    </div>
    {!compact && <nav className="jvm-chapters" aria-label={chapterLabel}>
      {phases.map(([id, en, cn], i) => <button key={id} onClick={() => setIndex(at(id))}
        aria-current={step.phase === id ? 'step' : undefined}>
        <small>0{i + 1}</small>{zh ? cn : en}
      </button>)}
    </nav>}
    <div className="jvm-player" ref={player} data-code={expanded ? 'open' : 'closed'}>
      <div className="jvm-stage" ref={stage}>
        <Scenes step={step} prev={steps[index - 1]} locale={locale} paused={paused}/>
        <SlideControls stage={stage} index={index} total={steps.length} onChange={setIndex} locale={locale}/>
      </div>
      <div className="jvm-side">
        <div className="jvm-caption" aria-live="polite" aria-atomic="true">
          <div key={index} className="jvm-slide-text">
            <h2>{step.title}</h2>
            <p><Highlight text={step.text} term={step.focus.caption}/></p>
          </div>
        </div>
        <div className="jvm-code">
          <button type="button" className="jvm-code-toggle" aria-expanded={expanded} aria-controls={codeId}
            aria-label={codeLabel} title={codeLabel} onClick={() => setCodeVisibility({ ...codeVisibility, [layout]: !expanded })}>
            <ChevronDown size={17} aria-hidden="true"/>{!expanded && codeLabel}
          </button>
          <Listing key={step.phase === 'gc' ? 'gc' : 'demo'} seek={setIndex} id={codeId}
            {...{ source, steps, step, index, locale, expanded }}/>
        </div>
      </div>
    </div>
    <Guide locale={locale} jump={jump} input={input}/>
  </article>
}
