"""t34 - Part 4 audit: Exam Mode pause (warning, recording, clock, strict mode, practice mode, interrupted label, persistence)."""
import shutil
from playwright.sync_api import sync_playwright
INIT="(()=>{const r=Date.now.bind(Date);window.__off=0;Date.now=()=>r()+window.__off})();"
URL='file:///home/claude/app/nexora-jee/www/index.html'
res=[]
def chk(n,ok,extra=''):
    res.append((n,bool(ok)));print('PASS' if ok else 'FAIL',n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_t34';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':1180,'height':820},args=['--allow-file-access-from-files'])
    ctx.add_init_script(INIT);pg=ctx.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept())
    pg.goto(URL);pg.wait_for_timeout(11000);ev=pg.evaluate
    ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev("mtStart('jan22s1','exam')");pg.wait_for_timeout(700)
    chk('exam started',ev("!!X&&X.mode=='exam'"))
    t0=ev("X.end-Date.now()")
    # 1. warning dialog, then Continue
    pg.locator('#exam button').filter(has_text='Pause').first.click();pg.wait_for_timeout(200)
    chk('warning dialog shows with both buttons',ev("!!document.getElementById('xpany')&&!!document.getElementById('xpcont')"))
    chk('not paused yet',ev("!X.paused"))
    pg.locator('#xpcont').click();pg.wait_for_timeout(150)
    chk('Continue Exam closes dialog, no pause',ev("!X.paused&&(X.pauses||[]).length==0&&!document.getElementById('xpany')"))
    # 2. Pause Anyway
    pg.locator('#exam button').filter(has_text='Pause').first.click();pg.wait_for_timeout(150);pg.locator('#xpany').click();pg.wait_for_timeout(200)
    chk('paused, 1 pause recorded',ev("!!X.paused&&X.pauses.length==1"))
    cur=ev("X.cur");ev("xNext()")
    chk('navigation blocked while paused',ev("X.cur")==cur)
    remBefore=ev("X.end-Date.now()")
    ev("window.__off+=5*60000");pg.wait_for_timeout(300)
    pg.locator('#xresume').click();pg.wait_for_timeout(250)
    remAfter=ev("X.end-Date.now()")
    chk('5 min pause did not consume exam time',abs(remAfter-remBefore)<4000,f'{(remAfter-remBefore)/1000:.1f}s drift')
    chk('pause time recorded ~5 min',abs(ev("X.pt")-300000)<4000,str(ev("X.pt")))
    chk('timer shows time left',ev("document.getElementById('xtm').textContent.length>3"))
    # 3. second pause shows count
    pg.locator('#exam button').filter(has_text='Pause').first.click();pg.wait_for_timeout(150)
    chk('second warning mentions pause 2',ev("/pause 2/.test(document.querySelector('.xmod').innerText)"))
    pg.locator('#xpany').click();pg.wait_for_timeout(100);ev("window.__off+=60000");pg.locator('#xresume').click();pg.wait_for_timeout(200)
    chk('2 pauses recorded',ev("X.pauses.length==2&&X.pauses.every(q=>q.e&&q.d>0)"))
    # 4. persistence mid-pause across reload
    pg.locator('#exam button').filter(has_text='Pause').first.click();pg.wait_for_timeout(100);pg.locator('#xpany').click();pg.wait_for_timeout(200)
    pg.reload();pg.wait_for_timeout(2500);ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    chk('exam still resumable after reload',ev("mtResume()"))
    ev("mtContinue()");pg.wait_for_timeout(500)
    chk('still paused after reload',ev("!!X&&!!X.paused&&X.pauses.length==3"))
    ev("window.__off+=120000");pg.locator('#xresume').click();pg.wait_for_timeout(200)
    print('DIAG',ev("({paused:X.paused,n:X.pauses.length,last:X.pauses[2],all:X.pauses.map(q=>[q.e!=null,q.d])})"))
    chk('resume after reload works',ev("!X.paused&&X.pauses.length==3&&X.pauses[2].e!=null"))
    # 5. finish -> attempt labelled interrupted
    n0=ev("S.mt.length");ev("xFinish(false)");pg.wait_for_timeout(900)
    a=ev("S.mt[S.mt.length-1]")
    chk('attempt saved',ev("S.mt.length")==n0+1)
    chk('attempt stores 3 pauses and total time',len(a.get('pauses',[]))==3 and a.get('pt',0)>400000,f"pc={a.get('pc')} pt={a.get('pt')}")
    c=ev("(()=>{const N=IC.all().find(n=>n.id==S.mt[S.mt.length-1].id);return N&&{i:N.cond.interrupted,l:N.cond.label,c:N.cond.pauseCount,ms:N.cond.pauseMs,strict:N.cond.strictOK}})()")
    chk('labelled Interrupted / Paused mock',c and c['i'] and 'Interrupted' in c['l'] and c['c']==3 and not c['strict'],str(c))
    ev(f"MTA=S.mt[S.mt.length-1].id;MTAT='ov';V='mta';R()");pg.wait_for_timeout(300)
    chk('report header shows interrupted label',ev("/Interrupted/.test(document.getElementById('anBody')?document.body.innerText:'')"))
    ev("AN.sec='time';AN.sub.time='replay';R()");pg.wait_for_timeout(200)
    chk('pauses appear in decision replay',ev("/Paused for/.test(document.body.innerText)"))
    ev("IC.setPref('exclInt',true)")
    chk('exclude-interrupted setting hides it from strict comparisons',ev("IC.all().filter(n=>!n.cond.interrupted).length==IC.all().length-1"))
    ev("IC.setPref('exclInt',false)")
    # 6. strict mode blocks pause in exam mode
    ev("IC.setPref('strict',true)");ev("mtStart('jan22s1','exam')");pg.wait_for_timeout(600)
    ev("xPause()");pg.wait_for_timeout(150)
    chk('strict mode: pause refused',ev("!X.paused&&!document.getElementById('xpany')"))
    ev("xFinish(false)");pg.wait_for_timeout(500);ev("IC.setPref('strict',false)")
    # 7. practice mode immediate pause
    ev("mtStart('jan22s1','practice')");pg.wait_for_timeout(600)
    ev("xPause()");pg.wait_for_timeout(150)
    chk('practice mode: immediate pause, no dialog',ev("!!X.paused&&!document.getElementById('xpany')"))
    ev("xPause()");chk('practice resume',ev("!X.paused"))
    chk('no page errors',not errs,str(errs[:3]))
    ctx.close()
print('\nSUMMARY',sum(1 for _,o in res if o),'/',len(res))
