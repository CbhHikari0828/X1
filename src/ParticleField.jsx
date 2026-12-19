import MotionCanvas from './MotionCanvas'
import { createGlobeMotion, homeX, homeY } from './globeMotion'

const clamp = n => Math.min(1, Math.max(0, n))
const smooth = t => t * t * (3 - 2 * t)
const palette = [
  [44, 93, 255], [49, 91, 255], [56, 89, 254], [94, 81, 214],
  [160, 72, 161], [226, 61, 104], [255, 63, 71], [255, 111, 27], [255, 194, 5],
]

// Sample a continuous colour band without allocating CSS strings during a frame.
const colors = Array.from({ length: 256 }, (_, index) => {
  const n = index / 255 * (palette.length - 1)
  const i = Math.min(Math.floor(n), palette.length - 2)
  const rgb = palette[i].map((v, k) => Math.round(v + (palette[i + 1][k] - v) * (n - i)))
  return 'rgb(' + rgb.join(',') + ')'
})

// A staggered field with repeatable jitter. The extra rows allow for parallax.
function field(w, h, spacing) {
  const points = []
  let seed = 731
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const cols = Math.ceil(w / (2 * spacing)) + 4
  const rows = Math.ceil(h / (2 * spacing)) + 4
  for (let row = -rows; row <= rows; row++) {
    for (let col = -cols; col <= cols; col++) {
      points.push({
        x: (col + (row & 1) * 0.5 + (random() - 0.5) * 0.75) * spacing,
        y: (row + (random() - 0.5) * 0.75) * spacing,
        size: 0.64 + 0.42 * random(),
        depth: random(),
        phase: random() * Math.PI * 2,
      })
    }
  }
  return points
}

