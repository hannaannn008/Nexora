"""t21 — Part 1 items that were untested: export (+key-leak), filters, Decision Replay filters, confirm-cause,
exclude-interrupted toggle, legacy deep links, all themes."""
from common2 import *
import re
res=[]
def rec(name,ok,info=''):
    res.append((name,ok,info)); print(('PASS ' if ok else 'FAIL ')+name+(' — '+str(info) if info else ''))
SECRET_G='AQ.FAKE-GEMINI-KEY-1234567890abcdef'; SECRET_Q='gsk_FAKEGROQKEY9876543210zyx'
with sync_playwright() as p:
    ctx,pg,errs=boot(p,vw=390,vh=844)
    pg.evaluate("localStorage.setItem('jmr_gk','%s');localStorage.setItem('jmr_qk','%s')"%(SECRET_G,SECRET_Q))
    pg.evaluate("FX.seedAttempts(%s)"%json.dumps(STD))
    pg.evaluate("S.set.secretProbe='PRIVATE-SETTING-PROBE';save()")
    pg.evaluate("MTA=S.mt[3].id;MTAT='ov';V='mta';R()"); pg.wait_for_timeout(300)
    # ---- 1. EXPORT
    for kind,label in [('html','Readable report'),('json','Structured')]:
        pg.evaluate("AN.exp=false;R()")
        pg.locator('button:has-text("Export report")').first.click()
        pg.wait_for_timeout(150)
        with pg.expect_download(timeout=8000) as d:
            pg.locator(f'button:has-text("{label}")').first.click()
        dl=d.value; path='/tmp/exp_'+kind; dl.save_as(path); txt=open(path,encoding='utf8').read()
        leak=[s for s in (SECRET_G,SECRET_Q,'PRIVATE-SETTING-PROBE','jmr_gk','jmr_qk') if s in txt]
        rec(f'export {kind}: downloads ({dl.suggested_filename}, {len(txt)} B)',len(txt)>2000)
        rec(f'export {kind}: no keys/settings leaked',not leak,leak)
        if kind=='json':
            try: j=json.loads(txt); rec('export json: valid + has sections',all(k in j for k in('summary','subjects','methods','mistakes','validation')),list(j)[:6])
            except Exception as e: rec('export json: valid',False,e)
        else: rec('export html: well-formed doc',txt.lstrip().lower().startswith('<!doctype html') and txt.rstrip().endswith('</html>'))
        rec(f'export {kind}: status message shown',pg.evaluate("/Report saved|ready to share/.test(document.querySelector('#m').innerText)"))
    # cancel button closes export panel
    pg.locator('button:has-text("Export report")').first.click(); pg.wait_for_timeout(100)
    pg.locator('.an-exp button:has-text("Cancel")').first.click(); pg.wait_for_timeout(100)
    rec('export: Cancel closes panel',pg.evaluate("!document.querySelector('.an-exp')"))
    # ---- 2. FILTERS (every filter box in every subsection)
    secs=pg.evaluate("AN_SECS.map(s=>[s.id,s.subs.map(x=>x[0])])"); nf=0; badf=[]
    for sid,subs in secs:
        for sk in subs:
            pg.evaluate(f"AN.sec='{sid}';AN.sub['{sid}']='{sk}';R()"); pg.wait_for_timeout(40)
            for i in range(pg.locator('.an-filter input').count()):
                inp=pg.locator('.an-filter input').nth(i); nf+=1
                m=re.search(r"anFilt\(this,'([^']+)'\)",inp.get_attribute('oninput') or ''); sel=m.group(1) if m else None
                tot=pg.evaluate(f"document.querySelectorAll({json.dumps(sel)}).length")
                inp.fill('zzzqqq-nomatch'); shown_none=pg.evaluate(f"[...document.querySelectorAll({json.dumps(sel)})].filter(e=>e.style.display!='none').length")
                inp.fill(''); shown_all=pg.evaluate(f"[...document.querySelectorAll({json.dumps(sel)})].filter(e=>e.style.display!='none').length")
                if tot and (shown_none!=0 or shown_all!=tot): badf.append((sid,sk,sel,tot,shown_none,shown_all))
    rec(f'filters: {nf} filter boxes behave (no-match hides, clear restores)',nf>0 and not badf,badf[:3] or f'{nf} tested')
    # ---- 3. DECISION REPLAY filters
    pg.evaluate("AN.sec='time';AN.sub['time']='replay';R()"); pg.wait_for_timeout(150)
    txt0=pg.evaluate("document.querySelectorAll('.an-ev').length"); hdr0=pg.evaluate("(document.querySelector('.an-replay')?.previousElementSibling?.innerText)||''")
    rec('replay: renders events',txt0>0,txt0)
    subj=pg.evaluate("[...document.querySelectorAll('.an-filters select')][0].options[1].value")
    pg.locator('.an-filters select').nth(0).select_option(subj); pg.wait_for_timeout(120)
    n_s=pg.evaluate("document.querySelectorAll('.an-ev').length"); cnt=pg.evaluate("document.body.innerText.match(/(\\d+) event\\(s\\)/)?.[1]")
    rec('replay: subject filter narrows',n_s<=txt0 and n_s>0,f'{txt0}->{n_s}')
    pg.locator('.an-filters select').nth(0).select_option(''); pg.wait_for_timeout(100)
    pg.locator('.an-filters input[type=number]').fill('5'); pg.locator('.an-filters input[type=number]').dispatch_event('change'); pg.wait_for_timeout(120)
    n_q=pg.evaluate("document.querySelectorAll('.an-ev').length"); onlyq=pg.evaluate("[...document.querySelectorAll('.an-ev')].every(e=>/Q\\s?5\\b|question 5\\b/i.test(e.innerText))")
    rec('replay: question # filter',0<n_q<txt0 and onlyq,f'{n_q} events; all mention Q5={onlyq}')
    pg.locator('.an-filters input[type=number]').fill(''); pg.locator('.an-filters input[type=number]').dispatch_event('change'); pg.wait_for_timeout(100)
    kinds={'visit':'👁','answer':'✍','switch':'🔀','mark':'⚑','change':'↺','pause':'⏸','clear':'⌫'}
    for k,icn in kinds.items():
        pg.locator('.an-filters select').nth(1).select_option(k); pg.wait_for_timeout(80)
        evs=pg.evaluate("[...document.querySelectorAll('.an-ev')].map(e=>e.innerText)"); empty=pg.evaluate("/No events match/.test(document.body.innerText)")
        ok=(all(icn in e for e in evs) if evs else empty)
        rec(f'replay: event filter "{k}"',ok,f'{len(evs)} events')
    pg.locator('.an-filters select').nth(1).select_option('all'); pg.wait_for_timeout(80)
    pg.locator('.an-filters input[type=number]').fill('99999'); pg.locator('.an-filters input[type=number]').dispatch_event('change'); pg.wait_for_timeout(100)
    rec('replay: impossible question shows empty state',pg.evaluate("/No events match/.test(document.body.innerText)"))
    pg.locator('.an-filters input[type=number]').fill(''); pg.locator('.an-filters input[type=number]').dispatch_event('change')
    # ---- 4. CONFIRM CAUSE
    pg.evaluate("AN.sec='mist';AN.sub['mist']='cls';R()"); pg.wait_for_timeout(150)
    sels=pg.locator('select[aria-label^="Confirm cause"]'); n0=sels.count()
    rec('confirm-cause: dropdowns present',n0>0,n0)
    if n0:
        opt=pg.evaluate("document.querySelector('select[aria-label^=\"Confirm cause\"]').options[3].value")
        pg.locator('select[aria-label^="Confirm cause"]').first.select_option(opt); pg.wait_for_timeout(150)
        rec('confirm-cause: saved + confirmed pill',pg.locator('.ic-confirmed').count()>=1 and pg.evaluate("/saved as confirmed/.test(document.querySelector('#m').innerText)"))
        pg.reload(); pg.wait_for_timeout(1500)
        pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
        pg.evaluate("MTA=S.mt[3].id;MTAT='ov';V='mta';AN.sec='mist';AN.sub['mist']='cls';R()"); pg.wait_for_timeout(200)
        rec('confirm-cause: persists after reload',pg.locator('.ic-confirmed').count()>=1)
        pg.locator('button[aria-label^="Clear confirmed cause"]').first.click(); pg.wait_for_timeout(150)
        rec('confirm-cause: Clear works',pg.locator('.ic-confirmed').count()==0 and pg.locator('select[aria-label^="Confirm cause"]').count()>=n0)
    # ---- 5. EXCLUDE-INTERRUPTED
    pg.evaluate("""(()=>{const a=S.mt[1];a.pauses=[{s:a.ts-9e5,e:a.ts-6e5,d:3e5}];a.pc=1;a.pt=3e5;IC.bust();save()})()""")
    cnt=lambda:pg.evaluate("(()=>{const h=anHistSet();return [h.all.length,h.L.length]})()")
    pg.evaluate("IC.setPref('exclInt',false)"); a=cnt()
    pg.evaluate("IC.setPref('exclInt',true)"); b=cnt()
    rec('exclude-interrupted: engine drops paused mock only when ON',a[1]==a[0] and b[1]==a[0]-1 and b[0]==a[0],f'off={a} on={b}')
    pg.evaluate("IC.setPref('exclInt',false);AN.sec='hist';AN.sub['hist']='prev';R()"); pg.wait_for_timeout(150)
    cb=pg.locator('.an-chk input')
    if cb.count():
        cb.first.check(); pg.wait_for_timeout(120)
        rec('exclude-interrupted: checkbox sets pref',pg.evaluate("IC.pref('exclInt')")==True)
        rec('exclude-interrupted: paused mock still listed (never deleted)',pg.evaluate("S.mt.length")==4)
        cb.first.uncheck(); pg.wait_for_timeout(120); rec('exclude-interrupted: uncheck restores',pg.evaluate("IC.pref('exclInt')")==False)
    else: rec('exclude-interrupted: checkbox visible on hist/prev',False)
    pg.evaluate("MTA=S.mt[1].id;AN.id=null;AN.sec='sum';V='mta';R()"); pg.wait_for_timeout(200)
    rec('paused mock labelled in header',pg.evaluate("/pause\\(s\\)/.test(document.querySelector('#m').innerText)"))
    # ---- 6. LEGACY DEEP LINKS
    exp={'ov':['sum','classic'],'time':['time','dist'],'chap':['perf','chapter'],'ques':['perf','qx'],'ins':['sum','coach'],'sim':['strat','whatif'],'cmp':['hist','same']}
    for k,(s,sub) in exp.items():
        pg.evaluate("MTA=S.mt[3].id;AN.id=null;MTAT='ov';V='mta';R()"); pg.wait_for_timeout(120); pg.evaluate("AN.sec='perf';AN.sub={};R()"); pg.evaluate(f"MTAT='{k}';R()"); pg.wait_for_timeout(200)
        r=pg.evaluate("({sec:AN.sec,sub:AN.sub[AN.sec],len:(document.getElementById('anBody')||{innerText:''}).innerText.length,err:/could not be built|hit a problem/.test(document.querySelector('#m').innerText)})")
        rec(f"deep link MTAT='{k}' -> {s}/{sub}",r['sec']==s and r['sub']==sub and r['len']>20 and not r['err'],r)
    # chapter heatmap deep link (sets MTQC, MTAT='ques')
    pg.evaluate("MTA=S.mt[3].id;AN.id=null;MTAT='ov';V='mta';R()"); pg.wait_for_timeout(120); pg.evaluate("MTQC='x';MTQF='all';MTAT='ques';R()"); pg.wait_for_timeout(200)
    rec('deep link from chapter heat-map (ques) opens Questions',pg.evaluate("AN.sec=='perf'&&AN.sub.perf=='qx'"))
    # fallback to the old analysis screen
    fb=pg.evaluate("typeof mtAnalysisClassic==='function'||typeof renderMtaClassic==='function'||/classic/i.test(document.body.innerHTML)")
    rec('classic analysis still reachable',fb)
    # ---- 7. ALL THEMES x key sections x widths
    themes=pg.evaluate("Object.keys(TH)"); bad=[]
    for vw,vh in [(360,740),(768,1024)]:
        pg.set_viewport_size({'width':vw,'height':vh})
        for t in themes:
            pg.evaluate(f"setTheme('{t}')"); pg.wait_for_timeout(120)
            pg.evaluate("MTA=S.mt[3].id;AN.id=null;MTAT='ov';V='mta';R()"); pg.wait_for_timeout(700)
            navpos=pg.evaluate("getComputedStyle(document.querySelector('.an-nav')).position")
            if navpos=='fixed': bad.append((vw,t,'nav is position:fixed'))
            for sid,subs in secs:
                pg.evaluate(f"AN.sec='{sid}';AN.sub['{sid}']='{subs[0]}';R()"); pg.wait_for_timeout(650)
                r=pg.evaluate("({ov:document.documentElement.scrollWidth-document.documentElement.clientWidth,err:/could not be built|hit a problem/.test(document.querySelector('#m').innerText),len:(document.getElementById('anBody')||{innerText:''}).innerText.length})")
                if r['ov']>1 or r['err'] or r['len']<20: bad.append((vw,t,sid,r))
    rec(f'themes: {len(themes)} themes x 7 sections x 2 widths, no overflow/errors',not bad,bad[:4] or themes)
    # contrast probe on default theme: text color vs card bg
    errs2=[e for e in errs if 'seed_backup' not in e and 'CORS' not in e and 'ERR_FAILED' not in e]
    rec('no page/console errors during whole run',not errs2,errs2[:4])
    ctx.close()
f=[r for r in res if not r[1]]
print('\nSUMMARY',len(res)-len(f),'passed,',len(f),'failed'); print('RESULT','PASS' if not f else 'FAIL')
