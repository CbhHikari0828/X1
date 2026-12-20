// A unit sphere viewed from +Z. At the silhouette z = 1 / distance.
const distance = 3.55
const focal = Math.sqrt(distance * distance - 1)
// Inverse stereographic projection has no hard rim. A particle can pass
// through the foreground and recede smoothly as the pointer goes by.
export function surfaceAt(u, v, out) {
  const k = 2 / (1 + u * u + v * v)
  out.x = k * u
  out.y = k * v
  out.z = k - 1
  out.tx = -out.y
  out.ty = out.x
  out.tz = 0
  return out
}

// Compose the three rotations once per frame. Project the tangent as well
// as the position, so each mark foreshortens as it rolls around the limb.
export function sphereView(yaw, pitch, roll) {
  const a = Math.cos(yaw), b = Math.sin(yaw)
  const c = Math.cos(pitch), d = Math.sin(pitch)
  const e = Math.cos(roll), f = Math.sin(roll)
  const xx = e * a - f * d * b, xy = -f * c, xz = e * b + f * d * a
  const yx = f * a + e * d * b, yy = e * c, yz = f * b - e * d * a
  const zx = -c * b, zy = d, zz = c * a
  return function project(point, radius, out) {
    const { x, y, z, tx, ty = 0, tz } = point
    const nx = xx * x + xy * y + xz * z
    const ny = yx * x + yy * y + yz * z
    const nz = zx * x + zy * y + zz * z
    const depth = distance - nz * radius
    const scale = focal / depth
    const slope = (zx * tx + zy * ty + zz * tz) * radius / depth
    out.x = nx * radius * scale
    out.y = ny * radius * scale
    out.tx = (xx * tx + xy * ty + xz * tz + nx * slope) * scale
    out.ty = (yx * tx + yy * ty + yz * tz + ny * slope) * scale
    out.z = nz * radius
    out.facing = (distance * nz - radius) / Math.sqrt(distance ** 2 + radius ** 2 - 2 * distance * radius * nz)
    return out
  }
}
