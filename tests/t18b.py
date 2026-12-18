from common2 import *
with sync_playwright() as p:
    ud='/tmp/pw_sc2'; shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':700},has_touch=True,is_mobile=True)
    pg=ctx.new_page(); pg.goto(NEW)
    for t in [500,1500,3000,6000]:
        pg.wait_for_timeout(t if t==500 else 1500)
        print(t,pg.evaluate("(()=>{const i=document.getElementById('intro');const e=document.elementFromPoint(195,350);return {intro:!!i,op:i&&getComputedStyle(i).opacity,pe:i&&getComputedStyle(i).pointerEvents,top:e&&(e.id||e.className||e.tagName)}})()"))
    cdp=ctx.new_cdp_session(pg); cdp.send('Input.synthesizeScrollGesture',{'x':200,'y':500,'yDistance':-400,'speed':800}); pg.wait_for_timeout(600)
    print('scrollY',pg.evaluate('scrollY'))
    ctx.close()
