import MotionCanvas from './MotionCanvas'

const tau = 2 * Math.PI
const { sin, cos, abs } = Math

// Each scene uses a common 400 x 280 coordinate space and additive light.
function pages(ctx, t, focus) {
  const tilt = 0.7 + 0.19 * sin(t * 0.83)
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
        const size = edge ? 2 : 1 + 0.65 * light
        ctx.fillRect(x * a - z * b, y + (x * b + z * a) * 0.45, size, size)
      }
    }
  }
}

function waveform(ctx, t, focus) {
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
    const phase = u * 7.7 - t * 1.93
    for (let j = 0; j < 35; j++) {
      const v = j / 34
      const offset = 4.6 * v * sin(t * 0.94 + 2 * u)
      const y = amplitude * (sin(phase + offset) + 0.34 * sin(3 * u + 5 * v + t))
      const size = 1.1 + 0.86 * abs(v - 0.5)
      ctx.globalAlpha = (1 - abs(u) ** 4) * (0.31 + 0.5 * v)
      ctx.fillRect(u * 198, y + (v - 0.5) * 33, size, size)
    }
  }
}

function globe(ctx, t, focus) {
  const tilt = -0.34 + 0.12 * sin(t * 0.74)
  ctx.rotate(tilt)
  const angle = t * 0.53
  const longitude = 0.36 + sin(t * 0.9) * 0.17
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
    const y = sin(phi) * 31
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

const art = {
  word: [pages, '#1751eb'],
  audio: [waveform, '#913df5'],
  web: [globe, '#00af80'],
}

function makeScene(canvas, ctx) {
  const card = canvas.closest('.card')
  const [render, accent] = art[canvas.dataset.tool]
  let w, h, scale, halo, clock = 0
  let x = 0, y = 0, tx = 0, ty = 0, focus = 0, target = 0
  function point(event) {
    const b = card.getBoundingClientRect()
    tx = (event.clientX - b.left) / b.width - 0.5
    ty = (event.clientY - b.top) / b.height - 0.5
    target = 1
  }
  function leave() { tx = ty = target = 0 }
  card.addEventListener('pointermove', point)
  card.addEventListener('pointerleave', leave)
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
    draw(time, dt) {
      if (!w) return
      const ease = 1 - Math.exp(-dt * 6)
      x += (tx - x) * ease
      y += (ty - y) * ease
      focus += (target - focus) * ease
      clock += dt * (1 + focus * 0.77)
      const t = clock + 0.5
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
      ctx.translate(x * 32, y * 20)
      const zoom = 1 + focus * 0.105 - 0.33 * Math.max(0, 1 - time) ** 3
      ctx.scale(zoom, zoom)
      ctx.fillStyle = halo
      ctx.globalAlpha = 0.68 + 0.32 * focus
      ctx.fillRect(-158, -158, 316, 316)
      render(ctx, t, focus)
      ctx.restore()
    },
    dispose() {
      card.removeEventListener('pointermove', point)
      card.removeEventListener('pointerleave', leave)
    },
  }
}

export default function ToolScene({ id, paused }) {
  return <MotionCanvas className="tool-scene" create={makeScene} paused={paused} tool={id} />
}
