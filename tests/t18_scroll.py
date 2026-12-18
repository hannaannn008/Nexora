from common2 import *
BK='/mnt/user-data/attachments/aed048a7-56e1-5f0f-a818-cf2cd2390bda/10fc57bc-DOC-20261128-WA0000..json'
with sync_playwright() as p:
    for th in ['nexus','neural','pink','sketch','racer']:
        ud='/tmp/pw_sc'; shutil.rmtree(ud,ignore_errors=True)
        ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':700},has_touch=True,is_mobile=True,device_scale_factor=2)
        pg=ctx.new_page(); pg.goto(NEW); pg.wait_for_timeout(1200)
        pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
        pg.evaluate(f"S.set.theme='{th}';save();ap();R()")
        for v in ['home','settings','more']:
            pg.evaluate(f"go('{v}')"); pg.wait_for_timeout(500)
            sh=pg.evaluate("document.documentElement.scrollHeight"); ch=pg.evaluate("innerHeight")
            cdp=ctx.new_cdp_session(pg)
            cdp.send('Input.synthesizeScrollGesture',{'x':200,'y':500,'yDistance':-400,'speed':800})
            pg.wait_for_timeout(600)
            print(th,v,'scrollHeight',sh,'inner',ch,'scrollY after touch swipe',pg.evaluate("scrollY"))
        ctx.close()
