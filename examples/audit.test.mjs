import test from 'node:test'
import assert from 'node:assert/strict'
import {createAudit} from '../.agents/skills/game-visuals/scripts/audit.mjs'
function fake(){
  return {isWebGLRenderer:true, info:{autoReset:true,memory:{textures:3,geometries:4},
    reset(){this.render={calls:0,triangles:0}}}}
}
test('warm-up, timestamps, multi-pass counters and one report',()=>{
  const renderer=fake(), reports=[]
  const audit=createAudit(renderer,{frames:3,warmup:1,done:r=>reports.push(r)})
  for(const t of [0,99,109,121,161,170]){
    audit(t,()=>{
      assert.equal(renderer.info.autoReset,t>=161)
      renderer.info.render.calls+=2
      if(t===121)renderer.info.render.calls+=8
    })
    assert.equal(renderer.info.autoReset,true)
  }
  assert.equal(reports.length,1)
  assert.equal(reports[0].medianMs,12)
  assert.equal(reports[0].p95Ms,40)
  assert.equal(reports[0].p95Calls,10)
  assert.equal(reports[0].overBudget10Pct,1)
})
test('restores counter settings after failed draw',()=>{
  const renderer=fake()
  assert.throws(()=>createAudit(renderer)(1,()=>{throw Error('draw')}),/draw/)
  assert.equal(renderer.info.autoReset,true)
  assert.throws(()=>createAudit({}),/WebGLRenderer/)
})
