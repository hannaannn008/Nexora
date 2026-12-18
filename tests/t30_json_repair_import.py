import json,sys
from playwright.sync_api import sync_playwright
bad='[\n{"id":"CHE-DF-001","s":"Chemistry","ch":"d & f Block Elements","tp":"Transition metal","cat":"concept","ty":"mcq","q":"Which statement\nis correct?","o":["A one","B two","C three","D four"],"a":1,"sum":"x\ty"}\n]'
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':390,'height':800});errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/app/nexora-jee/www/index.html');pg.wait_for_timeout(800)
    r=pg.evaluate("""(bad)=>{IMP.kind='q';IMP.txt=bad;const p=parseAny(bad);return {err:p.err||null,n:(p.rows||[]).length,fmt:p.fmt,fixes:p.fixes||null,q:(p.rows||[{}])[0].q}}""",bad)
    print('parseAny on broken:',r)
    r2=pg.evaluate("""()=>{const bad2='[{"a":1 "b":2}]';return parseAny(bad2).err}""");print('hard-broken:',r2)
    # full preview flow
    pg.evaluate("""(bad)=>{IMP.kind='q';IMP.txt=bad;impPreview();return IMP.res&&{good:IMP.res.good&&IMP.res.good.length,bad:IMP.res.bad&&IMP.res.bad.length,err:IMP.res.err}}""",bad)
    print('preview:',pg.evaluate("IMP.res&&{good:IMP.res.good&&IMP.res.good.length,bad:IMP.res.bad,err:IMP.res.err}"))
    print('page errors:',errs);b.close()
