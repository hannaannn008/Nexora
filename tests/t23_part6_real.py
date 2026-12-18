"""t23 — Part 6 on the user's REAL bundled backup (auto-seeded on a fresh profile)."""
from common2 import *
with sync_playwright() as p:
    ud='/tmp/pw_real'; shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e))); pg.on('dialog',lambda d:d.accept())
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(NEW); pg.wait_for_timeout(11000)
    print(pg.evaluate("({att:S.att.length,uq:S.uq.length,mt:S.mt.length,mtl:S.mtl.length,mem:Object.keys(S.mem).length,mv:Object.keys(S.mv).length})"))
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    r=pg.evaluate("""(()=>{const D=P6.data(),rd=P6.readiness(),tw=P6.twinProfile();
      const mapped=[...D.C.values()].filter(r=>r.mock.att+r.rec.seen>0).length;
      return{unmapped:D.unmapped,chaptersWithData:mapped,weak:[...D.C.values()].filter(r=>r.sc.st=='weak').length,
        found:P6.foundations().slice(0,3).map(f=>[f.r.ch,Math.round(f.r.sc.v),f.impact]),
        ready:{overall:rd.overall,avail:rd.avail,comps:rd.comps.map(c=>[c.id,c.val==null?null:Math.round(c.val),c.n])},
        twin:tw.ok?{n:tw.n}:tw.why, pool:P6.pool().length, poolMapped:P6.pool().filter(p=>p.ch).length,
        now:P6.now(60).list.map(o=>o.t)}})()""")
    for k,v in r.items(): print(k,v)
    bad=[]
    for v in ['p6hub','p6ready','p6twin','p6graph','p6gen','p6s','p6now','home','more','ana']:
        pg.evaluate(f"go('{v}')"); pg.wait_for_timeout(200)
        x=pg.evaluate("({len:document.querySelector('#m').innerText.length,err:/Something went wrong|failed to render/.test(document.querySelector('#m').innerText),ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})")
        print(v,x)
        if x['err'] or x['ov']>1 or x['len']<40: bad.append((v,x))
    print('gen',pg.evaluate("(()=>{const b=P6.genBuild();return{n:b.picks.length,notes:b.notes,sub:b.sub}})()"))
    print('PROBLEMS',bad); print('ERR',[e[:200] for e in errs if 'CORS' not in e and 'ERR_FAILED' not in e][:6])
    ctx.close()
