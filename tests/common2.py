import json,shutil,os
from playwright.sync_api import sync_playwright
ROOT='/home/claude/work/src/nexora-jee'
NEW='file://'+ROOT+'/www/index.html'
FXJS=open(ROOT+'/tests/fixture.js').read()
def boot(p,fresh=True,vw=390,vh=844,ud='/tmp/pw3',fx=True,url=None):
    if fresh: shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':vw,'height':vh},accept_downloads=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(url or NEW); pg.wait_for_timeout(1200)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    if fx: pg.evaluate(FXJS)
    return ctx,pg,errs
STD=[{'seed':1,'daysAgo':14,'skill':{'Physics':.45,'Chemistry':.6,'Mathematics':.4}},
     {'seed':2,'daysAgo':9,'skill':{'Physics':.5,'Chemistry':.65,'Mathematics':.45}},
     {'seed':3,'daysAgo':5,'skill':{'Physics':.55,'Chemistry':.65,'Mathematics':.5}},
     {'seed':4,'daysAgo':1,'skill':{'Physics':.6,'Chemistry':.7,'Mathematics':.55}}]
