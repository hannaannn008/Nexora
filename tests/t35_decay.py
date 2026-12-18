"""t35 - Retention decay + recommendation effectiveness on real data; scan for leftover Planned cards."""
import shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    ud='/tmp/pw_s2b';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/app/nexora-jee/www/index.html');pg.wait_for_timeout(11000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    print(pg.evaluate("(()=>{const D=IC.decay.build();return{att:S.att.length,pairs:D.n,retN:D.retN,curve:D.all.map(b=>[b.name,b.n,b.acc==null?null:Math.round(b.acc)]),safe:D.win.safe&&D.win.safe.name,fade:D.win.fade&&D.win.fade.name}})()"))
    pg.evaluate("MTA=S.mt[0].id;MTAT='ov';V='mta';R()")
    for w in (390,320,768):
        pg.set_viewport_size({'width':w,'height':800})
        pg.evaluate("AN.sec='hist';AN.sub.hist='ret';R()");pg.wait_for_timeout(200)
        print(w,pg.evaluate("({len:document.getElementById('anBody').innerText.length,ov:document.documentElement.scrollWidth-document.documentElement.clientWidth,head:document.getElementById('anBody').innerText.slice(0,200).replace(/\\n/g,' | ')})"))
    left=[]
    for sid,subs in pg.evaluate("AN_SECS.map(s=>[s.id,s.subs.map(x=>x[0])])"):
        for sk in subs:
            pg.evaluate(f"AN.sec='{sid}';AN.sub['{sid}']='{sk}';R()");pg.wait_for_timeout(40)
            if pg.evaluate("/Planned ·/.test(document.body.innerText)"): left.append((sid,sk))
    print('Planned left:',left,'errors:',errs);ctx.close()
