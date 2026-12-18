"""t41 - Parallel Universe + Time Machine with evidence (synthetic second paper, in memory only)."""
import shutil,os
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
with sync_playwright() as p:
    ud='/tmp/pw_s3b';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL);pg.wait_for_timeout(9000)
    print(pg.evaluate("IC.all().map(n=>[n.a.name,n.cond.kind,n.T.score,n.nq,n.a.tid])"))
    # synthetic second attempt: clone attempt 0, flip a few answers, in memory only
    r=pg.evaluate("""(()=>{const a0=S.mt[0],c=JSON.parse(JSON.stringify(a0));c.id='syn1';c.ts=a0.ts+86400000;const d=mtGet(c.tid);
      let k=0;d.questions.forEach(q=>{const r=c.qs[q.n];if(r&&r.ans!=null&&r.ans!==''&&k++%2==0){r.ans=q.a}});S.mt.push(c);IC.bust();
      const L=IC.all();const N=L.find(n=>n.id=='syn1'),M=L.find(n=>n.id==a0.id);
      const P=S3.parallel(M),T=S3.timemachine(M,2.5);
      return{kind:N.cond.kind,par:P.ok?{mean:P.mean,p10:P.p10,p90:P.p90,act:P.actual,pct:P.pctile,v:P.verdict,cov:P.covered,ex:P.excluded}:P.why,tm:T.ok?{stop:T.stop.length,pick:T.pick.length,meas:T.measured,lo:T.lo,mid:T.mid,hi:T.hi,act:T.actual,saved:T.savedMin,used:T.usedMin}:T.why,tbl:S3.timemachineTable(M).map(x=>[x.k,x.n,x.mid])}})()""")
    print(r);print(errs);ctx.close()
