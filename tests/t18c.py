from common2 import *
BK='/mnt/user-data/attachments/aed048a7-56e1-5f0f-a818-cf2cd2390bda/10fc57bc-DOC-20261128-WA0000..json'
with sync_playwright() as p:
    ud='/tmp/pw_sc3'; shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':700},has_touch=True,is_mobile=True)
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d:d.accept())
    pg.goto(NEW); pg.wait_for_timeout(2500)
    pg.evaluate("go('backup')"); pg.wait_for_timeout(400)
    pg.set_input_files('input[type=file]',BK); pg.wait_for_timeout(2500)
    pg.locator('button',has_text='Replace everything').click(); pg.wait_for_timeout(5000)
    cdp=ctx.new_cdp_session(pg)
    for v in ['home','train','vault','mt','ana','more','bank','settings','backup','planner','radar','audit','cards']:
        t=pg.evaluate(f"(()=>{{const t0=performance.now();go('{v}');return performance.now()-t0}})()"); pg.wait_for_timeout(600)
        sh=pg.evaluate("document.documentElement.scrollHeight")
        cdp.send('Input.synthesizeScrollGesture',{'x':200,'y':500,'yDistance':-300,'speed':800}); pg.wait_for_timeout(500)
        print(v,'render ms',round(t),'scrollHeight',sh,'scrollY',pg.evaluate('scrollY'))
    print('errs',errs[:3]); ctx.close()
