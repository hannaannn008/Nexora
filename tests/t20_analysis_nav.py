"""t20 — After-Exam Analysis: every section/subsection renders, no errors, no horizontal overflow (phone + tablet)."""
from common2 import *
import sys
def check(vw,vh):
    bad=[]; tot=0
    with sync_playwright() as p:
        ctx,pg,errs=boot(p,vw=vw,vh=vh)
        pg.evaluate("FX.seedAttempts(%s)"%json.dumps(STD))
        pg.evaluate("MTA=S.mt[3].id;MTAT='ov';V='mta';R()"); pg.wait_for_timeout(300)
        secs=pg.evaluate("AN_SECS.map(s=>[s.id,s.subs.map(x=>x[0])])")
        for sid,subs in secs:
            for sk in subs:
                pg.evaluate(f"AN.sec='{sid}';AN.sub['{sid}']='{sk}';R()"); pg.wait_for_timeout(60); tot+=1
                r=pg.evaluate("""(()=>{const b=document.getElementById('anBody');return {len:b?b.innerText.length:-1,err:/could not be built|hit a problem|Something went wrong/.test(document.querySelector('#m').innerText),
                  ov:document.documentElement.scrollWidth-document.documentElement.clientWidth, bov:document.body.scrollWidth-document.body.clientWidth}})()""")
                if r['len']<20 or r['err'] or r['ov']>1 or r['bov']>1: bad.append((sid,sk,r))
        pg_errs=[e for e in errs if 'seed_backup' not in e and 'CORS' not in e and 'ERR_FAILED' not in e]
        ctx.close()
    return tot,bad,pg_errs
fails=0
for vw,vh in [(320,640),(390,844),(768,1024)]:
    tot,bad,errs=check(vw,vh)
    print(f"{vw}px: {tot} subsections checked; problems={len(bad)}; page errors={len(errs)}")
    for b in bad: print('  PROBLEM',b)
    for e in errs[:5]: print('  ERR',e[:220])
    fails+=len(bad)+len(errs)
print('RESULT','PASS' if fails==0 else 'FAIL')
