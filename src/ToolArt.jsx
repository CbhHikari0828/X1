import { useId } from 'react'
import './tool-art.css'

function DocumentArt({ uid }) {
  return <>
    <defs>
      <linearGradient id={uid} x1=".2" y1="0" x2=".75" y2="1">
        <stop stopColor="#73ceff"/><stop offset=".52" stopColor="#3688ff"/><stop offset="1" stopColor="#2158e8"/>
      </linearGradient>
      <linearGradient id={uid + '-tile'} x2="1" y2="1">
        <stop stopColor="#408dff"/><stop offset="1" stopColor="#0d33c6"/>
      </linearGradient>
    </defs>
    <path d="M17 10a6 6 0 0 1 6-6h20l14 14v34a6 6 0 0 1-6 6H23a6 6 0 0 1-6-6Z" fill={'url(#' + uid + ')'}/>
    <path className="art-fx art-fold" d="M43 4v9a5 5 0 0 0 5 5h9Z" fill="#c6ebff"/>
    <g stroke="white" strokeOpacity=".88" strokeWidth="2.6" strokeLinecap="round">
      {[24, 32, 40, 48].map((y, i) => <path key={y} className="art-fx art-line"
        style={{ '--offset': i * 65 + 'ms' }} d={'M25 ' + y + 'H' + (i === 3 ? 42 : 49)}/>)}
    </g>
    <g className="art-fx art-tile">
      <rect x="7" y="25" width="31" height="32" rx="6" fill="#002195" opacity=".2"/>
      <rect x="4" y="23" width="31" height="31" rx="6" fill={'url(#' + uid + '-tile)'}/>
      <path d="m10.5 31.8 3.8 13.3h1.4l3.8-12.2 3.6 12.2h1.5l3.8-13.3" stroke="white" strokeLinejoin="round" strokeWidth="3.2"/>
    </g>
  </>
}

function WaveArt({ uid }) {
  return <>
    <linearGradient id={uid} x1="1" y1="50" x2="63" y2="15" gradientUnits="userSpaceOnUse">
      <stop stopColor="#4d55f7"/><stop offset=".45" stopColor="#8443f8"/>
      <stop offset=".78" stopColor="#be64f8"/><stop offset="1" stopColor="#fc8bcf"/>
    </linearGradient>
    {[12, 28, 52, 36, 46, 24, 14].map((h, i) =>
      <rect key={i} className="art-fx art-bar" x={2 + i * 9} y={32 - h / 2} width="6" height={h} rx="3"
        fill={'url(#' + uid + ')'} style={{ '--offset': i * 53 + 'ms', '--peak': 1.7 - h / 80 }}/>)}
  </>
}

function GlobeArt({ uid }) {
  return <>
    <defs>
      <linearGradient id={uid} x1=".15" y1="0" x2=".82" y2="1">
        <stop stopColor="#48e6ba"/><stop offset=".5" stopColor="#0fbf99"/><stop offset="1" stopColor="#00948d"/>
      </linearGradient>
      <linearGradient id={uid + '-pointer'} x1=".7" y1=".1" x2=".28" y2="1">
        <stop stopColor="#0bc8a5"/><stop offset="1" stopColor="#007c79"/>
      </linearGradient>
    </defs>
    <circle cx="30" cy="29" r="25" fill={'url(#' + uid + ')'}/>
    <g className="art-fx art-grid" stroke="#e7fff9" strokeWidth="2.4" opacity=".95">
      {['west', 'middle', 'east'].map(side =>
        <path key={side} className={'art-fx art-meridian ' + side} d="M30 5a24 24 0 0 1 0 48"
          vectorEffect="non-scaling-stroke" strokeWidth="1.9"/>)}
      <path d="M5 29h50M10.4 14.5c11 5 28 5 39.3 0M10.4 43.5c11-5 28-5 39.3 0"/>
    </g>
    <circle cx="30" cy="29" r="24.7" stroke={'url(#' + uid + ')'} strokeWidth="2.6"/>
    <circle className="art-fx art-ring" cx="28" cy="28" r="10" stroke="white" strokeWidth="2" opacity="0"/>
    <path className="art-fx art-pointer" d="M34 36q-1-3 2-2l23.3 8.6q3 1.4 0 2.8l-8 2.3 7.4 7.4q1.4 1.4 0 2.8l-2.4 2.4q-1.4 1.4-2.8 0l-7.2-7.5-2.9 7.5q-1.6 3.2-2.7 0Z"
      fill={'url(#' + uid + '-pointer)'} stroke="#f3fffe" strokeWidth="2.2" strokeLinejoin="round"/>
  </>
}

function AlgorithmArt({ uid }) {
  return <>
    <linearGradient id={uid} x1="18" y1="4" x2="42" y2="58" gradientUnits="userSpaceOnUse">
      <stop stopColor="#ffbd29"/><stop offset=".48" stopColor="#ff8122"/><stop offset="1" stopColor="#ff504c"/>
    </linearGradient>
    <path d="M16 31C16 20 32 21 32 10C32 21 48 20 48 31M8 53C8 43 16 42 16 31C16 42 24 43 24 53M40 53C40 43 48 42 48 31C48 42 56 43 56 53"
      stroke={'url(#' + uid + ')'} strokeWidth="4.5"/>
    <g fill={'url(#' + uid + ')'}>
      {[[32, 10, 8], [16, 31, 7], [48, 31, 7], [8, 53, 6], [24, 53, 6], [40, 53, 6], [56, 53, 6]]
        .map(([cx, cy, r], i) => <circle key={i} className="art-fx art-node" cx={cx} cy={cy} r={r}
          style={{ '--offset': (8 - r) * 185 + 'ms' }}/>)}
    </g>
    <circle cx="32" cy="10" r="3" fill="white"/>
  </>
}

const artwork = { word: DocumentArt, audio: WaveArt, web: GlobeArt, algorithms: AlgorithmArt }

export default function ToolArt({ id }) {
  const uid = useId()
  const Art = artwork[id]
  return <svg className="tool-art" viewBox="0 0 64 64" aria-hidden="true" fill="none"><Art uid={uid}/></svg>
}
