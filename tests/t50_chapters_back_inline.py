import shutil
from playwright.sync_api import sync_playwright
URL='file://'+__import__('os').path.abspath('../www/index.html')+''
with sync_playwright() as p:
    ud='/tmp/pw_c3';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('C '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(12000);ev=pg.evaluate
    ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    st=lambda:ev("({V,EAT,open:CIS.open&&CIS.open.slice(0,14),v:CIS.v,sec:CIS.sec,qv:!!document.querySelector('#qvw.on'),pos:NB.pos,mta:MTA})")
    ev("go('mt')");pg.wait_for_timeout(300);ev("EAT='chap';R()");pg.wait_for_timeout(500);print('chap tab',st())
    i=ev("CIS.D.rows.findIndex(r=>r.items.some(x=>x.status=='wrong'))");ev(f"CIU.open({i})");pg.wait_for_timeout(300);print('detail',st())
    ev("CIS.sec='qs';R()");pg.wait_for_timeout(400)
    pg.click("text=Incorrect >> xpath=.. >> css=button.ci-btn >> nth=0") if False else pg.evaluate("document.querySelector('.ci details[open] button.ci-btn').click()")
    pg.wait_for_timeout(600);print('viewer',st());pg.screenshot(path='/tmp/t/v_open.png')
    print('title',ev("document.querySelector('.qv-title').innerText.replace(/\\n/g,' | ')"))
    ev("QPn(1)");pg.wait_for_timeout(200);print('next ok',ev("QP.idx"))
    # back #1 closes viewer only
    ev("history.back()");pg.wait_for_timeout(700);print('back1 (viewer closes, stays on chapter)',st())
    ev("history.back()");pg.wait_for_timeout(700);print('back2 (detail -> list)',st())
    ev("history.back()");pg.wait_for_timeout(700);print('back3 (previous screen)',st())
    ev("history.back()");pg.wait_for_timeout(700);print('back4',st(),'exitArmed',ev("NB.exitArmed"))
    # manual (native) mode walk
    ev("NB.manual=true;go('mt');EAT='chap';R()");pg.wait_for_timeout(300)
    j=ev("CIS.D.rows.findIndex(r=>r.items.some(x=>x.status=='wrong'))");ev(f"CIU.open({j});CIS.sec='qs';R()");pg.wait_for_timeout(300)
    ev("document.querySelector('.ci details[open] button.ci-btn').click()");pg.wait_for_timeout(400)
    r=[st()['qv']]
    for _ in range(4):
        res=ev("NB.goBack()");pg.wait_for_timeout(400);s=st();r.append((res,s['V'],s['EAT'],s['v'],bool(s['open']),s['qv']))
    print('native walk',r)
    print('errs',errs[:3]);ctx.close()
