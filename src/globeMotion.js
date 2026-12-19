export const homeX = 0.5
export const homeY = 0.48

// Exact underdamped spring step for a target held over dt seconds.
// Retain velocity across turns. A damping ratio just below 1 gives a soft stop.
function spring(initial) {
  return {
    value: initial,
    velocity: 0,
    advance(target, dt, frequency, damping) {
      if (dt <= 0) return this.value
      const decay = frequency * damping
      const rate = frequency * Math.sqrt(1 - damping * damping)
      const envelope = Math.exp(-decay * dt)
      const c = envelope * Math.cos(rate * dt)
      const s = envelope * Math.sin(rate * dt) / rate
      const offset = this.value - target
      this.value = target + (c + decay * s) * offset + s * this.velocity
      this.velocity = (c - decay * s) * this.velocity - frequency * frequency * s * offset
      return this.value
    },
  }
}

export function createGlobeMotion() {
  const x = spring(homeX), y = spring(homeY)
  const rimX = spring(homeX), rimY = spring(homeY)
  const yaw = spring(0), pitch = spring(0), spread = spring(0)
  const focusX = spring(homeX), focusY = spring(homeY), gather = spring(0)
  let targetX = homeX, targetY = homeY, tracking = false
  let pointerX = homeX, pointerY = homeY
  let restX = homeX, restY = homeY, stillTime = 0

  function follow(u, v) {
    pointerX = u
    pointerY = v
    // Reduce travel only near the edges, keeping the globe in view.
    targetX = u - 0.85 * (u - homeX) ** 3
    targetY = v - 1.15 * (v - homeY) ** 3
    tracking = true
  }

  function reset() {
    targetX = homeX
    targetY = homeY
    tracking = false
    stillTime = 0
  }

  function advance(dt, width, height, radius, scroll) {
    // Measure from one resting point, so small hand tremors are ignored
    // while even a slow continuous drag eventually leaves the dead zone.
    if (tracking && dt > 0) {
      if (Math.hypot((pointerX - restX) * width, (pointerY - restY) * height) > 4) {
        restX = pointerX
        restY = pointerY
        stillTime = 0
      }
      stillTime += dt
    }
    const resting = tracking && stillTime >= 0.18
    const frequency = tracking ? 9.3 : 6.6
    const damping = tracking ? 0.72 : 0.87
    const prevX = x.value, prevY = y.value
    const cx = x.advance(targetX, dt, frequency, damping)
    const cy = y.advance(targetY, dt, frequency, damping)

    // A second spring carries the rim through a turn. Bound the stretch
    // smoothly so even a full-width pointer jump keeps a single silhouette.
    const rimFrequency = tracking ? 6.4 : 5.6
    const rimDamping = tracking ? 0.72 : 0.84
    const dx = (rimX.advance(targetX, dt, rimFrequency, rimDamping) - cx) * width
    const dy = (rimY.advance(targetY, dt, rimFrequency, rimDamping) - cy) * height
    const limit = 1 / Math.sqrt(1 + (dx * dx + dy * dy) / (radius * 0.22) ** 2)

    // Blend velocities so the strokes turn gradually when the pointer reverses.
    // Drive the slower rotation and spread from travel over the whole frame.
    const vx = (x.velocity * 0.4 + rimX.velocity * 0.6) * width
    const vy = (y.velocity * 0.4 + rimY.velocity * 0.6) * height
    const scale = Math.hypot(vx, vy, radius * 2.1)
    const travel = Math.hypot((cx - prevX) * width, (cy - prevY) * height)
    const speed = dt > 0 ? travel / Math.hypot(travel, radius * 2.1 * dt) : 0
    return {
      centerX: cx * width, centerY: cy * height,
      // The local attraction follows the actual cursor, even at screen edges.
      focusX: focusX.advance(pointerX, dt, 14, 0.94) * width,
      focusY: focusY.advance(pointerY, dt, 14, 0.94) * height,
      gather: gather.advance(resting ? 1 : 0, dt, resting ? 8.4 : 23, 0.93),
      lagX: dx * limit, lagY: dy * limit,
      flowX: vx / scale, flowY: vy / scale,
      spread: spread.advance(speed, dt, 14, 0.86),
      yaw: yaw.advance(((cx + prevX) / 2 - homeX) * 0.78, dt, 6.8, 0.78),
      pitch: pitch.advance(((cy + prevY) / 2 - homeY) * 0.56 - scroll * 0.36, dt, 6.8, 0.78),
    }
  }

  return { follow, reset, advance }
}
