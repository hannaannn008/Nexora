"""t22 — Part 6 smoke test: engines sanity + every new screen renders (no errors, no horizontal overflow) at 320/390/768 px."""
from common2 import *
VIEWS=['p6hub','p6ready','p6twin','p6graph','p6gen','p6s','p6now','home','more','ana']
def run(vw,vh,seeded):
    out=[];bad=[]
    with sync_playwright() as p:
        ctx,pg,errs=boot(p,vw=vw,vh=vh)
        if seeded:
            pg.evaluate("FX.seedAttempts(%s)"%json.dumps(STD))
            # give some recall memory so chapters have recall evidence
            pg.evaluate("""(()=>{Q.slice(0,200).forEach((q,i)=>{S.mem[q.id]={att:3,cor:i%3==0?0:3,rep:i%4,int:(i%5)*6,ease:2.5,next:null,last:day(),conf:2}});IC.bust();save()})()""")
        # engine checks
        e=pg.evaluate("""(()=>{const g=P6.graph();return{bad:g.bad,cyc:P6.hasCycle(),nodes:g.names.size,edges:[...g.pre.values()].reduce((s,a)=>s+a.length,0),
          noPre:[...g.names].filter(n=>!(g.pre.get(n)||[]).length&&!(g.dep.get(n)||[]).length)}})()""")
        out.append(('graph',e))
        if e['bad'] or e['cyc']: bad.append(('graph-invalid',e))
        for v in VIEWS:
            pg.evaluate(f"go('{v}')"); pg.wait_for_timeout(120)
            r=pg.evaluate("""(()=>({len:document.querySelector('#m').innerText.length,err:/Something went wrong|failed to render/.test(document.querySelector('#m').innerText),
               ov:document.documentElement.scrollWidth-document.documentElement.clientWidth}))()""")
            if r['len']<40 or r['err'] or r['ov']>1: bad.append((v,r))
        # graph interaction: select a chapter, open svg
        pg.evaluate("go('p6graph');P6.openGraph('Rotational Motion')"); pg.wait_for_timeout(120)
        r=pg.evaluate("({svg:!!document.querySelector('.p6svg'),nodes:document.querySelectorAll('.p6n').length,ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})")
        out.append(('graph-detail',r))
        if not r['svg'] or r['ov']>1: bad.append(('graph-detail',r))
        # search
        pg.evaluate("go('p6s')"); pg.fill('#p6q','rotational'); pg.wait_for_timeout(150)
        r=pg.evaluate("document.getElementById('p6r').innerText.length"); out.append(('search-len',r))
        if r<20: bad.append(('search',r))
        for qq in ['why am I losing marks in Physics','recurring calculation mistakes','which chapters improved','weakest chapters','time']:
            pg.fill('#p6q',qq); pg.wait_for_timeout(120)
            t=pg.evaluate("document.getElementById('p6r').innerText")
            out.append((qq,len(t)))
            if len(t)<20 or 'Something went wrong' in t: bad.append(('ask:'+qq,t[:120]))
        # generator create
        if seeded:
            n0=pg.evaluate("S.mtl.length")
            pg.evaluate("go('p6gen')"); pg.wait_for_timeout(100)
            b=pg.evaluate("(()=>{const b=P6.genBuild();return{n:b.picks.length,mins:b.mins,notes:b.notes,dropped:b.dropped,sub:b.sub,fam:b.famN}})()")
            out.append(('gen',b))
            pg.evaluate("P6.genCreate()"); pg.wait_for_timeout(250)
            n1=pg.evaluate("S.mtl.length"); e=pg.evaluate("S.mtl[S.mtl.length-1]")
            out.append(('gen-created',n1-n0,e.get('name'),e.get('dur'),bool(e.get('adaptive')),len(e.get('refs',[]))))
            if n1-n0!=1 or not e.get('adaptive'): bad.append(('gen-create',n1-n0))
            # created derived test must load in the engine
            ok=pg.evaluate("(()=>{const d=mtGet(S.mtl[S.mtl.length-1].id);return d?{q:d.questions.length,dur:d.duration}:null})()")
            out.append(('gen-load',ok))
            if not ok or ok['q']<1: bad.append(('gen-load',ok))
            # readiness + twin numbers
            rd=pg.evaluate("(()=>{const r=P6.readiness();return{overall:r.overall,avail:r.avail,comps:r.comps.map(c=>[c.id,c.val==null?null:Math.round(c.val),c.n])}})()")
            tw=pg.evaluate("(()=>{const s=P6.simulate();return s.ok?s.res.map(x=>[x.id,Math.round(x.p10),Math.round(x.p50),Math.round(x.p90)]):s})()")
            out.append(('ready',rd)); out.append(('twin',tw))
        # home card present
        pg.evaluate("go('home')"); pg.wait_for_timeout(150)
        h=pg.evaluate("!!document.querySelector('.p6home')"); out.append(('home-card',h))
        if not h: bad.append(('home-card',False))
        perrs=[x for x in errs if 'seed_backup' not in x and 'CORS' not in x and 'ERR_FAILED' not in x]
        ctx.close()
    return out,bad,perrs
fails=0
for vw,vh,seeded in [(320,640,False),(390,844,True),(768,1024,True)]:
    out,bad,errs=run(vw,vh,seeded)
    print(f"--- {vw}px seeded={seeded}: problems={len(bad)} page errors={len(errs)}")
    if vw==390:
        for o in out: print('  ',o)
    for b in bad: print('  PROBLEM',b)
    for e in errs[:6]: print('  ERR',e[:250])
    fails+=len(bad)+len(errs)
print('RESULT','PASS' if fails==0 else 'FAIL')
