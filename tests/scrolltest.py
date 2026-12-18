import sys
from common2 import *
url=sys.argv[1] if len(sys.argv)>1 else NEW
with sync_playwright() as p:
    ud='/tmp/pw_s'; shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':700},has_touch=True,is_mobile=True,device_scale_factor=2)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(1500); pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    for th in ['nexus','neural','pink','sketch','racer']:
        pg.evaluate(f"S.set.theme='{th}';ap();R()"); pg.wait_for_timeout(300)
        for v in ['home','settings','more']:
            pg.evaluate(f"go('{v}')"); pg.wait_for_timeout(250)
            h=pg.evaluate("[document.documentElement.scrollHeight,innerHeight,getComputedStyle(document.body).overflowY,getComputedStyle(document.documentElement).overflowY]")
            cdp=ctx.new_cdp_session(pg)
            cdp.send('Input.synthesizeScrollGesture',{'x':200,'y':500,'yDistance':-400,'gestureSourceType':'touch','speed':1200})
            pg.wait_for_timeout(500)
            y=pg.evaluate("scrollY||document.scrollingElement.scrollTop"); print(th,v,'H',h,'scrolled to',y)
    print('errs',errs)
    ctx.close()
