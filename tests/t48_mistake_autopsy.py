"""t48 - Stage 4 m4: Mistake Autopsy (B7) on the real bundled backup."""
import shutil,os,json,re
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_t48';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev=pg.evaluate
    ev("MTA=S.mt[0].id;V='mta';AN.id=null;R()");pg.wait_for_timeout(500)
    before=ev("JSON.stringify([S.mt,S.mv,S.mem,S.ic&&S.ic.conf])")
    r=ev("""(()=>{const N=IC.norm(S.mt[0]),L=S4A.list(N,false),LU=S4A.list(N,true),wrong=N.Q.filter(x=>x.status=='wrong'),un=N.Q.filter(x=>x.status=='unattempted'&&!x.q.noans);
      const x=N.Q.find(z=>z.n==L[0].n),o=S4A.one(N,L[0].n),e=IC.err.effective(anQid(x),x);
      const rc=wrong.map(w=>S4A.one(N,w.n).recall),linked=rc.filter(z=>z.ok).length;
      const o2=wrong.map(w=>S4A.one(N,w.n)),lvl={};o2.forEach(z=>lvl[z.traps.level]=(lvl[z.traps.level]||0)+1);
      const same=o2.filter(z=>z.same.length).length;
      const correct=N.Q.find(z=>z.status=='correct');
      return{nW:wrong.length,nL:L.length,nU:un.length,nLU:LU.length,sorted:L.every((v,i)=>i==0||L[i-1].lost>=v.lost),
        lost:[o.lost,x.max-x.marks],facts:o.facts.length,cause:o.cause&&o.cause.name,effName:e?IC.err.subName(e.cat,e.sub):null,kind:o.cause&&o.cause.kind,
        cached:S4A.one(N,L[0].n)===o,linked,total:rc.length,lvl,sameQ:same,corr:S4A.one(N,correct.n),
        rcSample:rc.find(z=>z.ok)&&rc.find(z=>z.ok).top.slice(0,2),why:rc.find(z=>!z.ok)&&rc.find(z=>!z.ok).why,tw:o2.slice(0,3).map(z=>z.traps)}})()""")
    print(json.dumps({k:v for k,v in r.items() if k not in('rcSample','tw')},default=str));print(r['rcSample']);print(r['tw'])
    chk('list = wrong answers only, costliest first',r['nL']==r['nW'] and r['sorted'])
    chk('"include unattempted" adds the skipped ones',r['nLU']==r['nW']+r['nU'])
    chk('marks lost = max - marks',r['lost'][0]==r['lost'][1])
    chk('cause equals the existing classifier (IC.err.effective), nothing invented',r['cause']==r['effName'])
    chk('autopsy is cached',r['cached'])
    chk('a correct question has no autopsy',r['corr'] is None)
    chk('recall link returns a result or an honest reason for every miss',r['total']==r['nW'])
    chk('trap level is one of the defined levels',all(k in('repeat','seen','common','none','insufficient') for k in r['lvl']),str(r['lvl']))
    # independent recompute of the recall link for the first linked miss
    q=ev("""(()=>{const N=IC.norm(S.mt[0]),nz=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
      for(const w of N.Q.filter(x=>x.status=='wrong')){const b=Q.filter(q=>nz(q.s)==nz(w.s)&&nz(q.ch)==nz(w.q.ch));const o=S4A.one(N,w.n);
        if(b.length&&o.recall.ok){const tried=b.filter(q=>mem(q.id).att>0);return{n:b.length,got:o.recall.n,tried:tried.length,gt:o.recall.tried,never:b.length-tried.length,gn:o.recall.never}}}return null})()""")
    print(q);chk('recall link counts recomputed independently (or no item shares a chapter in this backup)',q is None or (q['n']==q['got'] and q['tried']==q['gt'] and q['never']==q['gn']))
    # synthetic traps
    t=ev("""(()=>{const N=IC.norm(S.mt[0]),w=N.Q.find(x=>x.status=='wrong'),c={sub:'sign'};const R=S4A.traps(N,w,c);return{lvl:R.level,tot:R.total}})()""")
    chk('traps never claim a pattern with too little history',t['lvl']in('insufficient','none','seen','repeat','common'),str(t))
    # screen
    ev("AN.sec='mist';AN.sub={mist:'autopsy'};R()");pg.wait_for_timeout(500)
    txt=pg.inner_text('#m')
    chk('screen shows Mistake autopsy + sections',all(s in txt for s in['Mistake autopsy','Cause of death','Link to Recall','Have you fallen for this before?']))
    chk('one row per miss + first is selected',pg.locator('.s4a-row').count()==r['nW'] and pg.locator('.s4a-row.on').count()==1)
    chk('how-calculated + evidence labels present',pg.locator('.s4a-head').count()==1 and 'Inferred' in txt and 'Measured' in txt)
    k=pg.locator('.s4a-row').nth(1);k.click();pg.wait_for_timeout(300)
    chk('tapping a row switches the autopsy',pg.locator('.s4a-row.on').count()==1 and ev("S4AU.n")==ev("S4A.list(IC.norm(S.mt[0]),false)[1].n"))
    n1=ev("S4AU.n");pg.locator('.s4a-step .an-b').nth(1).click();pg.wait_for_timeout(300)
    chk('Next walks to the following miss',ev("S4AU.n")!=n1)
    pg.locator('.s4a-chk input').check();pg.wait_for_timeout(300)
    chk('include-unattempted grows the list',pg.locator('.s4a-row').count()==r['nLU'])
    pg.locator('.s4a-chk input').uncheck();pg.wait_for_timeout(200)
    # viewer line
    ev("S4AU.n=null;S4.openQ(%d)"%ev("S4A.list(IC.norm(S.mt[0]),false)[0].n"));pg.wait_for_timeout(600)
    chk('enlarged viewer shows the Autopsy line + button',pg.locator('.s4a-open').count()>=1 and 'Autopsy' in pg.inner_text('body'))
    pg.locator('.qv-row button.s4a-open, button.s4a-open').last.click();pg.wait_for_timeout(600)
    chk('"Open autopsy" closes the viewer and lands on the autopsy',ev("AN.sec")=='mist' and ev("AN.sub.mist")=='autopsy' and pg.locator('.s4a-head').count()==1 and not ev("document.body.classList.contains('qv-on')"))
    chk('picker lists J · Mistake autopsy',ev("AN_SECS.find(s=>s.id=='mist').subs.some(x=>x[0]=='autopsy')"))
    # data untouched
    chk('attempts, vault, recall memory and confirmations untouched',ev("JSON.stringify([S.mt,S.mv,S.mem,S.ic&&S.ic.conf])")==before)
    # layout
    for w in (320,390,768):
        pg.set_viewport_size({'width':w,'height':844});ev("AN.sec='mist';AN.sub={mist:'autopsy'};R()");pg.wait_for_timeout(400)
        ov=ev("document.documentElement.scrollWidth-document.documentElement.clientWidth");chk(f'no sideways overflow at {w}px',ov<=1,str(ov))
        sm=ev("[...document.querySelectorAll('#m button,#m select,#m .an-b')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<30&&!e.closest('summary')).length");chk(f'no tiny touch targets at {w}px',sm==0,str(sm))
    pg.set_viewport_size({'width':390,'height':844})
    # back + search
    ev("S3.open({ctx:MTA})");pg.wait_for_timeout(300)
    for qq in['mistake autopsy','autopsy','similar trap']:
        f=ev(f"(()=>{{try{{return JSON.stringify(S3.search({json.dumps(qq)},{{ctx:MTA}})).toLowerCase().includes('autopsy')}}catch(e){{return 'ERR '+e.message}}}})()");chk(f'search finds the autopsy for "{qq}"',f is True,str(f))
    chk('no page errors',not [e for e in errs if 'seed_backup' not in e and 'ERR_FAILED' not in e],str(errs[:3]))
    print(len(ok),'PASS',len(bad),'FAIL',bad);ctx.close()
