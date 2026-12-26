import MotionCanvas from './MotionCanvas'
import { createGlobeMotion, homeX, homeY } from './globeMotion'
import { sphereView, surfaceAt } from './globeGeometry'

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

// The particles belong to the whole canvas. Only the curvature, light and
// local pressure travel with the pointer, never a fixed set of particles.
function createField(w, h, spacing) {
  const points = []
  let seed = 731
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const cols = Math.ceil(w / (2 * spacing)) + 3
  const rows = Math.ceil(h / (2 * spacing)) + 4
  for (let row = -rows; row <= rows; row++) {
    for (let col = -cols; col <= cols; col++) {
      points.push({
        x: w * homeX + (col + (row & 1) * 0.5 + (random() - 0.5) * 0.74) * spacing,
        y: h * homeY + (row + (random() - 0.5) * 0.74) * spacing,
        size: 0.68 + 0.42 * random(),
        depth: random(),
        phase: random() * Math.PI * 2,
        driftX: 0, driftY: 0, pullX: 0, pullY: 0, glow: 0,
      })
    }
  }
  return points.sort((a, b) => a.depth - b.depth)
}

function makeGlobe(canvas, ctx) {
  const hero = canvas.parentElement
  const motion = createGlobeMotion()
  const normal = {}, view = {}
  let w, h, radius, points
  let ambient = 1.45
  let pointer, pointerDirty = false

  function resize(width, height) {
    w = width
    h = height
    radius = Math.min(w * 0.7, w * 0.44 + 90, h * 0.78)
    const spacing = Math.max(26, 5 + radius * 0.056, Math.sqrt(w * h / 970))
    points = createField(w, h, spacing)
    ctx.lineCap = 'round'
  }

  function draw(time, dt) {
    if (!points) return
    if (pointerDirty) syncPointer()
    const scroll = clamp(window.scrollY / h)
    const {
      centerX, centerY, focusX, focusY, gather, lagX, lagY, flowX, flowY,
      handX, handY, pressure, release, tintX, tintY, spread, yaw, pitch,
    } = motion.advance(dt, w, h, radius, scroll)
    const scale = Math.min(1.18, Math.max(0.8, radius / 510))
    const reach = Math.min(316, radius * 0.53)
    const parallax = scroll * h * 0.16
    // Slow the background drift without delaying input, gathering or the
    // initial reveal. Integrating the rate keeps the phase continuous.
    const activity = smooth(clamp(1.8 * (spread + release)))
    ambient += dt * (0.32 + 0.68 * activity)
    const amplitude = 0.45 + 0.55 * activity
    const spin = Math.sin(ambient * 0.39) * 0.22 * amplitude + 0.78 * yaw + 0.1 * handX
    const tilt = Math.cos(ambient * 0.31) * 0.2 * amplitude - 0.9 * pitch - 0.1 * handY
    const project = sphereView(spin, tilt, 0.1 * Math.sin(ambient * 0.29) * amplitude + 0.16 * yaw)
    const light = ambient * 0.87 + 2.3 * pitch
    const curvature = 0.16 - 0.1 * gather
    const turn = 0.52 * ambient + 1.8 * yaw + 1.32
    const cos = Math.cos(turn), sin = Math.sin(turn)
    ctx.clearRect(0, 0, w, h)

    for (const p of points) {
      const phase = p.phase + ambient * 0.44
      const depth = p.depth
      const drift = (4 + 7 * depth) * amplitude
      const x = p.x + drift * Math.sin(phase)
      const y = p.y + drift * Math.cos(phase) + parallax * (0.6 + 0.8 * depth)
      if (x < -0.18 * radius || x > w + 0.18 * radius || y < -0.18 * radius || y > h + 0.18 * radius) continue
      const lag = 0.92 - 0.87 * depth
      const u = (x - centerX - lagX * lag) / radius
      const v = (y - centerY - lagY * lag - parallax * 1.5) / radius
      const r2 = u * u + v * v
      const r = Math.sqrt(r2)
      surfaceAt(u, v, normal)
      project(normal, 0.73 + 0.36 * depth, view)
      const front = 0.5 + 0.5 * view.facing

      // Each layer lights up at a different distance, retaining a little
      // of its brightness after the cursor passes instead of moving as a ring.
      const crest = 0.54 + 0.25 * depth + 0.135 * Math.sin(light + 2.1 * view.x - 1.4 * view.y)
      const target = Math.exp(-7.5 * (r - crest + 0.06 * gather) ** 2)
      const rate = target > p.glow ? 18 + depth * 10 : 4.5 + depth * 4
      p.glow += (target - p.glow) * (dt ? 1 - Math.exp(-dt * rate) : 1)

      // Displace particles locally. The outward pulse survives a change in
      // direction and travels farther than the tangential motion of the hand.
      const wave = amplitude * Math.sin(ambient * 1.8 - 6.5 * r + 0.8 * view.y + p.phase * 0.35)
      const falloff = Math.exp(-1.4 * r2)
      const push = (0.055 + 0.22 * spread + 0.17 * release) * falloff
        + 0.043 * wave * p.glow + spread * (depth - 0.5) * 0.105 * p.glow
      const tiltAmount = (0.03 + 0.106 * depth) * falloff
      const hand = (0.065 + 0.04 * pressure) * (depth - 0.16) * falloff
      const response = dt ? 1 - Math.exp(-dt * (6 + 9 * depth)) : 1
      p.driftX += (u * push + (view.x - u) * tiltAmount + handX * hand - p.driftX) * response
      p.driftY += (v * push + (view.y - v) * tiltAmount + handY * hand - p.driftY) * response
      let px = x + radius * p.driftX
      let py = y + radius * p.driftY
      const ax = px - focusX, ay = py - focusY
      const proximity = Math.max(0, 1 - (ax * ax + ay * ay) / (reach * reach))
      const attraction = gather * proximity ** 2
      // The near layer settles first. Easing each offset separately lets
      // the old cluster disperse in place during a quick turn.
      const pull = attraction * (0.56 + 0.2 * depth + 0.035 * (pressure + wave))
      const pullRate = response * (2 - response)
      p.pullX += (ax * pull - p.pullX) * pullRate
      p.pullY += (ay * pull - p.pullY) * pullRate
      px -= p.pullX
      py -= p.pullY
      const fade = clamp(Math.min(px, w - px, py, h - py) / (radius * 0.075))
      if (!fade) continue

      const band = (view.x - tintX) * cos + (view.y - tintY) * sin
      const hue = 0.43 + 0.47 * band + 0.21 * Math.sin(3.3 * (view.y * cos - view.x * sin) + light + 2 * view.z)
      const appear = smooth(clamp((time - 0.18 * Math.min(1, r) - 0.12 * depth) / 0.72))
      const emphasis = p.glow + (1 - p.glow) * attraction * 0.68
      const size = scale * p.size * (0.18 + emphasis * (0.69 + 0.28 * front + 0.31 * depth)) * appear
      const length = size * (2.92 + 0.86 * depth + 0.56 * spread * depth)
      const radial = (1 - attraction) / Math.max(0.28, r)
      const local = attraction / Math.max(42, Math.hypot(ax, ay))
      // As motion settles, point back to the local surface even while the
      // projected lighting continues to drift across it.
      const bend = (curvature * normal.z + 0.15 * spread * view.z + 0.23 * (u * flowY - v * flowX)) * (1 - attraction)
      const dx = length * (u * radial + view.tx * bend + ax * local)
      const dy = length * (v * radial + view.ty * bend + ay * local)
      ctx.globalAlpha = fade * appear * (0.42 + 0.56 * emphasis) * (0.8 + 0.2 * depth)
      ctx.strokeStyle = colors[Math.round(255 * clamp(hue))]
      ctx.lineWidth = 0.26 + size * 2.53
      ctx.beginPath()
      ctx.moveTo(px - dx * 0.5, py - dy * 0.5)
      ctx.lineTo(px + dx * 0.5, py + dy * 0.5)
      ctx.stroke()
    }
  }

  function syncPointer() {
    pointerDirty = false
    if (!pointer) return
    const bounds = canvas.getBoundingClientRect()
    const u = (pointer.x - bounds.left) / bounds.width
    const v = (pointer.y - bounds.top) / bounds.height
    if (u < 0 || u > 1 || v < 0 || v > 1) return reset()
    motion.follow(u, v, pointer.pressed)
  }
  function invalidatePointer() {
    pointerDirty = true
  }
  function point(event) {
    if (!event.isPrimary) return
    pointer = { x: event.clientX, y: event.clientY, pressed: (event.buttons & 1) !== 0 }
    invalidatePointer()
  }
  function reset(event = {}) {
    if (event.isPrimary === false) return
    if (event.type === 'pointerup' && event.pointerType === 'mouse') return point(event)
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
  window.addEventListener('scroll', invalidatePointer, options)
  window.addEventListener('resize', invalidatePointer, options)
  window.addEventListener('blur', reset, options)
  return { resize, draw, dispose: () => events.abort() }
}

export default function ParticleField({ paused }) {
  return <MotionCanvas create={makeGlobe} className="particles" paused={paused} />
}
