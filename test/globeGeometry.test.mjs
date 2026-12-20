import assert from 'node:assert/strict'
import test from 'node:test'
import { sphereView, surfaceAt } from '../src/globeGeometry.js'

test('a fixed field samples curvature continuously across the moving centre and rim', () => {
  const project = sphereView(0.84, -0.63, 0.32)
  let last
  for (let i = -300; i <= 300; i++) {
    const p = surfaceAt(i / 100, 0.2, {})
    assert.ok(Math.abs(Math.hypot(p.x, p.y, p.z) - 1) < 1e-10)
    assert.ok(Math.abs(p.x * p.tx + p.y * p.ty + p.z * p.tz) < 1e-10)
    const view = project(p, 1, {})
    assert.ok(Math.hypot(view.x, view.y) <= 1 + 1e-10)
    assert.ok(Math.abs(view.facing) <= 1)
    if (last) assert.ok(Math.hypot(view.x - last.x, view.y - last.y) < 0.03)
    last = view
  }
  assert.equal(surfaceAt(0, 0, {}).z, 1)
  assert.equal(surfaceAt(1, 0, {}).z, 0)
  assert.ok(surfaceAt(2, 0, {}).z < 0)
})

test('the same dash foreshortens at the silhouette and moves more slowly on the far side', () => {
  const p = { x: 0, y: 0, z: 1, tx: 1, tz: 0 }
  const at = angle => sphereView(angle, 0, 0)(p, 1, {})
  const front = at(0), back = at(Math.PI)
  assert.ok(front.z > 0 && back.z < 0)
  assert.ok(front.tx > 1 && back.tx < 0 && Math.abs(back.tx) < 1)
  let edge = front
  for (let i = 1; i <= 180; i++) {
    const view = at(i * Math.PI / 180)
    if (view.x > edge.x) edge = view
  }
  assert.ok(edge.x > 0.999 && Math.abs(edge.tx) < 0.02)
})

test('projected tangents match the motion of a particle at arbitrary tilt', () => {
  const sample = angle => sphereView(angle, -0.71, 0.31)({ x: 0, y: 0, z: 1, tx: 1, tz: 0 }, 1, {})
  const delta = 1e-5
  for (const angle of [-2, -0.8, 0, 0.3, 1.2, 3]) {
    const start = sample(angle - delta), end = sample(angle + delta)
    const { tx, ty } = sample(angle)
    assert.ok(Math.abs((end.x - start.x) / (2 * delta) - tx) < 1e-7)
    assert.ok(Math.abs((end.y - start.y) / (2 * delta) - ty) < 1e-7)
  }
})
