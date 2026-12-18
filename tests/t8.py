from common import *
with sync_playwright() as p:
    ctx,pg,errs=boot(p); ev=pg.evaluate
    ev("S.set.blind='off';S.set.n=8;save()")
    for slot in ['morning','afternoon']:
        ev(f"start('{slot}')");pg.wait_for_timeout(150)
        for k in range(8):
            if ev("V")!='arena':break
            answer_one(pg,correct=(k%3!=0),conf=2 if k%2 else 1); next_q(pg)
        ev("go('home')")
    for th in ['neural','pink','sketch','racer']:
        ev(f"S.set.theme='{th}';save();FXT='';go('home')");pg.wait_for_timeout(500)
        pg.screenshot(path=f'/tmp/home_{th}.png')
    ev("S.set.theme='racer';save();FXT='';startList('t',Q.slice(0,13))");pg.wait_for_timeout(300)
    for k in range(4):
        answer_one(pg,correct=True,conf=2)
        if k<3: next_q(pg)
    # stop at feedback state of 4th
    pg.screenshot(path='/tmp/arena_racer.png')
    print('run',ev("A.run"),'nitro',ev("S.st.nitro"),'hud',ev("!!document.querySelector('.hud-r')"))
    ev("S.set.theme='pink';save();R()");ev("themeReact(true,5)");pg.wait_for_timeout(500);print('pink hearts burst el:',ev("!!document.querySelector('.hb')"))
    pg.screenshot(path='/tmp/arena_pink.png')
    ev("A=null;S.set.theme='sketch';go('home')")
    print('ERRORS',errs[:5]);ctx.close()
