from common import *
import shutil
INIT="(()=>{const r=Date.now.bind(Date);window.__off=0;Date.now=()=>r()+window.__off})();"
meta=json.load(open('/home/claude/work/src/nexora-jee/tools/meta_jan22s1.json'))['questions']
def run():
  with sync_playwright() as p:
    shutil.rmtree('/tmp/pw9',ignore_errors=True)
    ctx=p.chromium.launch_persistent_context('/tmp/pw9',viewport={'width':1180,'height':820},accept_downloads=True)
    ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)));pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(NEW);pg.wait_for_timeout(1500);ev=pg.evaluate
    ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev("go('mt')");t=ev("document.body.innerText");print('test centre lists paper:', 'JEE Main 2025' in t, '| Start exam btn:', 'Start exam' in t)
    # ---- start exam
    ev("mtStart('jan22s1','exam')");pg.wait_for_timeout(600)
    print('exam overlay visible:',ev("getComputedStyle(document.getElementById('exam')).display"),'| app chrome hidden:',ev("getComputedStyle(document.getElementById('nv')).display"))
    print('header tabs:',ev("[...document.querySelectorAll('.xtab')].map(b=>b.textContent)"),'timer',ev("document.getElementById('xtm').textContent"))
    print('first question',ev("X.cur"),'image loaded:',ev("(()=>{const i=document.querySelector('.xqi');return !!i&&i.complete&&i.naturalWidth>500})()"))
    pg.screenshot(path='/tmp/exam_tablet.png')
    # --- UI interactions (real clicks)
    pg.locator('.xopt').nth(1).click();print('selected tmp:',ev("X.tmp"),'(unsaved) saved ans:',ev("X.qs[X.cur].ans"))
    pg.locator('#exam button').filter(has_text='SAVE & NEXT').first.click();print('after Save&Next -> cur',ev("X.cur"),'q1 ans',ev("X.qs[26].ans"),'status',ev("xst(X.qs[26])"),'| q2 status',ev("xst(X.qs[27])"))
    pg.locator('.xopt').nth(2).click();pg.locator('#exam button').filter(has_text='SAVE & MARK FOR REVIEW').first.click();print('save&mark: q2 status (4=answered+marked):',ev("xst(X.qs[27])"),'cur',ev("X.cur"))
    pg.locator('#exam button').filter(has_text='MARK FOR REVIEW & NEXT').first.click();print('mark&next on q3: status',ev("xst(X.qs[28])"),'(3=marked)')
    pg.locator('.xopt').nth(0).click();pg.locator('#exam button').filter(has_text='<< BACK').first.click();print('back w/o save discards: q3 ans',ev("X.qs[28].ans"),'cur',ev("X.cur"))
    pg.locator('.xopt').nth(0).click();pg.locator('#exam button').filter(has_text='CLEAR RESPONSE').first.click();print('clear: q2 ans',ev("X.qs[27].ans"),'status',ev("xst(X.qs[27])"))
    pg.locator('.xgrid .xpn.s0').first.click();print('palette jump ->',ev("X.cur"))
    pg.locator('#exam button').filter(has_text='PHYSICS').first.click();print('subject tab Physics -> cur',ev("X.cur"),'palette shows',ev("document.querySelectorAll('.xgrid .xpn').length"),'q')
    pg.locator('#exam button').filter(has_text='CHEMISTRY').first.click();print('Chemistry first q',ev("X.cur"))
    # numeric question via keypad
    ev("xMove(71)");
    for k in ['6','9','.','-']: pg.locator('.xkp button',has_text=k).first.click() if k not in '.-' else pg.locator('.xkp button').filter(has_text=k).first.click()
    print('keypad display:',ev("document.querySelector('.xdisp').textContent"))
    pg.locator('.xkp button',has_text='Backspace').click();pg.locator('.xkp button',has_text='Backspace').click();pg.locator('.xkp button',has_text='Clear').click();print('after bs bs clear:',ev("X.tmp"))
    for k in ['7','2']: pg.locator('.xkp button').filter(has_text=k).first.click()
    pg.locator('#exam button').filter(has_text='SAVE & NEXT').first.click();print('numeric saved:',ev("X.qs[71].ans"))
    pg.locator('#exam button').filter(has_text='Instructions').first.click();print('instructions modal:',ev("!!document.querySelector('.xmb ol')"));pg.locator('#exam button').filter(has_text='Close').first.click()
    pg.locator('#exam button').filter(has_text='Question Paper').first.click();print('paper modal shows questions:',ev("document.querySelectorAll('.xmb img').length"));pg.locator('#exam button').filter(has_text='Close').first.click()
    pg.locator('.xz button').nth(1).click();print('zoom ->',ev("X.z"))
    pg.locator('.xtog').click();print('palette toggled hidden:',ev("!X.pal"));pg.locator('.xtog').click()
    pg.locator('#exam button.xg').filter(has_text='SUBMIT').first.click();print('submit summary rows:',ev("document.querySelectorAll('.xmb tr').length"));pg.screenshot(path='/tmp/exam_submit.png');pg.locator('#exam button').filter(has_text='No, go back').first.click()
    print('exam still active:',ev("!!X"))
    # ---- scripted full attempt with controlled times
    ev("X=null;S.mtx={};xClose()");ev("mtStart('jan22s1','exam')");pg.wait_for_timeout(200)
    exp=0;pat={};
    for n in range(1,76):
        m=meta[str(n)];ty=m['ty'];a=m['a']
        if n%5==0: pat[n]='un'
        elif n%4==0: pat[n]='wrong'
        else: pat[n]='ok'
        t=(250 if n in (9,33,60) else 15 if n%4==0 else 70)*1000
        ev(f"window.__off+= {t};xMove({n})")
        if pat[n]=='un': 
            ev("xSaveNext()") if False else None; continue
        if ty=='mcq': ans=a if pat[n]=='ok' else (a%4)+1; ev(f"X.tmp={ans};xSaveNext()")
        else: ans=a if pat[n]=='ok' else a+3; ev(f"X.tmp='{ans}';xSaveNext()")
        exp+= 4 if pat[n]=='ok' else -1
    ev("window.__off+=300000")
    print('expected score',exp)
    pg.locator('#exam button.xg').filter(has_text='SUBMIT').first.click();pg.locator('#exam button').filter(has_text='Yes, submit').first.click();pg.wait_for_timeout(600)
    a=ev("S.mt[S.mt.length-1]");print('RECORDED score',a['score'],'/',a['max'],'cor',a['cor'],'inc',a['inc'],'un',a['un'],'| MATCHES EXPECTED:',a['score']==exp)
    print('view',ev("V"),'exam closed:',ev("getComputedStyle(document.getElementById('exam')).display"))
    tq=ev("Object.fromEntries([9,33,60,4].map(n=>[n,Math.round(S.mt[S.mt.length-1].qs[n].t/1000)]))");print('recorded per-question seconds (expect ~250,250,250,~15):',tq)
    # ---- analysis tabs
    for tab in ['ov','time','chap','ques','ins','cmp']:
        ev(f"MTAT='{tab}';R()");L=len(ev("document.getElementById('m').innerText"));print('tab',tab,'text len',L)
    ev("MTAT='ov';R()");pg.screenshot(path='/tmp/ana_ov.png',full_page=True)
    ev("MTAT='time';R()");pg.screenshot(path='/tmp/ana_time.png',full_page=True)
    ev("MTAT='ins';R()");print('insights:',ev("[...document.querySelectorAll('#m .g')].slice(1,9).map(e=>e.innerText.slice(0,150))"))
    ev("MTAT='chap';R()");print('chapters (top):',ev("[...document.querySelectorAll('#m table tr')].slice(1,5).map(r=>r.innerText.replace(/\\n/g,' | '))"))
    # vault integration
    print('vault entries from mock:',ev("Object.keys(S.mv).filter(k=>k.startsWith('MT:')).length"),'qById works:',ev("(()=>{const k=Object.keys(S.mv).find(k=>k.startsWith('MT:'));const q=qById(k);return !!q&&q.q.includes('img')})()"))
    # classify mistake from analysis
    ev("MTAT='ques';MTQF='wrong';R()");pg.get_by_text('Silly Mistake').first.first.click();print('mistake categorised:',ev("Object.values(S.mv).filter(v=>v.cat=='silly').length"))
    # ---- retest
    ev("mtRetest(S.mt[S.mt.length-1].id,'all')");print('retest created:',ev("S.mtl.map(x=>x.name+' / '+(x.refs||x.qn).length)"))
    rid=ev("S.mtl[0].id");d=ev(f"(()=>{{const t=mtGet('{rid}');return {{n:t.questions.length,dur:t.duration,on:t.questions.slice(0,3).map(q=>q.on),root:t.root}}}})()");print('retest def',d,'| expected', 75-ev("S.mt[0].cor"))
    ev("go('mt')");print('retest card shown nested:','Retest 1' in ev("document.body.innerText"))
    ev(f"mtStart('{rid}','practice')");pg.wait_for_timeout(300)
    n=ev("xOrder().length")
    for q in range(n):
        qq=ev("xQ(X.cur)");ans=qq['a'];ev(f"X.tmp={json.dumps(str(ans) if qq['ty']=='num' else ans)};xSaveNext()")
    pg.locator('#exam button.xg').filter(has_text='SUBMIT').first.click();pg.locator('#exam button').filter(has_text='Yes, submit').first.click();pg.wait_for_timeout(500)
    b=ev("S.mt[S.mt.length-1]");print('retest attempt score',b['score'],'/',b['max'],'cor',b['cor'],'of',n)
    ev("MTAT='cmp';R()");print('compare tab ok:',len(ev("document.getElementById('m').innerText"))>100)
    # ---- pause (practice) + time freeze
    ev("go('mt');mtStart('jan22s1','practice')");pg.wait_for_timeout(200);t0=ev("X.qs[X.cur].t");ev("xPause()");ev("window.__off+=60000");ev("xTick()");pg.wait_for_timeout(300);ev("xPause()");t1=ev("X.qs[X.cur].t");print('paused 60s -> question time grew by (ms):',t1-t0,'| end extended: ',ev("X.pa>=59000"))
    # ---- resume after reload
    ev("X.tmp=2;xSaveNext();window.__off+=5000")
    sv=ev("(()=>{save();flush&&flush();return {ans:S.mtx.qs[26].ans,cur:S.mtx.cur}})()");pg.wait_for_timeout(700)
    pg.reload();pg.wait_for_timeout(1500);ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    print('after reload: exam in progress:',ev("mtResume()"),'banner on home:',('Mock exam in progress' in ev("(go('home'),document.body.innerText)")))
    ev("mtContinue()");pg.wait_for_timeout(300);print('resumed cur',ev("X.cur"),'saved ans preserved',ev("X.qs[26].ans"),'timer',ev("document.getElementById('xtm').textContent"))
    # ---- auto-submit at time up
    ev("window.__off+=3*3600*1000");pg.wait_for_timeout(1200);print('auto-submitted at time-up:',ev("!X&&S.mt[S.mt.length-1].auto"),'view',ev("V"),'| used<=alloc',ev("S.mt[S.mt.length-1].used<=S.mt[S.mt.length-1].alloc"))
    print('ERRORS',errs[:8]);ctx.close()
run()
