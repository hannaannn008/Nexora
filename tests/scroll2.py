from common2 import *
variants={'none':'x{}','noOverscroll':'html,body{overscroll-behavior-y:auto!important}','clip':'html,body{overflow-x:clip!important;overflow-y:visible!important}','both':'html,body{overscroll-behavior-y:auto!important;overflow-x:clip!important;overflow-y:visible!important}'}
with sync_playwright() as p:
    for name,css in variants.items():
        ud='/tmp/pw_s'; shutil.rmtree(ud,ignore_errors=True)
        ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':700},has_touch=True,is_mobile=True)
        pg=ctx.new_page(); pg.goto(NEW); pg.wait_for_timeout(1200); pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
        pg.add_style_tag(content=css); pg.wait_for_timeout(200)
        cdp=ctx.new_cdp_session(pg); cdp.send('Input.synthesizeScrollGesture',{'x':200,'y':500,'yDistance':-400,'gestureSourceType':'touch','speed':1200}); pg.wait_for_timeout(500)
        w=pg.evaluate("scrollY"); pg.mouse.wheel(0,300); pg.wait_for_timeout(300)
        print(name,'touch scrollY',w,'after wheel',pg.evaluate("scrollY"))
        ctx.close()
