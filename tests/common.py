import json,shutil
from playwright.sync_api import sync_playwright
NEW='file:///home/claude/work/src/nexora-jee/www/index.html'
def boot(p,fresh=True,vw=390,vh=844,ud='/tmp/pw2'):
    if fresh: shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':vw,'height':vh},accept_downloads=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(NEW); pg.wait_for_timeout(1200)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    return ctx,pg,errs
def answer_all(pg,maxq=60,sure=2,pick=0):
    n=0
    for k in range(maxq):
        t=pg.evaluate("document.querySelector('#m').innerText")
        if 'Session complete' in t or 'Session report' in t or pg.evaluate("V")!='arena': break
        try:
            if pg.locator('#m .opt').count()==0: raise Exception('noopt')
            pg.locator('#m .opt').nth(pick).click(timeout=1500)
            if pg.locator('.conf .opt').count(): pg.locator('.conf .opt').nth(sure).click(timeout=1500)
            pg.locator('#m .btn').filter(has_text='Check').first.click(timeout=1500)
            pg.wait_for_timeout(60)
            nb=pg.locator('#m .btn').filter(has_text='Next').or_(pg.locator('#m .btn').filter(has_text='Finish')).first
            nb.click(timeout=1500); n+=1
        except Exception as e:
            print('answer loop stop',k,str(e)[:100]); print(pg.evaluate("document.querySelector('#m').innerText.slice(0,300)")); break
    return n

def answer_one(pg,correct=True,conf=2):
    q=pg.evaluate("(()=>{const q=A.l[A.i];return {ty:q.ty,a:q.a,n:(q.o||[]).length,id:q.id}})()")
    if q['ty']=='mcq':
        idx=q['a'] if correct else (q['a']+1)%q['n']
        # options are permuted; click the one whose text matches
        txt=pg.evaluate(f"A.l[A.i].o[{idx}]")
        pg.locator('#m .opt').filter(has_text=str(txt)).first.click()
    elif q['ty']=='multi':
        idxs=q['a'] if correct else [i for i in range(q['n']) if i not in q['a']][:1] or [0]
        for i in idxs:
            txt=pg.evaluate(f"A.l[A.i].o[{i}]"); pg.locator('#m .opt').filter(has_text=str(txt)).first.click()
    elif q['ty']=='num':
        pg.locator('#m input').first.fill(str(q['a'] if correct else q['a']+7))
    else:
        pg.locator('#m textarea,#m input').first.fill(str(q['a'] if correct else 'zzz'))
    if pg.locator('.conf .opt').count(): pg.locator('.conf .opt').nth(conf).click()
    pg.locator('#m .btn').filter(has_text='Check').first.click(); pg.wait_for_timeout(80)
    return q['id']
def next_q(pg):
    pg.locator('#m .btn').filter(has_text='Next').or_(pg.locator('#m .btn').filter(has_text='Finish')).first.click(timeout=2000); pg.wait_for_timeout(60)
