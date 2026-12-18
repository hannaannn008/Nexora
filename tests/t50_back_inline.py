"""t50 - (1) Arena Intelligence: chapter questions open INSIDE the section; (2) native back button (Capacitor App plugin mocked) walks the app's own
screen stack and never exits except on a second press at the first screen; (3) radial menu Back/Forward in manual mode."""
import shutil,os,json
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
MOCK="""window.__exited=0;window.__bb=null;window.Capacitor={isNativePlatform:()=>false,Plugins:{App:{addListener:(e,cb)=>{if(e==='backButton')window.__bb=cb;return Promise.resolve({remove(){}})},exitApp:()=>{window.__exited++}}}};"""
with sync_playwright() as p:
    ud='/tmp/pw_t50';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000);ev=pg.evaluate
    ev("document.getElementById('intro')&&document.getElementById('intro').remove();setNavStyle('bar')")
    # ===== A. inline chapter questions (web / history mode) =====
    pg.locator('#nv button').nth(3).click();pg.wait_for_timeout(400);ev("EAT='intel';R()");pg.wait_for_timeout(500)
    v0=ev("[V,EAT,NB.pos,history.length]")
    btn=pg.locator('button:has-text("Questions")').first;btn.scroll_into_view_if_needed();btn.click();pg.wait_for_timeout(500)
    chk('chapter "Questions" stays in the Intelligence tab (no tab switch)',ev("EAT")=='intel' and ev("V")=='mt')
    chk('no extra history entry / screen was pushed',ev("[V,EAT,NB.pos,history.length]")==v0,str(ev("[V,EAT,NB.pos,history.length]")))
    chk('inline question list appears inside the section',pg.locator('#ipq').count()==1 and pg.locator('#ipq details').count()>=1)
    n_all=pg.locator('#ipq details').count()
    exp=ev("(()=>{const k=IP.open.split('|');return qvChapterRows(k[0],k[1]).length})()")
    chk('list = exactly the questions of that subject + chapter (all papers)',n_all==min(exp,ev("BN")),f'{n_all} vs {exp}')
    chk('every row belongs to that chapter',ev("(()=>{const k=IP.open.split('|');return qvChapterRows(k[0],k[1]).every(r=>r.q.s==k[0]&&(r.q.ch||'—')==k[1])})()"))
    chk('button reflects state (aria-expanded=true)',pg.locator('button[aria-expanded=true]:has-text("Questions")').count()==1)
    pg.locator('#ipq details summary').first.click();pg.wait_for_timeout(200)
    chk('"View question" expands inline',ev("document.querySelector('#ipq details').open"))
    ff=pg.locator('#ipq button:has-text("Last: wrong")');ff.click();pg.wait_for_timeout(300)
    chk('filter chips work inside the panel and keep the panel open',pg.locator('#ipq').count()==1 and ev("IP.f")=='wrong')
    sy=ev("scrollY");ev("history.back()");pg.wait_for_timeout(700)
    chk('Back now leaves the Arena tab list normally (to Available), not Home',ev("[V,EAT]")==['mt','avail'],str(ev("[V,EAT]")))
    # toggle off
    ev("go('mt');EAT='intel';IP.open=null;R()");pg.wait_for_timeout(300)
    pg.locator('button:has-text("Questions")').first.click();pg.wait_for_timeout(300);pg.locator('button:has-text("Close ✕")').click();pg.wait_for_timeout(300)
    chk('Close ✕ collapses the panel',pg.locator('#ipq').count()==0)
    # heatmap cell
    ev("IP.open=null;R()");pg.wait_for_timeout(200)
    cell=pg.locator('button[aria-expanded]:not(:has-text("Questions"))').first;cell.scroll_into_view_if_needed();cell.click();pg.wait_for_timeout(400)
    chk('heatmap cell opens the same inline list under the heatmap',pg.locator('#ipq').count()==1 and ev("IP.src")=='heat' and ev("EAT")=='intel')
    pg.screenshot(path='/home/claude/shots/arena_inline.png')
    ev("IP.open=null;R()")
    # old retest/vault flows intact
    ev("EAT='qiv';R()");pg.wait_for_timeout(300);chk('Question Vault tab still works',pg.locator('details summary:has-text("View question")').count()>=1)
    # ===== B. native back button, Capacitor App plugin mocked =====
    pg2=ctx.new_page();errs2=[];pg2.on('pageerror',lambda e:errs2.append(str(e)));pg2.add_init_script(MOCK)
    pg2.goto(URL);pg2.wait_for_timeout(9000);e2=pg2.evaluate
    e2("document.getElementById('intro')&&document.getElementById('intro').remove()");pg2.wait_for_timeout(300)
    chk('listener registered + manual mode on',e2("typeof window.__bb")=='function' and e2("NB.manual")is True)
    bb=lambda:(e2("window.__bb()"),pg2.wait_for_timeout(450))
    e2("go('mt')");pg2.wait_for_timeout(300);e2("EAT='intel';R()");pg2.wait_for_timeout(300)
    e2("IP.open=null;ipToggle(document.querySelector('button[aria-expanded]:has-text')?'':'',0)") if False else None
    e2("go('vault')");pg2.wait_for_timeout(300);e2("go('more')");pg2.wait_for_timeout(300)
    chk('manual mode pushes no browser history entries',e2("history.length")<=3,str(e2("history.length")))
    chk('stack: home > arena/avail > intel > vault > more',e2("NB.pos")>=5,str(e2("NB.pos")))
    bb();chk('Back #1: More -> Vault',e2("V")=='vault',e2("V"))
    bb();chk('Back #2: Vault -> Arena Intelligence tab (tab restored)',e2("[V,EAT]")==['mt','intel'],str(e2("[V,EAT]")))
    bb();chk('Back #3: Intelligence -> Arena Available',e2("[V,EAT]")==['mt','avail'],str(e2("[V,EAT]")))
    bb();chk('Back #4: Arena -> Home',e2("V")=='home',e2("V"))
    chk('app has NOT exited so far',e2("window.__exited")==0)
    bb();chk('Back at the first screen: toast, still not exited',e2("window.__exited")==0 and e2("document.getElementById('nbtoast').textContent")=='Press Back again to exit' and e2("V")=='home')
    bb();chk('second Back within 2.4 s exits the app',e2("window.__exited")==1)
    # overlays close first
    e2("NB.exitArmed=false;go('mt');EAT='avail';R()");pg2.wait_for_timeout(300);e2("go('vault')");pg2.wait_for_timeout(300)
    e2("document.getElementById('s3fab').click()");pg2.wait_for_timeout(400)
    chk('search overlay open',e2("document.body.classList.contains('s3-on')"))
    bb();chk('Back closes the search overlay first (screen unchanged)',not e2("document.body.classList.contains('s3-on')") and e2("V")=='vault',e2("V"))
    bb();chk('next Back goes to the previous screen',e2("V")=='mt',e2("V"))
    # viewer layer
    e2("MTA=S.mt[0].id;V='mta';AN.id=null;R()");pg2.wait_for_timeout(500);e2("S4.openQ(1)");pg2.wait_for_timeout(500)
    chk('question viewer open',e2("document.body.classList.contains('qv-on')"))
    bb();chk('Back closes the viewer first, analysis stays',not e2("document.body.classList.contains('qv-on')") and e2("V")=='mta',e2("V"))
    # analysis sub-sections walk back too
    e2("anPickSub('perf','chapter')");pg2.wait_for_timeout(400)
    bb();chk('Back from an analysis sub-section returns to the previous one',e2("AN.sec")!='perf' or e2("AN.sub.perf")!='chapter',e2("[AN.sec,AN.sub.perf]"))
    # exam -> dialog
    e2("document.body.classList.add('exam-on')")
    chk('exam: Back does not navigate or exit (opens the leave dialog path)',(lambda b:(e2("window.__bb()"),e2("window.__exited"))[1])(0)==1)
    e2("document.body.classList.remove('exam-on')")
    # FAB in manual mode
    e2("NB.exitArmed=false;go('home')");pg2.wait_for_timeout(300);e2("go('vault')");pg2.wait_for_timeout(300);e2("go('more')");pg2.wait_for_timeout(300)
    pg2.locator('#fab-orb').click();pg2.wait_for_timeout(600)
    chk('FAB Back enabled / Forward disabled',pg2.locator('.fab-n[aria-label="Go back"]').get_attribute('aria-disabled')=='false' and pg2.locator('.fab-n[aria-label="Go forward"]').get_attribute('aria-disabled')=='true')
    pg2.locator('.fab-n[aria-label="Go back"]').click();pg2.wait_for_timeout(900)
    chk('FAB Back works in manual mode (More -> Vault)',e2("V")=='vault',e2("V"))
    pg2.locator('#fab-orb').click();pg2.wait_for_timeout(600);pg2.locator('.fab-n[aria-label="Go forward"]').click();pg2.wait_for_timeout(900)
    chk('FAB Forward works in manual mode (-> More)',e2("V")=='more',e2("V"))
    chk('no page errors',not [e for e in errs+errs2 if 'seed_backup' not in e and 'ERR_FAILED' not in e],str((errs+errs2)[:3]))
    print(len(ok),'PASS',len(bad),'FAIL',bad);ctx.close()
