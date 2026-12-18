"""t44 - Back after an exam: the exam's own guard history entry must be skipped, not trap the user."""
import shutil,os
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
with sync_playwright() as p:
    ud='/tmp/pw_nb2';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL);pg.wait_for_timeout(9000);ev=pg.evaluate
    ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    back=lambda:(ev("history.back()"),pg.wait_for_timeout(500))
    ev("go('mt')");pg.wait_for_timeout(200)
    ev("xGuard(true)")                      # what starting an exam does: pushes a foreign {x:1} entry
    ev("MTA=S.mt[0].id;V='mta';AN.id=null;R()");pg.wait_for_timeout(300)   # what finishing an exam does
    ev("xGuard(false)")
    print('on result',ev("V"))
    back();v1=ev("V");print('back 1 ->',v1)
    ok=v1=='mt'
    back();v2=ev("V");print('back 2 ->',v2);ok=ok and v2=='home'
    print('RESULT','PASS' if ok and not errs else 'FAIL',errs[:2])
