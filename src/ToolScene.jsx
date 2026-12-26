import { useCallback, useState } from 'react'
import MotionCanvas from './MotionCanvas'
import { spring } from './globeMotion'

const tau = 2 * Math.PI
const { sin, cos, abs } = Math

// Each scene uses a common 400 x 280 coordinate space and additive light.
function pages(ctx, t, focus, pan, pitch) {
  const tilt = 0.7 + 0.19 * sin(t * 0.83) + pan * 0.36
  const a = cos(tilt)
  const b = sin(tilt)
  for (let layer = 0; layer < 3; layer++) {
    const lift = (1 - layer) * (28 + focus * 11) + 5 * sin(t * 1.8 + layer)
    ctx.fillStyle = ['#395fff', '#268dff', '#79d6ff'][layer]
    for (let row = 0; row <= 42; row++) {
      const v = row / 42 - 0.5
      const z = v * 185
      const fold = 12 * sin(6 * v + t * 1.6 + layer * 0.6)
      for (let col = 0; col <= 32; col++) {
        const u = col / 32 - 0.5
        const x = u * 144
        const edge = col === 0 || row === 0 || col === 32 || row === 42
        const light = 0.5 + 0.5 * sin(6 * u + 4 * v - t * 2.3)
        const y = lift + fold * (0.58 + u) + light * 7
        ctx.globalAlpha = edge ? 0.92 : 0.2 + 0.48 * light
        const depth = x * b + z * a
        const perspective = 1 / (1 - depth * 0.00065 * focus)
        const size = (edge ? 2 : 1 + 0.65 * light) * perspective
        ctx.fillRect((x * a - z * b) * perspective, (y + depth * (0.45 - pitch * 0.15)) * perspective, size, size)
      }
    }
  }
}

function waveform(ctx, t, focus, pan, pitch) {
  const ink = ctx.createLinearGradient(-185, 0, 185, 0)
  ink.addColorStop(0, '#4098ff')
  ink.addColorStop(0.32, '#7145ff')
  ink.addColorStop(0.63, '#cb67fe')
  ink.addColorStop(1, '#ff628f')
  ctx.fillStyle = ink
  for (let i = -66; i <= 66; i++) {
    const u = i / 66
    const wave = (1 - u * u) ** 2
    const amplitude = (65 + 7 * focus) * wave
    const phase = u * 7.7 - t * 1.93 - pan * 0.58
    for (let j = 0; j < 35; j++) {
      const v = j / 34
      const offset = 4.6 * v * sin(t * 0.94 + 2 * u)
      const y = amplitude * (sin(phase + offset) + 0.34 * sin(3 * u + 5 * v + t))
      const size = 1.1 + 0.86 * abs(v - 0.5)
      ctx.globalAlpha = (1 - abs(u) ** 4) * (0.31 + 0.5 * v)
      ctx.fillRect(u * 198 + (v - 0.5) * pan * 32, y + (v - 0.5) * (33 + pitch * 24), size, size)
    }
  }
}

function globe(ctx, t, focus, pan, pitch) {
  const tilt = -0.34 + 0.12 * sin(t * 0.74) + pan * 0.25
  ctx.rotate(tilt)
  const angle = t * 0.53 - pan * 0.75
  const longitude = 0.36 + sin(t * 0.9) * 0.17 + pitch * 0.48
  const a = cos(longitude)
  const b = sin(longitude)
  const radius = 86
  for (let i = 1; i < 48; i++) {
    const lat = i / 48 * Math.PI
    const y = cos(lat) * radius
    const r = sin(lat) * radius
    const steps = Math.ceil(r * 1.35)
    ctx.fillStyle = i % 8 === 0 ? '#baffed' : i < 25 ? '#07aca6' : '#38ebb0'
    for (let j = 0; j < steps; j++) {
      const phi = j / steps * tau + angle
      const x = cos(phi) * r
      const z = sin(phi) * r
      const depth = (z * a - y * b) / radius
      const sweep = (cos(3 * phi + lat * 6 - t * 2.1) + 1) * 0.5
      ctx.globalAlpha = depth < 0 ? 0.1 : 0.44 + 0.52 * sweep
      const size = depth < 0 ? 1 : 1.15 + 0.95 * sweep
      ctx.fillRect(x, y * a + z * b, size, size)
    }
  }
  // The far arc vanishes behind the sphere as the satellite orbits it.
  for (let i = 0; i < 210; i++) {
    const phi = i / 210 * tau - t * 1.23
    const x = (126 + focus * 12) * cos(phi)
    const y = sin(phi) * (31 + pitch * 23)
    if (y < 0 && x * x + y * y < radius ** 2) continue
    ctx.globalAlpha = 0.2 + 0.8 * (1 - i / 210) ** 6
    ctx.fillStyle = '#8cffe0'
    if (!i) {
      ctx.shadowBlur = 14
      ctx.shadowColor = '#24ffbe'
      ctx.beginPath()
      ctx.arc(x, y, 3.5, 0, tau)
      ctx.fill()
      ctx.shadowBlur = 0
    } else ctx.fillRect(x, y, 1.7, 1.7)
  }
}

