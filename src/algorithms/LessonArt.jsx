import { useId } from 'react'

function Search({ paint, light }) {
  return <>
    <circle cx="208" cy="108" r="88" fill={paint('halo')} />
    {[94, 132, 170, 208, 246, 284, 322].map((x, i) => {
      const selected = x === 208
      return <g key={x} opacity={1 - Math.abs(i - 3) * .16}>
        <rect x={x - 16} y="88" width="32" height="40" rx="7"
          fill={paint(selected ? 'ink' : 'glass')} stroke={selected ? '#c4ecff' : light} strokeWidth="1.2" />
        <circle cx={x} cy="108" r={selected ? 5 : 2.8} fill={selected ? 'white' : light} />
      </g>
    })}
    <g className="lesson-pointer" stroke="#bce6ff" strokeWidth="3">
      <path d="M208 44v27m-9-9 9 9 9-9" />
    </g>
    <path d="M79 144v4q0 4 4 4h250q4 0 4-4v-4M208 152v11" stroke="#559dff" strokeWidth="1.5" />
    <circle cx="208" cy="166" r="3" fill={light} />
  </>
}

function Sort({ paint, light }) {
  return <>
    <path d="M74 178h268" stroke={light} strokeOpacity=".32" strokeWidth="1" />
    {[25, 46, 68, 87, 106, 64, 116, 130].map((height, i) =>
      <rect key={i} x={78 + i * 34} y={170 - height} width="22" height={height} rx="5"
        fill={paint(i === 5 ? 'glass' : 'ink')} stroke={light} strokeWidth="1"
        strokeDasharray={i === 5 ? '3 4' : undefined} strokeOpacity={i === 5 ? '.8' : '.42'} />)}
    <path d="M258 46C235 5 148 21 140 91m-8-10 8 10 10-8" stroke="#ead3ff" strokeWidth="2.6" />
    <g className="lesson-insert">
      <ellipse cx="259" cy="91" rx="42" ry="68" fill={paint('halo')} />
      <rect x="248" y="60" width="22" height="64" rx="5" fill="#edcaff" stroke="#fff5ff" strokeWidth="1.2" />
      <path d="M254 133v13m10-13v8" stroke="#d7a4ff" strokeWidth="1.7" />
    </g>
  </>
}

function Path({ paint, light }) {
  const route = 'M88 146H136V98H208V122H280V74H328'
  const walls = [3, 5, 12, 16, 18, 28, 29, 34, 36, 47, 51, 54, 56, 60]
  return <>
    {Array.from({ length: 66 }, (_, i) =>
      <rect key={i} x={78 + i % 11 * 24} y={40 + Math.floor(i / 11) * 24} width="20" height="20" rx="4"
        fill={walls.includes(i) ? '#255352' : '#0b252d'} stroke="#28625d" strokeWidth=".8" />)}
    <path d={route} stroke={light} strokeWidth="14" opacity=".13" />
    <path d={route} className="lesson-route" pathLength="1" stroke={paint('ink')} strokeWidth="4" />
    <circle cx="88" cy="146" r="31" fill={paint('halo')} />
    <circle cx="88" cy="146" r="6" fill="#0d262c" stroke={light} strokeWidth="3" />
    <circle cx="328" cy="74" r="34" fill={paint('halo')} />
    <circle cx="328" cy="74" r="7" fill="#defff8" stroke="#3effcb" strokeWidth="3" />
  </>
}

