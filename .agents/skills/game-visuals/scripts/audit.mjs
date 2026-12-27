// Three.js WebGLRenderer only. Call once per animation frame around ALL passes.
export function createAudit(renderer, {warmup=60, frames=300, fps=60, done=console.log}={}) {
  if (!renderer.isWebGLRenderer) throw Error("Expected WebGLRenderer")
  if (![frames,warmup].every(Number.isInteger)||frames<1||warmup<0||!Number.isFinite(fps)||fps<=0) throw RangeError("Invalid audit settings")
  let calls, triangles, last, count=0, previous, active=false
  const samples=[], info=renderer.info
  const percentile=(k,p)=>samples.map(x=>x[k]).sort((a,b)=>a-b)[Math.ceil(samples.length*p)-1]
  function start(now) {
    if (active) throw Error("Audit already started")
    active=true
    previous=info.autoReset
    info.autoReset=false
    info.reset()
    last=now
  }
  function stop() {
    if(active) info.autoReset=previous
    active=false
  }
  return function audit(now,draw) {
    if (samples.length>=frames) return draw()
    if (!Number.isFinite(now)) throw TypeError("Pass the RAF timestamp")
    // Attribute the interval ending now to the previously submitted frame.
    if (last !== undefined) {
      const ms=now-last
      stop()
      if (count++>=warmup && ms>0) samples.push({ms,calls,triangles})
      if(samples.length===frames) {
        const budget=1000/fps, p95=percentile("ms",.95)
        const hints=[]
        if(p95>budget*1.1) hints.push("Repeat at lower resolution. If p95 improves, isolate shadows, overdraw and post passes one at a time.")
        if(percentile("calls",.95)>1.5*percentile("calls",.5)) hints.push("Inspect draw-call spikes near chunk changes and effect bursts. Compare instancing or pooling.")
        if(percentile("triangles",.95)>1.5*percentile("triangles",.5)) hints.push("Check LOD and visibility at the busiest viewpoint.")
        done({frames,fps,budgetMs:budget,medianMs:percentile("ms",.5),p95Ms:p95,
          overBudget10Pct:samples.filter(s=>s.ms>budget*1.1).length,
          p95Calls:percentile("calls",.95),p95Triangles:percentile("triangles",.95),
          textures:info.memory.textures,geometries:info.memory.geometries,hints})
        return draw()
      }
    }
    start(now)
    try { return draw() } finally { calls=info.render.calls; triangles=info.render.triangles; stop() }
  }
}
