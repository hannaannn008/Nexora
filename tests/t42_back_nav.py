"""t42 - N2 back/edge-swipe navigation: history.back() is what the Android Back button / edge swipe triggers in the WebView."""
import shutil,os
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_nb';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    back=lambda:(pg.evaluate("history.back()"),pg.wait_for_timeout(500))
    V=lambda:pg.evaluate("V")
    chk('boot at home',V()=='home',pg.evaluate("NB.pos"))
    pg.evaluate("go('train')");pg.wait_for_timeout(200);pg.evaluate("go('vault')");pg.wait_for_timeout(200);pg.evaluate("go('more')");pg.wait_for_timeout(200)
    chk('3 forward screens',V()=='more')
    back();chk('back -> vault',V()=='vault',V())
    back();chk('back -> train',V()=='train',V())
    back();chk('back -> home',V()=='home',V())
    back();chk('back on home arms exit (toast, still home)',V()=='home' and pg.evaluate("document.getElementById('nbtoast').classList.contains('on')"))
    pg.wait_for_timeout(2700)
    chk('re-armed: history entry restored',pg.evaluate("NB.pos")==1)
    # bottom nav tap via real click
    pg.evaluate("setNavStyle('bar')");pg.wait_for_timeout(300)   # t42 exercises the classic bar; the radial menu is covered by t49
    pg.click('#nv button:nth-child(3)');pg.wait_for_timeout(250)
    chk('bottom-nav click -> vault',V()=='vault')
    back();chk('back after nav click -> home',V()=='home',V())
    # analysis sections
    pg.evaluate("MTA=S.mt[0].id;V='mta';AN.id=null;R()");pg.wait_for_timeout(300)
    chk('analysis opens',V()=='mta')
    pg.evaluate("AN.sec='perf';AN.sub['perf']='subject';R()");pg.wait_for_timeout(200)
    pg.evaluate("AN.sec='time';R()");pg.wait_for_timeout(200)
    chk('analysis section time',pg.evaluate("AN.sec")=='time')
    back();chk('back -> previous analysis section (perf)',pg.evaluate("AN.sec")=='perf' and V()=='mta',pg.evaluate("AN.sec"))
    back();chk('back -> summary section',pg.evaluate("AN.sec")=='sum' and V()=='mta',pg.evaluate("AN.sec"))
    back();chk('back leaves analysis',V()!='mta',V())
    # search panel layer
    pg.evaluate("go('vault')");pg.wait_for_timeout(200)
    pg.click('#s3fab');pg.wait_for_timeout(350)
    chk('search open',pg.evaluate("document.getElementById('s3p').classList.contains('on')"))
    back();chk('back closes search, stays on vault',V()=='vault' and not pg.evaluate("document.getElementById('s3p').classList.contains('on')"),V())
    back();chk('next back leaves vault (no stale entry)',V()!='vault',V())
    pg.evaluate("go('vault')");pg.wait_for_timeout(200)
    pg.click('#s3fab');pg.wait_for_timeout(350);pg.keyboard.press('Escape');pg.wait_for_timeout(500)
    chk('Esc closes search',not pg.evaluate("document.getElementById('s3p').classList.contains('on')"))
    back();chk('back after Esc leaves vault',V()!='vault',V())
    # search result navigates; back goes to the screen before, not to the panel
    pg.evaluate("go('train')");pg.wait_for_timeout(200)
    pg.click('#s3fab');pg.wait_for_timeout(350);pg.fill('#s3q','wrong questions');pg.wait_for_timeout(300)
    pg.locator('#s3r .s3a',has_text='Open').first.click();pg.wait_for_timeout(900)
    chk('search result opened analysis',V()=='mta',V())
    chk('panel closed',not pg.evaluate("document.getElementById('s3p').classList.contains('on')"))
    back();chk('back -> train (not search panel)',V()=='train' and not pg.evaluate("document.getElementById('s3p').classList.contains('on')"),V())
    # forward screens after going back then new navigation
    pg.evaluate("go('vault')");pg.wait_for_timeout(200);back();chk('back after new nav',V()=='train',V())
    # exam guard untouched: static check of listener + no error
    chk('no page errors',len(errs)==0,errs[:3])
    print('log tail',pg.evaluate("NB.log.slice(-6)"))
    print(len(ok),'pass',len(bad),'fail',bad)
