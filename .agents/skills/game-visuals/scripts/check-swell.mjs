import assert from 'node:assert/strict'
import { createSwell } from '../assets/swell.mjs'
const sample = createSwell()
const close = (x,y) => assert.ok(Math.abs(x-y) < 1e-7)
const flat = createSwell([])(0,0,0)
close(flat.height,0)
close(flat.ny,1)
assert.throws(() => createSwell([{length:0, amplitude:1, direction:0}]), RangeError)
const out = {}
for (const [x,z,t] of [[0,0,0],[-3,2,1],[10,-7,12]]) {
  const s = sample(x,z,t,out)
  assert.equal(s,out)
  assert.deepEqual(s,sample(x,z,t))
  const d = 1e-5
  const derivative = (a,b,c) => (sample(x+a*d,z+b*d,t+c*d).height -
    sample(x-a*d,z-b*d,t-c*d).height)/(2*d)
  close(Math.hypot(s.nx,s.ny,s.nz),1)
  close(-s.nx/s.ny,derivative(1,0,0))
  close(-s.nz/s.ny,derivative(0,1,0))
  close(s.verticalSpeed,derivative(0,0,1))
}
console.log('Flat water, invalid waves, repeatability, normals and vertical velocity passed')
