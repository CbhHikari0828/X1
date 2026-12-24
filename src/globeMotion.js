export const homeX = 0.5
export const homeY = 0.48

// Exact underdamped spring step for a target held over dt seconds.
// Retain velocity across turns. A damping ratio just below 1 gives a soft stop.
export function spring(initial) {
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
  const tintX = spring(homeX), tintY = spring(homeY)
  const yaw = spring(0), pitch = spring(0), spread = spring(0)
  const grip = spring(0), swell = spring(0)
  const focusX = spring(homeX), focusY = spring(homeY), gather = spring(0)
  let targetX = homeX, targetY = homeY, tracking = false
  let pointerX = homeX, pointerY = homeY, pressed = false
  let restX = homeX, restY = homeY, stillTime = 0
  let anchorX = homeX, anchorY = homeY

  function follow(u, v, down = false) {
    pointerX = u
    pointerY = v
    pressed = down
    // Reduce travel only near the edges, keeping the globe in view.
    targetX = u - 0.85 * (u - homeX) ** 3
    targetY = v - 1.15 * (v - homeY) ** 3
    tracking = true
  }

  function reset() {
    targetX = homeX
    targetY = homeY
    tracking = false
    pressed = false
    stillTime = 0
  }

  function advance(dt, width, height, radius, scroll) {
    if (tracking && dt > 0) {
      // Tolerate hand tremor while resting, then restore the tight threshold
      // as soon as a drag starts, even if the cluster is still dispersing.
      const tolerance = stillTime > 0.38 ? 4 : 1.25
      if (Math.hypot((pointerX - restX) * width, (pointerY - restY) * height) > tolerance) {
        restX = pointerX
        restY = pointerY
        stillTime = 0
      }
      stillTime += dt
    }
    const hold = tracking ? Math.max(0, Math.min(1, (stillTime - 0.15) / 0.16)) : 0
    const pressure = grip.advance(pressed ? 1 : 0, dt, pressed ? 17 : 12, 0.95)
    const frequency = tracking ? 10.6 + pressure * 1.9 : 6.6
    const damping = tracking ? 0.765 : 0.87
    const prevX = x.value, prevY = y.value
    const cx = x.advance(targetX, dt, frequency, damping)
    const cy = y.advance(targetY, dt, frequency, damping)

    // A second spring carries the rim through a turn. Bound the stretch
    // smoothly so even a full-width pointer jump keeps a single silhouette.
    const rimFrequency = tracking ? 6.7 + pressure * 0.9 : 5.6
    const rimDamping = tracking ? 0.81 : 0.84
    const dx = (rimX.advance(targetX, dt, rimFrequency, rimDamping) - cx) * width
    const dy = (rimY.advance(targetY, dt, rimFrequency, rimDamping) - cy) * height
    const limit = 1 / Math.sqrt(1 + (dx * dx + dy * dy) / (radius * 0.175) ** 2)
    // Let the band of colour roll through a change of direction after the rim.
    const colorX = (tintX.advance(targetX, dt, 5.05, 0.86) - cx) * width
    const colorY = (tintY.advance(targetY, dt, 5.05, 0.86) - cy) * height
    const colorScale = Math.hypot(radius, colorX / 0.32, colorY / 0.32)

    // Blend velocities so the strokes turn gradually when the pointer reverses.
    // Drive the slower rotation and spread from travel over the whole frame.
    const vx = (x.velocity * 0.4 + rimX.velocity * 0.6) * width
    const vy = (y.velocity * 0.4 + rimY.velocity * 0.6) * height
    const scale = Math.hypot(vx, vy, radius * 2.1)
    const travel = Math.hypot((cx - prevX) * width, (cy - prevY) * height)
    const speed = dt > 0 ? travel / Math.hypot(travel, radius * 2.1 * dt) : 0
    // The nearer layer follows the hand more closely than the outer shell.
    // Use spring velocity, not pointer event deltas, to make short turns smooth.
    const fx = focusX.advance(pointerX, dt, 18 + pressure * 3, 0.95)
    const fy = focusY.advance(pointerY, dt, 18 + pressure * 3, 0.95)
    const handX = focusX.velocity * width
    const handY = focusY.velocity * height
    const handScale = Math.hypot(handX, handY, radius * 1.38)
    // Release a resting cluster where it formed before following the next flick.
    const pull = gather.advance(hold * hold * (3 - 2 * hold), dt, hold ? 11.5 : 23, 0.96)
    const free = hold ? 1 : Math.max(0, 1 - 3 * pull)
    const followRate = 1 - Math.exp(-dt * 34 * free * free)
    anchorX += (fx - anchorX) * followRate
    anchorY += (fy - anchorY) * followRate
    // The slower envelope outlasts the fast one only during deceleration.
    const expansion = spread.advance(speed, dt, 14, 0.86)
    const release = Math.max(0, swell.advance(speed, dt, 6.4, 0.92) - expansion)
    return {
      centerX: cx * width, centerY: cy * height,
      focusX: anchorX * width, focusY: anchorY * height,
      handX: handX / handScale, handY: handY / handScale,
      pressure, release,
      gather: pull,
      lagX: dx * limit, lagY: dy * limit,
      tintX: colorX / colorScale, tintY: colorY / colorScale,
      flowX: vx / scale, flowY: vy / scale,
      spread: expansion,
      yaw: yaw.advance(((cx + prevX) / 2 - homeX) * 0.78, dt, 6.8, 0.78),
      pitch: pitch.advance(((cy + prevY) / 2 - homeY) * 0.56 - scroll * 0.36, dt, 6.8, 0.78),
    }
  }

  return { follow, reset, advance }
}