function makeGlobe(canvas, ctx) {
  const hero = canvas.parentElement
  const motion = createGlobeMotion()
  let w, h, radius, points
  let pointer

  function resize(width, height) {
    w = width
    h = height
    radius = Math.min(w * 0.66, w * 0.42 + 88, h * 0.82)
    const spacing = Math.max(27, 6 + radius * 0.06, Math.sqrt(w * h / 1000))
    points = field(w, h, spacing)
    ctx.lineCap = 'round'
  }

  function draw(time, dt) {
    if (!points) return
    const scroll = clamp(window.scrollY / h)
    const { centerX, centerY, focusX, focusY, gather, lagX, lagY, flowX, flowY, spread, yaw, pitch } =
      motion.advance(dt, w, h, radius, scroll)
    const scale = Math.min(1.18, Math.max(0.78, radius / 510))
    const reach = Math.min(285, radius * 0.44)
    const ox = w * homeX
    const oy = h * homeY
    const angle = time * 0.72 + 2.4 * yaw - 1.18
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const light = time * 1.12 + 2.8 * pitch
    const parallax = scroll * h * 0.16
    ctx.clearRect(0, 0, w, h)

    for (const p of points) {
      // The centre travels freely. Each point moves only a fraction of the
      // way, so the surface can roll through the field instead of sliding.
      const carry = 0.085 + 0.06 * p.depth
      const x = ox + p.x + (centerX - ox) * carry
      const y = oy + p.y + (centerY - oy) * carry + parallax
      if (x < -radius * 0.2 || x > w + radius * 0.2 || y < -radius * 0.2 || y > h + radius * 0.2) continue
      const u = (x - centerX) / radius
      const v = (y - centerY - parallax * 1.5) / radius
      const lag = 0.22 * p.depth + 0.78 * clamp(u * u + v * v)
      const dx = u - lagX * lag / radius
      const dy = v - lagY * lag / radius
      const d2 = dx * dx + dy * dy
      const r = Math.sqrt(d2)
      const edge = smooth(clamp((1.28 - r) / 0.34))

      // Inverse stereographic projection gives a smooth, curved colour field.
      const k = 2 / (1 + d2)
      const nx = k * dx
      const ny = k * dy
      const nz = k - 1
      const band = nx * cos + ny * sin
      const cross = ny * cos - nx * sin
      const hue = 0.43 + 0.41 * band + 0.21 * Math.sin(3.7 * cross + light + 2.1 * nz)

      // A broad travelling crest thickens the dashes in turn. The pressure
      // from a gesture spreads outwards and falls off towards the perimeter.
      const crest = 0.66 + 0.125 * Math.sin(light + 2.2 * nx - 1.3 * ny) + spread * 0.065 - gather * 0.055
      const weight = edge * Math.exp(-9.4 * (r - crest) ** 2)
      const wave = Math.sin(time * 1.65 - r * 6 + 0.9 * ny + p.phase * 0.24)
      const push = (0.105 + spread * 0.29) * Math.exp(-3.4 * d2)
      const drift = radius * edge * (push + wave * 0.048 + spread * 0.046 * p.depth - gather * 0.065)
      const twist = radius * edge * (0.026 * Math.sin(light + nx * 2 + p.phase) + pitch * 0.1)
      let px = x + dx * drift - dy * twist
      let py = y + dy * drift + dx * twist

      // Draw nearby points in towards the resting cursor. The smooth falloff
      // keeps the outer sphere moving and leaves space between the inner dots.
      const ax = px - focusX
      const ay = py - focusY
      const proximity = Math.max(0, 1 - (ax * ax + ay * ay) / (reach * reach))
      const attraction = gather * proximity ** 2
      const pull = attraction * (0.5 + 0.19 * p.depth)
      px -= ax * pull
      py -= ay * pull
      const fade = clamp(Math.min(px, w - px, py, h - py) / (radius * 0.072))
      if (!fade) continue

      const appear = smooth(clamp((time - 0.23 * Math.min(1, r) - 0.12 * p.depth) / 0.72))
      const emphasis = weight + (1 - weight) * attraction * 0.58
      const size = scale * p.size * (0.19 + 0.95 * emphasis) * appear
      const length = size * (3.5 + spread * p.depth ** 4 * 1.6)
      const radial = length * (1 - attraction) / Math.max(0.26, r)
      const local = length * attraction / Math.max(42, Math.hypot(ax, ay))
      ctx.globalAlpha = fade * appear * (0.55 + 0.45 * emphasis)
      ctx.strokeStyle = colors[Math.round(255 * clamp(hue))]
      ctx.lineWidth = 0.23 + 2.63 * size
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(
        px + dx * radial + ax * local + flowX * length * 0.12,
        py + dy * radial + ay * local + flowY * length * 0.12,
      )
      ctx.stroke()
    }
  }

  function syncPointer() {
    if (!pointer) return
    const bounds = canvas.getBoundingClientRect()
    const u = (pointer.x - bounds.left) / bounds.width
    const v = (pointer.y - bounds.top) / bounds.height
    if (u < 0 || u > 1 || v < 0 || v > 1) return reset()
    motion.follow(u, v)
  }
  function point(event) {
    if (!event.isPrimary) return
    pointer = { x: event.clientX, y: event.clientY }
    syncPointer()
  }
  function reset(event = {}) {
    if (event.isPrimary === false || (event.type === 'pointerup' && event.pointerType === 'mouse')) return
    pointer = null
    motion.reset()
  }

  const events = new AbortController()
  const options = { signal: events.signal, passive: true }
  hero.addEventListener('pointermove', point, options)
  hero.addEventListener('pointerdown', point, options)
  hero.addEventListener('pointerleave', reset, options)
  hero.addEventListener('pointercancel', reset, options)
  hero.addEventListener('pointerup', reset, options)
  window.addEventListener('scroll', syncPointer, options)
  window.addEventListener('resize', syncPointer, options)
  window.addEventListener('blur', reset, options)
  return { resize, draw, dispose: () => events.abort() }
}

export default function ParticleField({ paused }) {
  return <MotionCanvas create={makeGlobe} className="particles" paused={paused} />
}
