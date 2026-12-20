import { ArrowDown, X } from 'lucide-react'

function Legend({ items }) {
  return <div className="algo-key">
    {items.map(([tone, label]) => <span key={label}><i className={tone} />{label}</span>)}
  </div>
}

export function ArrayDiagram({ step, labels }) {
  const { left, right, mid, found, values } = step
  const markers = [[left, 'L', labels.left], [mid, 'M', labels.middle], [right, 'R', labels.right]]
  const range = left <= right
  const size = 100 / values.length
  return <>
    <div className="algo-array" style={{ '--cols': values.length }}>
      {values.map((n, i) => {
        const active = i === mid && range
        const rejected = i < left || i > right
        const marks = range ? markers.filter(([pos]) => pos === i).map(([, letter]) => letter) : []
        return <div key={i} className={'algo-cell' + (rejected ? ' excluded' : active ? found ? ' hit' : ' probe' : '')}>
          {marks.length > 0 && <span className="algo-pointer">{marks.join('·')}<ArrowDown size={14} /></span>}
          <strong>{n}</strong>
          <small>{i}</small>
        </div>
      })}
      <div className="algo-bracket" style={{ left: left * size + '%', width: Math.max(0, right - left + 1) * size + '%', opacity: Number(range) }} />
    </div>
    <div className="algo-key">
      {markers.map(([pos, letter, label]) =>
        <span key={letter}><b>{letter}</b>{label}</span>
      )}
    </div>
  </>
}

export function BarsDiagram({ step, labels }) {
  const { values, order, active, compare, sorted } = step
  const max = Math.max(...values)
  return <>
    <div className="algo-bars" style={{ '--cols': values.length }}>
      {values.map((n, i) => {
        const state = i === active ? 'current' : i === compare ? 'comparing' : i < sorted ? 'done' : ''
        return <div className={'algo-bar ' + state} key={order[i]}
          style={{ transform: 'translateX(' + i * 100 + '%)', height: (10 + 90 * n / max) + '%' }}>
          <strong>{n}</strong>
        </div>
      })}
    </div>
    <Legend items={ [['done', labels.sorted], ['current', labels.active], ['comparing', labels.compare]] } />
  </>
}

export function GridDiagram({ input, step, labels }) {
  const { rows, cols, start, end, walls } = input
  const { visited, frontier, path } = step
  const line = path.map(i => [i % cols + 0.5, Math.floor(i / cols) + 0.5].join(',')).join(' ')
  return <>
    <div className="algo-grid" style={{ '--cols': cols, aspectRatio: cols + ' / ' + rows }}>
      {Array.from({ length: rows * cols }, (_, i) => {
        const state = walls.includes(i) ? 'wall' : path.includes(i) ? 'route'
          : frontier.includes(i) ? 'frontier' : visited.includes(i) ? 'visited' : ''
        return <div key={i} className={state}>
          {i === start ? <b title={labels.start}>S</b> : i === end ? <b title={labels.end}>G</b>
            : state === 'wall' ? <X size={12} /> : state === 'frontier' ? <i/> : null}
        </div>
      })}
      {line && <svg viewBox={'0 0 ' + cols + ' ' + rows} aria-hidden="true">
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth=".12" strokeLinecap="round"
          strokeLinejoin="round" pathLength="1" />
      </svg>}
    </div>
    <Legend items={ [['wall', labels.wall], ['visited', labels.visited], ['frontier', labels.frontier], ['route', labels.route]] } />
  </>
}
