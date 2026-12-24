import { useId, useLayoutEffect, useRef } from 'react'
import { Box, Cpu, Layers, Terminal } from 'lucide-react'

function Pipeline({ stage, zh }) {
  const id = useId()
  const nodes = ['Demo.java', 'Demo.class', 'JVM']
  const captions = zh ? ['源代码', '字节码', '虚拟机'] : ['Source', 'Bytecode', 'Virtual machine']
  const active = stage === 0 ? 0 : stage === 2 ? 1 : 2
  const colors = ['#70caff', '#b5a1ff', '#ffb451']
  return <div className="jvm-pipeline">
    <svg viewBox="0 0 720 276" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <defs>
        <radialGradient id={id + 'aura'}>
          <stop stopColor="white" stopOpacity=".26"/>
          <stop offset="1" stopColor="white" stopOpacity="0"/>
        </radialGradient>
        {colors.map((tone, i) => <linearGradient key={tone} id={id + i} x2=".84" y2="1">
          <stop stopColor={tone} stopOpacity=".6"/><stop offset="1" stopColor={tone} stopOpacity=".06"/>
        </linearGradient>)}
      </defs>
      <g stroke="#26334d" strokeWidth="1.3">
        {Array.from({ length: 5 }, (_, i) => <path key={i} transform={'translate(0 ' + (i * 7) + ')'}
          d="M8 96H46L141 146H570L664 96H712M8 215H68L141 177H570L646 215H712"/>)}
      </g>
      {[0, 1].map(i => <g transform={'translate(' + i * 240 + ' 0)'} key={i}>
        <path d="M184 159h112" stroke={colors[i]} strokeOpacity=".55" strokeWidth="2"/>
        <path d="M184 159h112" stroke={colors[i]} strokeWidth="3" className="jvm-signal"/>
        <path d="M232 153l8 6-8 6m9-12 8 6-8 6" stroke="#dbedff" strokeWidth="2"/>
      </g>)}
      {colors.map((tone, i) => <g key={tone} transform={'translate(' + (120 + 240 * i) + ' 164)'} color={tone}>
        <ellipse cy="-12" rx="100" ry="54" fill={tone} opacity=".08"/>
        <path d="M-89 0v10l89 46 89-46V0" fill="#0e1729" stroke={tone} strokeOpacity=".5" strokeWidth="1.3"/>
        <path d="M-89 0 0-46 89 0 0 46Z" fill="#0c1424" stroke={tone} strokeWidth="1.7"/>
        <path d="M-89 0 0-46 89 0 0 46Z" fill={'url(#' + id + i + ')'}/>
        <path d="M-72 0 0-37 72 0 0 37Z" stroke={tone} opacity=".6" strokeDasharray="3 6"/>
        <g className={'jvm-node' + (active === i ? ' lit' : '')}>
          <circle cy="-53" r="102" fill={'url(#' + id + 'aura)'}/>
          {i < 2 ? <g transform="matrix(1 .22 0 1 -48 -115)" stroke={tone} strokeWidth="1.7">
            <path d="M0 0h72l24 24v81q0 7-7 7H7q-7 0-7-7Z" fill="#0b1427"/>
            <path d="M0 0h72l24 24v81q0 7-7 7H7q-7 0-7-7Z" fill={'url(#' + id + i + ')'}/>
            <path d="M72 0v20q0 4 4 4h20" fill={tone} fillOpacity=".4"/>
            {i === 0 ? <g strokeWidth="4">
              <path d="M17 25h28M25 41h24M25 57h50M34 73h29M17 89h18"/>
              <path d="M57 41h12M25 73h2" stroke="#fff"/>
            </g> : <g fontSize="15" fill="#e2dfff" stroke="none" textAnchor="middle" fontFamily="var(--font-code)">
              <text x="40" y="24">CA FE</text><text x="48" y="45">BA BE</text>
              <text x="48" y="70" fill={tone}>001101</text><text x="48" y="91" fill={tone}>101000</text>
            </g>}
          </g> : [0, 1, 2].map(layer => <g key={layer} transform={'translate(0 ' + (-21 - layer * 29) + ')'}>
            <g className="jvm-die" style={{'--lift': -layer * 6 + 'px'}}>
              <path d="M-75 0v11L0 50l75-39V0" fill="#4d250e" stroke={tone}/>
              <path d="M-75 0 0-39 75 0 0 39Z" stroke={tone} strokeWidth="2" fill="#271707"/>
              <path d="M-75 0 0-39 75 0 0 39Z" fill={'url(#' + id + i + ')'}/>
              <path d="m-59 16 18 9M18 34l35-18" stroke={tone} strokeWidth="2" strokeDasharray="4 5"/>
              {layer === 2 && <g transform="matrix(1 .52 -1 .52 0 0)">
                <rect x="-29" y="-29" width="58" height="58" rx="4" stroke="#ffe6a6" strokeWidth="2"/>
                {[-1,1].flatMap(x => [-1,1].map(y =>
                  <rect key={x+','+y} x={x*12-10} y={y*12-10} width="20" height="20" rx="2" fill={tone}/>))}
              </g>}
            </g>
          </g>)}
        </g>
      </g>)}
    </svg>
    <div className="jvm-names">{nodes.map((node, i) =>
      <div key={node} style={{ color: active === i ? colors[i] : '#e3eaf8' }}>
        <strong>{node}</strong><small>{captions[i]}</small>
      </div>)}</div>
  </div>
}

