import assert from 'node:assert/strict'
import test from 'node:test'
import { createGlobeMotion } from '../src/globeMotion.js'

const frame = (globe, dt = 1 / 60) => globe.advance(dt, 1440, 800, 448, 0)

test('particles gather at the resting pointer and release when it moves or leaves', () => {
  const globe = createGlobeMotion()
  const run = count => Array.from({ length: count }, () => frame(globe)).at(-1)
  assert.equal(run(90).gather, 0)
  globe.follow(0.95, 0.3)
  assert.equal(run(9).gather, 0)
  const starting = run(12)
  assert.ok(starting.gather > 0.1 && starting.gather < 0.8)
  const held = run(48)
  assert.ok(held.gather > 0.98)
  assert.ok(Math.abs(held.focusX - 1368) < 1 && Math.abs(held.focusY - 240) < 1)
  assert.ok(held.centerX < held.focusX - 70)
  globe.follow(0.951, 0.3)
  assert.ok(run(8).gather > 0.98)
  globe.follow(0.35, 0.75)
  assert.ok(frame(globe).gather > 0.8)
  assert.ok(run(9).gather < 0.15)
  assert.ok(run(60).gather > 0.98)
  globe.reset()
  assert.ok(Math.abs(run(24).gather) < 0.01)
})

test('slow continuous motion does not trigger gathering', () => {
  for (const speed of [12, 60]) {
    const globe = createGlobeMotion()
    for (let i = 0; i < 100; i++) {
      globe.follow((400 + i * speed / 60) / 1440, 0.28)
      assert.equal(frame(globe).gather, 0)
    }
  }
})

test('a pressed drag leads hover, then opens into a small, damped release', () => {
  for (const hz of [30, 60, 120, 144]) {
    const hover = createGlobeMotion(), drag = createGlobeMotion()
    let moving, following
    for (let i = 1; i <= hz / 2; i++) {
      const u = 0.5 + 0.6 * i / hz
      hover.follow(u, 0.48)
      drag.follow(u, 0.48, true)
      moving = frame(drag, 1 / hz)
      following = frame(hover, 1 / hz)
    }
    assert.ok(moving.centerX > following.centerX + 10)
    assert.ok(moving.pressure > 0.95 && moving.handX > 0.5)
    assert.ok(moving.tintX < moving.lagX / 448 && moving.tintX > -0.32)
    assert.equal(moving.release, 0)
    drag.follow(0.8, 0.48)
    const path = Array.from({ length: 2 * hz }, () => frame(drag, 1 / hz))
    const peak = Math.max(...path.map(p => p.release))
    assert.ok(peak > 0.15 && peak < 0.32)
    assert.ok(path[0].pressure > 0.9 && Math.abs(path.at(-1).pressure) < 0.001)
    assert.ok(path.at(-1).release < 0.001 && Math.abs(path.at(-1).tintX) < 0.001)
    assert.ok(path.at(-1).gather > 0.98)
  }
})

test('a sharp flick releases the old cluster in place before gathering again', () => {
  for (const hz of [30, 60, 120, 144]) {
    const globe = createGlobeMotion()
    const run = () => Array.from({ length: hz }, () => frame(globe, 1 / hz))
    globe.follow(0.18, 0.3)
    const held = run().at(-1)
    globe.follow(0.87, 0.7, true)
    const path = run()
    assert.ok(path[0].handX > 0.5 && path[0].gather > 0.7)
    const release = path[Math.floor(hz / 10) - 1]
    assert.ok(release.gather > 0.25)
    assert.ok(Math.hypot(release.focusX - held.focusX, release.focusY - held.focusY) < 5)
    assert.ok(path[Math.floor(hz / 6)].gather < 0.12)
    assert.ok(Math.abs(path.at(-1).focusX - 0.87 * 1440) < 1)
    assert.ok(path.at(-1).gather > 0.98)
  }
})

test('a flick has a small overshoot, then the rim and spread settle', () => {
  const globe = createGlobeMotion()
  globe.follow(0.8, 0.48)
  const path = Array.from({ length: 120 }, () => frame(globe))
  const settled = path.at(-1)
  const peak = Math.max(...path.map(p => p.centerX))
  assert.ok(path[0].centerX > 720 && path[0].centerX < 735)
  assert.ok(path[9].lagX < -10 && path[9].spread > 0.2)
  assert.ok(settled.centerX > 1090 && settled.centerX < 1152)
  assert.ok(peak > settled.centerX + 4 && peak < settled.centerX + 25)
  assert.ok(Math.abs(settled.lagX) < 0.1 && Math.abs(settled.spread) < 0.001)
})

test('reversing keeps momentum, pausing freezes the pose and leaving returns home', () => {
  const globe = createGlobeMotion()
  globe.follow(0.7, 0.28)
  const moving = Array.from({ length: 6 }, () => frame(globe)).at(-1)
  globe.follow(0.3, 0.68)
  assert.deepEqual(frame(globe, 0), moving)
  const turning = frame(globe)
  assert.ok(turning.centerX > moving.centerX && turning.centerY < moving.centerY)
  const reversed = Array.from({ length: 10 }, () => frame(globe)).at(-1)
  assert.ok(reversed.flowX < 0 && reversed.flowY > 0)
  globe.reset()
  const home = Array.from({ length: 120 }, () => frame(globe)).at(-1)
  assert.ok(Math.hypot(home.centerX - 720, home.centerY - 384) < 0.1)
  assert.ok(Math.hypot(home.lagX, home.lagY) < 0.1)
})

test('the same pointer path follows the same curve across refresh rates', () => {
  function trace(hz) {
    const globe = createGlobeMotion()
    const samples = []
    globe.follow(1, 0)
    for (let i = 1; i <= 2 * hz; i++) {
      if (i === hz / 2 + 1) globe.follow(0, 1)
      if (i === hz + 1) globe.reset()
      const pose = frame(globe, 1 / hz)
      assert.ok(Math.hypot(pose.lagX, pose.lagY) < 100)
      if (i % (hz / 6) === 0) samples.push(pose)
    }
    return samples
  }
  const reference = trace(60)
  for (const hz of [30, 120, 144]) {
    trace(hz).forEach((sample, i) => {
      const expected = reference[i]
      for (const key of ['centerX', 'centerY', 'lagX', 'lagY']) {
        assert.ok(Math.abs(sample[key] - expected[key]) < 0.01, key)
      }
      assert.ok(Math.abs(sample.spread - expected.spread) < 0.02)
      assert.ok(Math.abs(sample.yaw - expected.yaw) < 0.002)
    })
  }
})
