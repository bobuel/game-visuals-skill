// Y up, metres, seconds. Direction is radians from +X toward +Z.
// Linear deep-water waves. Sample in world XZ, even when rendering in local cells.
export function createSwell(waves = [
  { amplitude: 0.22, length: 11, direction: 0.45 },
  { amplitude: 0.08, length: 4, direction: 1.9, phase: 1 },
]) {
  const modes = waves.map(({ amplitude, length, direction, phase = 0 }) => {
    if (![amplitude, length, direction, phase].every(Number.isFinite) || length <= 0)
      throw new RangeError('Use finite wave parameters and a positive wavelength')
    const k = 2 * Math.PI / length
    return { amplitude, phase, x: k * Math.cos(direction), z: k * Math.sin(direction),
      omega: Math.sqrt(9.81 * k) }
  })
  return (x, z, seconds, out = {}) => {
    let height = 0, dx = 0, dz = 0, verticalSpeed = 0
    for (const m of modes) {
      const theta = m.x * x + m.z * z - m.omega * seconds + m.phase
      const slope = m.amplitude * Math.cos(theta)
      height += m.amplitude * Math.sin(theta)
      dx += slope * m.x
      dz += slope * m.z
      verticalSpeed -= slope * m.omega
    }
    const inv = 1 / Math.hypot(dx, 1, dz)
    out.height = height
    out.nx = -dx * inv
    out.ny = inv
    out.nz = -dz * inv
    out.verticalSpeed = verticalSpeed
    return out
  }
}