function Tiers({ stage, zh }) {
  const nodes = zh ? ['解释器', 'C1 编译器', 'C2 编译器'] : ['Interpreter', 'C1 compiler', 'C2 compiler']
  const descriptions = zh ? ['执行字节码', '采集执行剖面', '优化热点路径'] : ['Run bytecode', 'Collect profiles', 'Optimize hot paths']
  const notes = zh ? ['方法调用和循环回边', '机器码 + 采样', '内联 + 代码缓存', '假设失效 · 重建栈帧'] :
    ['Method calls and loop backedges', 'Machine code + profiling', 'Inlining + code cache', 'Invalidated assumption · reconstruct frames']
  return <div className="jvm-tiers">
    <svg viewBox="0 0 600 300" aria-hidden="true">
      <path d="M92 200H300V139H508V78" stroke="#384767" strokeWidth="3" fill="none"/>
      <path d="M92 200H300V139H508V78" stroke="#ffbe64" strokeWidth="3" fill="none"
        pathLength="2" strokeDasharray="2" strokeDashoffset={stage === 3 ? 2 : 2 - stage}/>
      <path d="M510 97V234Q510 252 492 252H110Q92 252 92 234V205m-7 10 7-10 7 10"
        fill="none" stroke={stage === 3 ? '#fca78d' : '#566380'} strokeWidth="2" strokeDasharray="6 5"/>
      {nodes.map((node, i) => <g transform={'translate(' + (92+208*i) + ' ' + (200-61*i) + ')'}
        key={node} className={stage % 3 === i ? 'current' : ''}>
        <rect x="-85" y="-65" width="170" height="82" rx="15"/>
        <text y="-31" fontSize="21" fill="#f5f7ff">{node}</text>
        <text y="-5" fontSize="17" fill="#bbccdf">{descriptions[i]}</text>
      </g>)}
      <text x="300" y="286" fontSize="19" fill="#ffc264">{notes[stage]}</text>
    </svg>
  </div>
}

// Layout coordinates ignore the short entrance transforms.
function memoryPorts(root) {
  const ports = {}
  for (const el of root.querySelectorAll('[data-port]')) {
    let x = el.offsetLeft + el.offsetWidth / 2
    let y = el.offsetTop + el.offsetHeight / 2
    for (let parent = el.offsetParent; parent && parent !== root; parent = parent.offsetParent) {
      x += parent.offsetLeft + parent.clientLeft
      y += parent.offsetTop + parent.clientTop
    }
    ports[el.dataset.port] = [x, y]
  }
  return ports
}

function useTransfer(step, prev, paused) {
  const panel = useRef(null)
  const previous = useRef(null)
  useLayoutEffect(() => {
    if (paused) return
    const root = panel.current
    const observer = new ResizeObserver(() => {
      if (previous.current) previous.current.ports = memoryPorts(root)
    })
    observer.observe(root)
    return () => observer.disconnect()
  }, [paused])
  useLayoutEffect(() => {
    const root = panel.current
    if (paused) {
      previous.current = null
      return
    }
    const ports = memoryPorts(root)
    const last = previous.current
    previous.current = { step, ports }
    const { from, to, value } = step.focus
    if (!from || !last || last.step !== prev) return
    // A popped slot exists only in the previous frame. A new array only in this one.
    const start = last.ports[from] ?? ports[from]
    const end = ports[to]
    if (!start || !end) return
    const token = root.querySelector('.jvm-token')
    token.textContent = value
    const position = ([x,y]) => 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'
    const middle = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2 - 24]
    const animation = token.animate([
      { transform: position(start), opacity: 0 },
      { transform: position(start), opacity: 1, offset: .12 },
      { transform: position(middle), opacity: 1, offset: .48 },
      { transform: position(end), opacity: 1, offset: .9 },
      { transform: position(end), opacity: 0 },
    ], { duration: 620, easing: 'ease-in-out' })
    return () => animation.cancel()
  }, [step, prev, paused])
  return panel
}

