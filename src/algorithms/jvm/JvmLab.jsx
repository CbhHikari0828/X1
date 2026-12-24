import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Minus, Plus } from 'lucide-react'
import { labels } from '../labels'
import { createLesson, phases } from './timeline'
import Scenes from './Scenes'
import SlideControls from './SlideControls'
import Guide from './Guide'
import './jvm.css'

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
  const showRoot = step.phase === 'gc' && !gc
  const currentLine = showRoot ? 12 : step.line
  const term = showRoot ? 'saved' : step.focus.source
  const options = [
    ['source', 'Demo.java'],
    ['bytes', zh ? '字节码' : 'Bytecode'],
    ...(step.phase === 'gc' ? [['gc', zh ? '回收伪代码' : 'GC pseudocode']] : []),
  ]
  useLayoutEffect(() => {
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

export default function JvmLab({ locale, paused }) {
  const zh = locale === 'zh'
  const [input, setInput] = useState(5)
  const [retain, setRetain] = useState(false)
  const [index, setIndex] = useState(0)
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
      <div className="jvm-settings">
        <div className="jvm-input">
          <button disabled={input <= -5} aria-label={zh ? '减小参数' : 'Decrease argument'}
            onClick={() => setInput(input - 1)}><Minus size={15}/></button>
          <code>add({input})</code>
          <button disabled={input >= 5} aria-label={zh ? '增大参数' : 'Increase argument'}
            onClick={() => setInput(input + 1)}><Plus size={15}/></button>
        </div>
        <button role="switch" aria-checked={retain} className="jvm-switch"
          onClick={() => setRetain(!retain)}>
          <i/>{zh ? '保留静态引用' : 'Keep static reference'}
        </button>
      </div>
    </div>
    <nav className="jvm-chapters" aria-label={zh ? '实验章节' : 'Experiment chapters'}>
      {phases.map(([id, en, cn], i) => <button key={id} onClick={() => setIndex(at(id))}
        aria-current={step.phase === id ? 'step' : undefined}>
        <small>0{i + 1}</small>{zh ? cn : en}
      </button>)}
    </nav>
    <div className="jvm-player" ref={player}>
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
        <Listing key={step.phase === 'gc' ? 'gc' : 'demo'} seek={setIndex} {...{ source, steps, step, index, locale }}/>
      </div>
    </div>
    <Guide locale={locale} jump={jump} input={input}/>
  </article>
}
