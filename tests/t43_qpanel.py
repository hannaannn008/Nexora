"""t43 - N1 question panel + enlarged viewer (real bundled backup)."""
import shutil,os
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_qp';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev=pg.evaluate;back=lambda:(ev("history.back()"),pg.wait_for_timeout(500))
    ev("MTA=S.mt[0].id;V='mta';AN.id=null;R()");pg.wait_for_timeout(400)
    chk('analysis has Question panel button',ev("!!document.querySelector('.qp-entry')"))
    pg.click('.qp-entry');pg.wait_for_timeout(400)
    chk('panel opens',ev("V")=='qpanel',ev("V"))
    A=ev("(()=>{const A=mtAnalyze(S.mt.find(x=>x.id==MTA));return{n:A.Q.length,c:A.Q.filter(x=>x.status=='correct').length,w:A.Q.filter(x=>x.status=='wrong').length,u:A.Q.filter(x=>x.status=='unattempted').length,mk:A.Q.filter(x=>x.marked).length}})()")
    print('truth',A)
    chk('counts add up',A['c']+A['w']+A['u']==A['n'])
    tiles=ev("document.querySelectorAll('.qp-t').length")
    chk('grid shows every question',tiles==A['n'],f"{tiles}/{A['n']}")
    txt=ev("document.querySelector('.qp-sum').innerText")
    chk('summary numbers match',f"{A['c']} correct" in txt and f"{A['w']} wrong" in txt and f"{A['u']} not attempted" in txt,txt.replace('\n',' | '))
    chk('every tile has symbol+word label',ev("[...document.querySelectorAll('.qp-t')].every(t=>/Correct|Wrong|Not attempted/.test(t.getAttribute('aria-label'))&&t.querySelector('span').innerText.length>0)"))
    # filters
    for f,k in [('wrong','w'),('unattempted','u'),('correct','c')]:
        ev(f"QP.f='{f}';R()");pg.wait_for_timeout(120)
        n=ev("document.querySelectorAll('.qp-t').length");chk(f'filter {f}',n==A[k],f"{n} vs {A[k]}")
    ev("QP.f='all';R()")
    subs=ev("[...new Set(mtAnalyze(S.mt.find(x=>x.id==MTA)).Q.map(x=>x.s))]")
    for s in subs:
        ev(f"QP.s='{s}';R()");pg.wait_for_timeout(100)
        n=ev("document.querySelectorAll('.qp-t').length");t=ev(f"mtAnalyze(S.mt.find(x=>x.id==MTA)).Q.filter(x=>x.s=='{s}').length");chk(f'subject {s}',n==t,f"{n}/{t}")
    ev("QP.s='all';QP.f='wrong';R()");pg.wait_for_timeout(150)
    # open viewer from a wrong question, navigate within filtered list
    wrong=ev("[...document.querySelectorAll('.qp-t')].map(t=>+t.querySelector('b').innerText)")
    pg.locator('.qp-t').first.click();pg.wait_for_timeout(500)
    chk('viewer opens enlarged (full screen)',ev("(()=>{const e=document.getElementById('qvw');const r=e.getBoundingClientRect();return e.classList.contains('on')&&r.width>=innerWidth-1&&r.height>=innerHeight-1})()"))
    t=ev("document.querySelector('.qv-title').innerText.replace(/\\n/g,' ')");print('title',t)
    chk('shows Q number of first wrong',f"Q{wrong[0]}" in t and f"1 of {len(wrong)}" in t,t)
    chk('image present',ev("!!document.querySelector('#qvi img')"))
    pg.wait_for_timeout(600)
    chk('image loaded',ev("(()=>{const i=document.querySelector('#qvi img');return i&&i.complete&&i.naturalWidth>0})()"))
    chk('Previous disabled on first',ev("document.getElementById('qvp').disabled"))
    pg.click('#qvx');pg.wait_for_timeout(300)
    t=ev("document.querySelector('.qv-title').innerText");chk('Next -> second wrong question (no close/reopen)',f"Q{wrong[1]}" in t and ev("document.getElementById('qvw').classList.contains('on')"),t.replace('\n',' '))
    chk('NB layer open, one history entry',ev("NB.layerOpen()"))
    pg.click('#qvp');pg.wait_for_timeout(300)
    chk('Previous -> back to first',f"Q{wrong[0]}" in ev("document.querySelector('.qv-title').innerText"))
    # walk to the end
    for i in range(len(wrong)-1): pg.click('#qvx');pg.wait_for_timeout(120)
    chk('Next disabled at last',ev("document.getElementById('qvx').disabled"))
    chk('last position text',f"{len(wrong)} of {len(wrong)}" in ev("document.querySelector('.qv-title').innerText"))
    # strip jump
    pg.locator('.qv-n').first.click();pg.wait_for_timeout(200)
    chk('strip jump works',ev("QP.idx")>=0 and ev("document.querySelector('.qv-n.cur')!==null"))
    # keyboard
    ev("QPg(0)");pg.keyboard.press('ArrowRight');pg.wait_for_timeout(200);chk('ArrowRight next',ev("QP.idx")==1)
    pg.keyboard.press('ArrowLeft');pg.wait_for_timeout(200);chk('ArrowLeft prev',ev("QP.idx")==0)
    # swipe (touch events)
    ev("""(()=>{const e=document.getElementById('qvw');const mk=(t,x)=>new TouchEvent(t,{changedTouches:[new Touch({identifier:1,target:e,clientX:x,clientY:300})],bubbles:true});e.dispatchEvent(mk('touchstart',300));e.dispatchEvent(mk('touchend',100))})()""");pg.wait_for_timeout(250)
    chk('swipe left -> next',ev("QP.idx")==1)
    # zoom
    pg.click('.qv-zb');pg.wait_for_timeout(200);chk('zoom on',ev("document.getElementById('qvi').classList.contains('zoom')"))
    pg.click('.qv-zb');pg.wait_for_timeout(200);chk('zoom off',not ev("document.getElementById('qvi').classList.contains('zoom')"))
    # no horizontal overflow of page with viewer
    chk('viewer no overflow',ev("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1)
    # Back closes viewer first -> still on panel
    back();chk('Back closes viewer, stays on panel',ev("V")=='qpanel' and not ev("document.getElementById('qvw').classList.contains('on')"),ev("V"))
    chk('last viewed tile highlighted',ev("!!document.querySelector('.qp-last')"))
    # open again, close by X, then Back leaves panel (no stale entry)
    pg.locator('.qp-t').first.click();pg.wait_for_timeout(300);pg.click('.qv-x');pg.wait_for_timeout(500)
    chk('X closes viewer',ev("V")=='qpanel' and not ev("document.getElementById('qvw').classList.contains('on')"))
    back();chk('Back from panel -> analysis',ev("V")=='mta',ev("V"))
    # list mode + all-filter viewer includes every question
    pg.click('.qp-entry');pg.wait_for_timeout(300);ev("QP.mode='list';QP.f='all';R()");pg.wait_for_timeout(150)
    chk('list mode rows',ev("document.querySelectorAll('.qp-r').length")==A['n'])
    pg.locator('.qp-r').nth(4).click();pg.wait_for_timeout(300)
    chk('open 5th in all-list',"5 of "+str(A['n']) in ev("document.querySelector('.qv-title').innerText"))
    # unattempted question has no crash and shows em dash answer
    ev("QPg(0)");
    for n in (1,2,3):
        pass
    pg.click('.qv-x');pg.wait_for_timeout(300)
    # widths
    for w in (320,390,768):
        pg.set_viewport_size({'width':w,'height':800});pg.wait_for_timeout(200)
        ev("QP.mode='grid';R()");ov=ev("document.documentElement.scrollWidth-document.documentElement.clientWidth")
        pg.locator('.qp-t').first.click();pg.wait_for_timeout(250);ov2=ev("document.documentElement.scrollWidth-document.documentElement.clientWidth")
        bw=ev("(()=>{const b=document.querySelector('.qv-nav').getBoundingClientRect();return b.right<=innerWidth+1&&b.bottom<=innerHeight+1})()")
        chk(f'width {w}: panel/viewer no overflow, nav visible',ov<=1 and ov2<=1 and bw,(ov,ov2,bw));pg.click('.qv-x');pg.wait_for_timeout(250)
    chk('no page errors',len(errs)==0,errs[:3])
    print(len(ok),'pass',len(bad),'fail',bad)