function tree(ctx, t, focus, pan, pitch) {
  const nodes = []
  const colors = ['#ffbb38', '#ff7926', '#ff5249']
  // A pulse reaches each level just as the next pair of branches lights up.
  for (let level = 0; level < 3; level++) {
    const count = 2 ** level
    const phase = t * 3.1 - level * 1.9
    const pulse = (0.5 + 0.5 * cos(phase)) ** 5
    const r = (25 - 5 * level) * (1 + 0.1 * pulse)
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count - 0.5) * (300 + 14 * focus) + 6 * sin(t + i) + (1 - level) * pan * 21
      const y = (level - 1) * (76 - pitch * 8) + 5 * sin(t * 1.3 + i + level)
      if (level > 0) {
        const parent = nodes[Math.floor((nodes.length - 1) / 2)]
        ctx.fillStyle = colors[level - 1]
        for (let j = 0; j < 34; j++) {
          const u = j / 33
          const beam = (0.5 + 0.5 * cos(phase + (1 - u) * 1.9)) ** 66
          const px = parent.x + (x - parent.x) * u * u * (3 - 2 * u)
          const py = parent.y + (y - parent.y) * u
          if ((px - x) ** 2 + (py - y) ** 2 < r ** 2 ||
              (px - parent.x) ** 2 + (py - parent.y) ** 2 < parent.r ** 2) continue
          for (let k = -2; k <= 2; k++) {
            ctx.globalAlpha = (0.55 + beam * 0.45) / (1 + abs(k))
            const offset = k * sin(Math.PI * u) * (3.8 + 1.1 * sin(u * 9 - t * 3))
            ctx.fillRect(px + offset, py, 1.6 + beam, 1.6 + beam)
          }
        }
      }
      nodes.push({ x, y, r })
      const ink = colors[level]
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2)
      glow.addColorStop(0, ink + 'a0')
      glow.addColorStop(0.5, ink + '42')
      glow.addColorStop(1, ink + '00')
      ctx.globalAlpha = 0.55 + pulse * 0.45
      ctx.fillStyle = glow
      ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4)
      ctx.fillStyle = ink
      const points = 18 * r
      for (let j = 0; j < points; j++) {
        const v = 1 - 2 * j / points
        const ring = Math.sqrt(1 - v * v)
        const phi = j * 2.399963 + t + i - pan * 0.65
        const depth = ring * sin(phi)
        ctx.globalAlpha = depth > 0 ? 0.6 + 0.4 * depth : 0.18
        ctx.fillRect(x + r * ring * cos(phi), y + r * v, 1.6, 1.6)
      }
    }
  }
}

const art = {
  word: [pages, '#1751eb'],
  audio: [waveform, '#913df5'],
  web: [globe, '#00af80'],
  algorithms: [tree, '#ff581b'],
}

function makeScene(canvas, ctx, setMoving) {
  const card = canvas.closest('.card')
  const [render, accent] = art[canvas.dataset.tool]
  let w, h, scale, halo
  let t = 3.8 // Start with separated pages, one clear waveform crest and a visible orbit.
  const pan = spring(0), pitch = spring(0), approach = spring(0)
  let tx = 0, ty = 0, target = 0
  function point(event) {
    if (event.pointerType === 'touch') return
    const b = canvas.getBoundingClientRect()
    tx = (event.clientX - b.left) / b.width - 0.5
    ty = Math.min(0.5, (event.clientY - b.top) / b.height - 0.5)
    if (!target) setMoving(true)
    target = 1
  }
  function leave() { tx = ty = target = 0 }
  const events = new AbortController()
  const options = { signal: events.signal, passive: true }
  card.addEventListener('pointerenter', point, options)
  card.addEventListener('pointermove', point, options)
  card.addEventListener('pointerleave', leave, options)
  card.addEventListener('pointercancel', leave, options)
  window.addEventListener('blur', leave, options)
  return {
    resize(width, height) {
      w = width
      h = height
      scale = Math.min(w / 385, h / 275)
      halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 158)
      halo.addColorStop(0, accent + '66')
      halo.addColorStop(0.5, accent + '2b')
      halo.addColorStop(1, accent + '00')
    },
    draw(_time, dt) {
      if (!w) return
      const x = pan.advance(tx, dt, 14, 0.9)
      const y = pitch.advance(ty, dt, 14, 0.9)
      const focus = approach.advance(target, dt, 11.5, 0.88)
      // Let the illustration coast to a stop with the camera. Once settled
      // MotionCanvas needs no animation frames until the next hover.
      t += dt * 1.25 * Math.max(0, focus)
      if (dt && !target && abs(focus) < 0.001 && abs(approach.velocity) < 0.02) setMoving(false)
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.translate(w * 0.5, h * 0.5)
      ctx.scale(scale, scale)
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = '#8eabff'
      for (let i = 1; i < 160; i++) {
        const u = 286 * sin(i * 61.9 + t * 0.016)
        const v = 195 * cos(i * 52.4 + t * 0.019)
        ctx.globalAlpha = 0.23 + 0.18 * sin(i + t * 1.7)
        ctx.fillRect(u - x * 14, v - y * 10, 1.2, 1.2)
      }
      ctx.translate(x * 20, y * 14)
      const zoom = 1 + focus * 0.095
      ctx.scale(zoom, zoom)
      ctx.fillStyle = halo
      ctx.globalAlpha = 0.68 + 0.32 * focus
      ctx.fillRect(-158, -158, 316, 316)
      render(ctx, t, focus, x, y)
      ctx.restore()
    },
    dispose: () => events.abort(),
  }
}

export default function ToolScene({ id, paused }) {
  const [moving, setMoving] = useState(false)
  const create = useCallback((canvas, ctx) => makeScene(canvas, ctx, setMoving), [])
  return <MotionCanvas className="tool-scene" create={create} paused={paused || !moving} tool={id} />
}