function VirtualMachine({ paint, light }) {
  const plate = 'M-80-3 -6-40Q0-43 6-40L80-3Q86 0 80 3L6 40Q0 43-6 40L-80 3Q-86 0-80-3Z'
  return <>
    <ellipse cx="208" cy="131" rx="144" ry="73" fill={paint('halo')} />
    {[1, -1].map(side => <g key={side} transform={side === 1 ? undefined : 'translate(416 0) scale(-1 1)'}>
      <path d="M151 90 114 71H91L69 60M135 105 111 93H51M141 130 106 113H81L59 124H39M150 141 116 158H71M173 151 113 181"
        stroke={paint('ink')} strokeWidth="1.25" opacity=".56" />
      {[[69, 60], [51, 93], [39, 124], [71, 158], [113, 181]].map(([x, y]) =>
        <circle key={x} cx={x} cy={y} r="2.6" fill="#271909" stroke={light} strokeWidth="1.3" />)}
      <g className="lesson-signal">
        <path d="M77 93h21M88 158h18" stroke={light} strokeWidth="2" />
        <circle cx="98" cy="93" r="12" fill={paint('halo')} />
        <circle cx="98" cy="93" r="2.4" fill="#fff4b6" />
      </g>
    </g>)}
    {[0, 1, 2].map(layer => <g key={layer} transform={'translate(208 ' + (138 - 29 * layer) + ')'}>
      <g className="lesson-chip" style={{ '--lift': -4 * layer + 'px' }}>
        <path d="M-83 0v9q0 2 3 3l74 37q6 3 12 0l74-37q3-1 3-3V0Z" fill="#632c10" stroke="#e38425" strokeWidth="1.2" />
        <path d="M0 0v50L80 12q3-1 3-3V0Z" fill="#351709" opacity=".7" />
        <path d={plate} fill="#160f0b" stroke={light} strokeWidth="1.7" />
        <path d={plate} fill={paint('glass')} />
        <path d={plate} fill={paint('halo')} />
        <path d="M-68 12l21 10.5M10 41l7-3.5M23 34.5l7-3.5M36 28l7-3.5" stroke="#ffd775" strokeWidth="2" />
        {layer === 2 && <g transform="matrix(1 .5 -1 .5 0 0)">
          <rect x="-36" y="-36" width="72" height="72" rx="5" fill="#1a1210" stroke={light} strokeWidth="1.5" />
          <rect x="-35" y="-35" width="70" height="70" rx="4" fill={paint('halo')} />
          {[0, 90, 180, 270].map(angle => <g key={angle} transform={'rotate(' + angle + ')'}>
            <path d="M-29 25V-25" stroke="#ffb133" strokeWidth="7" strokeDasharray="2 4" strokeLinecap="butt" />
            <rect x="-22" y="-22" width="20" height="20" rx="2" fill={light} stroke="#fff5c3" strokeWidth="1.5" />
          </g>)}
        </g>}
      </g>
    </g>)}
  </>
}

function Tree({ paint, light }) {
  return <>
    <path d="M138 108C138 79 208 86 208 46C208 86 278 79 278 108M91 170C91 141 138 146 138 108C138 146 181 141 181 170M235 170C235 141 278 146 278 108C278 146 325 141 325 170"
      stroke={paint('ink')} strokeWidth="2.5" />
    {[[208, 46, 17], [138, 108, 13], [278, 108, 13], [91, 170, 10], [181, 170, 10], [235, 170, 10], [325, 170, 10]]
      .map(([x, y, r]) => <g key={x} className={x === 208 ? 'lesson-root' : undefined}>
        <circle cx={x} cy={y} r={r * 3} fill={paint('halo')} />
        <circle cx={x} cy={y} r={r} fill={paint('ink')} stroke={light} strokeWidth="1.5" />
        <circle cx={x} cy={y} r={r * .33} fill="white" />
      </g>)}
  </>
}

const covers = new Map([
  ['binary-search', [Search, '#83ceff', '#2465ff']],
  ['insertion-sort', [Sort, '#dc9eff', '#7444fc']],
  ['shortest-path', [Path, '#81ffdf', '#00cd9f']],
  ['jvm', [VirtualMachine, '#ffd577', '#ff821a']],
])

export default function LessonArt({ id }) {
  const uid = useId()
  const paint = name => 'url(#' + uid + name + ')'
  const [Cover, light, accent] = covers.get(id) ?? [Tree, '#ffcd66', '#ff5347']
  return <svg className="lesson-art" viewBox="0 0 416 220" preserveAspectRatio="xMidYMid slice"
    aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id={uid + 'ink'} x1="0" y1="42" x2="0" y2="174" gradientUnits="userSpaceOnUse">
        <stop stopColor={light} /><stop offset="1" stopColor={accent} />
      </linearGradient>
      <linearGradient id={uid + 'glass'} x2="0" y2="1">
        <stop stopColor={light} stopOpacity=".24" /><stop offset="1" stopColor={accent} stopOpacity=".13" />
      </linearGradient>
      <radialGradient id={uid + 'halo'}>
        <stop stopColor={light} stopOpacity=".45" />
        <stop offset="1" stopColor={accent} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={uid + 'ambient'} r=".59">
        <stop stopColor={accent} stopOpacity=".3" /><stop offset="1" stopColor={accent} stopOpacity="0" />
      </radialGradient>
      <pattern id={uid + 'dots'} width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="7" cy="7" r=".8" fill={light} opacity=".2" />
      </pattern>
    </defs>
    <rect width="416" height="220" fill="#0a0d16" />
    <rect width="416" height="220" fill={paint('ambient')} />
    <rect width="416" height="220" fill={paint('dots')} />
    <Cover paint={paint} light={light} />
  </svg>
}