function Values({ title, values, before = [], locals, active, focus }) {
  const port = locals ? 'local' : 'top'
  const highlight = focus.to === port || (locals && focus.from === port)
  return <div className="jvm-values">
    <span>{title}</span>
    {values.length ? values.map((value, i) =>
      <code key={i + ':' + value} data-ref={value === '#1'} data-changed={before[i] !== value}
        data-port={active && i === values.length - 1 ? port : undefined}
        data-focus={active && i === values.length - 1 && highlight || undefined}>
        {locals && <small>{i}</small>}{value}
      </code>) : <i>∅</i>}
  </div>
}

function Memory({ step, prev, zh, paused }) {
  const panel = useTransfer(step, prev, paused)
  const { focus } = step
  const beforeStack = prev?.frames?.at(-1)?.stack ?? []
  const involved = port => focus.from === port || focus.to === port || undefined
  const hasRef = step.frames.some(f => f.locals.includes('#1') || f.stack.includes('#1'))
  return <div className="jvm-memory" ref={panel}>
    <code aria-hidden="true" className="jvm-token"/>
    <div className="jvm-stack">
      <h3><Layers size={16}/>{zh ? '虚拟机栈' : 'JVM stack'}<small>{zh ? '主线程' : 'main thread'}</small></h3>
      <div>
        {!step.frames.length && <div className="jvm-void">{zh ? '栈帧已弹出' : 'Frame popped'}</div>}
        {step.frames.map((frame, i) => {
          const before = prev?.frames?.[i]
          const active = i === step.frames.length - 1
          return <section key={frame.name} className={'jvm-frame' + (active ? ' active' : '')}>
            <div><code>{frame.name}()</code><small>{active ? (zh ? '当前帧' : 'Active') : (zh ? '等待返回' : 'Suspended')}</small></div>
            <Values locals active={active} focus={focus} title={zh ? '局部变量' : 'Locals'} values={frame.locals} before={before?.locals}/>
            <Values active={active} focus={focus} title={zh ? '操作数栈' : 'Operands'} values={frame.stack} before={before?.stack}/>
          </section>
        })}
        {step.frames.length === 1 && <div className="jvm-before">
          <span>{zh ? '执行前的操作数栈' : 'Operands before'}</span>
          <code>{beforeStack.length ? beforeStack.map((value, i) =>
            <span key={i}>{i > 0 && ' · '}{focus.from === 'top' && i === beforeStack.length - 1 ? <mark>{value}</mark> : value}</span>
          ) : '∅'}</code>
          <small>{zh ? '从左向右读，栈顶在右' : 'Stack top on the right'}</small>
        </div>}
      </div>
    </div>
    <div className="jvm-shared">
      <h3><Box size={16}/>{zh ? '共享数据' : 'Shared data'}</h3>
      <section className="jvm-fields">
        <span>{zh ? 'Demo 静态字段' : 'Demo statics'}</span>
        <div><code>bias</code><code data-port="bias" data-focus={involved('bias')} key={step.bias}>{step.bias}</code></div>
        <div><code>saved</code><code data-port="saved" data-focus={involved('saved')} key={step.saved} data-ref={step.saved === '#1'}>{step.saved}</code></div>
      </section>
      <section className={'jvm-heap' + (hasRef ? ' linked' : '') + (step.saved === '#1' ? ' kept' : '')}>
        <span>{zh ? '堆' : 'Heap'}</span>
        {step.heap === null ? <div className="jvm-void">{zh ? '尚未分配数组' : 'No array yet'}</div> :
          <div className="jvm-object">
            <code data-port="array" data-focus={involved('array')}>#1 · int[1]</code>
            <div><span>[0]</span><code data-port="cell" data-focus={involved('cell')} key={step.heap}>{step.heap}</code></div>
          </div>}
      </section>
    </div>
  </div>
}

