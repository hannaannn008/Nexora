import shutil
from playwright.sync_api import sync_playwright
def mk(p,w,h):
    shutil.rmtree('/tmp/pw15',ignore_errors=True); ctx=p.chromium.launch_persistent_context('/tmp/pw15',viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); return ctx,pg,errs
with sync_playwright() as p:
    ctx,pg,errs=mk(p,390,844); pg.goto('file:///home/claude/work/src/nexora-jee/www/index.html'); pg.wait_for_timeout(1100); pg.screenshot(path='/tmp/n_splash.png'); ctx.close()
    ctx,pg,errs=mk(p,320,640); pg.goto('file:///home/claude/work/src/nexora-jee/www/index.html'); pg.wait_for_timeout(1200); ev=pg.evaluate; ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    bad=[]
    for v in ['home','train','more','vault','mt','ana','settings','cards','blitz','bank','backup','planner','audit','radar','oarena','inolab']:
        ev(f"go('{v}')"); pg.wait_for_timeout(60)
        ov=ev("document.documentElement.scrollWidth-innerWidth")
        if ov>0: bad.append((v,ov))
    print('320px horizontal overflow:',bad or 'none'); ev("go('home')"); pg.wait_for_timeout(1000); pg.screenshot(path='/tmp/n_320.png')
    ev("S.set.red=true;FXT='';ap();go('home')"); pg.wait_for_timeout(300); print('reduced-motion: #fx children =',ev("document.querySelector('#fx').children.length"),'| animations running:',ev("document.getAnimations().length"))
    ev("S.set.red=false;S.set.fx='light';FXT='';ap();go('home')"); pg.wait_for_timeout(300); print('light FX: particles =',ev("document.querySelectorAll('.nxp').length"),'| lite flag',ev("document.body.dataset.lite"))
    ev("S.set.fx='full';FXT='';ap();go('home')"); pg.wait_for_timeout(300); print('full FX: particles =',ev("document.querySelectorAll('.nxp').length"),'| running animations:',ev("document.getAnimations().length"))
    ctx.close()
    ctx,pg,errs2=mk(p,1100,800); pg.goto('file:///home/claude/work/src/nexora-jee/www/index.html'); pg.wait_for_timeout(1200); pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()"); pg.wait_for_timeout(800); pg.screenshot(path='/tmp/n_wide.png'); ctx.close()
    print('ERRORS',errs,errs2)
