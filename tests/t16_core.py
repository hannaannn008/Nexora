from common2 import *
with sync_playwright() as p:
    ctx,pg,errs=boot(p)
    n=pg.evaluate("FX.seedAttempts(%s)"%json.dumps(STD)); print('attempts',n)
    r=pg.evaluate("""(()=>{const out={};const N=IC.norm(S.mt[3]);out.keys=Object.keys(N);out.nq=N.Q.length;out.issues=N.issues.map(i=>i.id+':'+i.msg);out.cond=N.cond.label;
      out.perf=Object.keys(IC.perf.att(N));out.methods=IC.perf.methods(N).map(m=>m.id+':'+m.status+':'+(m.txt||'').slice(0,90));out.kx=IC.perf.kx(N).map(m=>m.id+':'+m.status);
      out.chap=IC.perf.chapters().slice(0,3).map(c=>[c.ch,c.acc&&Math.round(c.acc),c.matrix.txt,c.next.type]);
      out.err=IC.err.summary();delete out.err.reopened;delete out.err.open;out.err.clusters=out.err.clusters.length;out.err.similar=out.err.similar.length;
      const m=IC.time.metrics(N);out.time={sinks:m.sinks.length,sw:m.switchN,fp:m.firstPass.rate,sp:m.secondPass,win:m.windows.length};
      out.replay=IC.time.replay(N).length;out.pat=IC.time.patterns(N).map(x=>x.rule);return out})()""")
    print(json.dumps(r,indent=1)[:6000]); print('ERRORS',errs)
    ctx.close()