function Reachability({ step, zh }) {
  const { marked, removed, retain, frontier } = step
  const marker = useId()
  const color = id => removed.includes(id) ? '#fa928a' : marked.includes(id) ? '#55edba' : '#a7b5d5'
  const edge = (d, id) => <path d={d} stroke={color(id)} strokeWidth="2" fill="none"
    markerEnd={'url(#' + marker + ')'} className={marked.includes(id) ? 'jvm-edge' : undefined}/>
  return <div className="jvm-graph">
    <svg viewBox="0 0 600 272" role="img" aria-label={zh ? '根引用与堆对象的可达性' : 'Reachability from roots to heap objects'}>
      <defs>
        <marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M1 1L7 4L1 7" fill="none" stroke="#b3c5d8" strokeWidth="1.4"/>
        </marker>
      </defs>
      {[retain ? 'Demo.saved' : 'saved = null', zh ? '其他根' : 'Other root'].map((label, i) =>
        <g key={i} transform={'translate(16 ' + (36 + 94 * i) + ')'}>
          <rect width="147" height="48" rx="13" fill="#142849" stroke="#5b98ff"/>
          <text x="73" y="31" fontSize="19" fill="#a6ceff">{label}</text>
        </g>)}
      {retain && edge('M163 60H253', '#1')}
      {edge('M163 154H253', 'A')}
      {edge('M332 154H454', 'B')}
      {edge('M328 224Q390 199 461 224', 'D')}
      {edge('M461 245Q390 270 328 245', 'C')}
      {[['#1',293,60], ['A',293,154], ['B',495,154], ['C',293,234], ['D',495,234]].map(([id,x,y]) =>
        <g key={id} transform={'translate(' + x + ' ' + y + ')'} color={color(id)}>
          <circle r="32" stroke="currentColor" fill="currentColor" fillOpacity=".1" strokeWidth="1.8" strokeDasharray={removed.includes(id) ? '4 4' : undefined}/>
          {step.focus.nodes.includes(id) && <circle r="36" fill="none" stroke="var(--amber)" className="jvm-ring"/>}
          <text y="7" fill="currentColor" fontSize="22" opacity={removed.includes(id) ? .45 : 1}>{id}</text>
          {removed.includes(id) && <path d="M-22 22L22-22" stroke="currentColor" strokeWidth="2"/>}
        </g>)}
      <text x="447" y="67" fontSize="21" fill={color('#1')} textDecoration={removed.includes('#1') ? 'line-through' : undefined}>
        int[] &#123; {step.value} &#125;
      </text>
    </svg>
    <div className="jvm-sets">
      <span>{zh ? '待扫描' : 'Worklist'} <b>{frontier.join(' · ') || '∅'}</b></span>
      <span>{zh ? '已标记' : 'Marked'} <b>{marked.join(' · ') || '∅'}</b></span>
      <span>{zh ? '已回收' : 'Freed'} <b>{removed.join(' · ') || '∅'}</b></span>
    </div>
  </div>
}

export default function Scenes({ step, prev, locale, paused }) {
  const zh = locale === 'zh'
  const gc = step.phase === 'gc'
  const jit = step.phase === 'jit'
  const startup = step.phase === 'load'
  const name = gc ? (zh ? '可达性分析' : 'Reachability') : jit ? (zh ? 'HotSpot · 独立示例' : 'HotSpot · separate example')
    : startup ? (zh ? '类的生命周期' : 'Class lifecycle') : (zh ? '指令执行后' : 'After execution')
  const state = startup ? (zh ? ['编译','加载','验证','准备','解析'] : ['Compile','Load','Verify','Prepare','Resolve'])[step.stage]
    : gc ? (zh ? '教学模拟' : 'Simulation') : jit ? 'JIT' : step.method + ' @' + step.pc
  return <div className="jvm-screen">
    <div className="jvm-display" key={step.phase}><span><Cpu size={18}/>{name}</span><code>{state}</code></div>
    {startup ? <Pipeline stage={step.stage} zh={zh}/> : jit ? <Tiers stage={step.stage} zh={zh}/> :
      gc ? <Reachability step={step} zh={zh}/> : <Memory step={step} prev={prev} zh={zh} paused={paused}/>}
    <div className="jvm-monitor">
      <Terminal size={17}/><code key={step.op}>{step.op}</code>
      {step.output != null && <span>stdout <b data-focus={step.focus.to === 'output' || undefined}>{step.output}</b></span>}
    </div>
  </div>
}
