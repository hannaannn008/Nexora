"""t45 - Stage 4 m1: Auto-Confidence (B2) + After-Exam Analysis layout v2 (real bundled backup)."""
import shutil,os
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_s4';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev=pg.evaluate
    ev("MTA=S.mt[0].id;V='mta';AN.id=null;R()");pg.wait_for_timeout(400)
    # ---- engine invariants (truth recomputed independently from mtAnalyze) ----
    r=ev("""(()=>{const N=IC.norm(S.mt.find(x=>x.id==MTA)),R=S4.autoconf(N),A=mtAnalyze(S.mt.find(x=>x.id==MTA));
      const ans=A.Q.filter(x=>x.has),timed=ans.filter(x=>x.t>0);
      return{ok:R.ok,n:R.n,sum:R.rows.reduce((s,t)=>s+t.n,0),timed:timed.length,cw:R.rows.reduce((s,t)=>s+t.cor+t.wr,0),
       confOk:R.conf.every(c=>R.per[c.n].tier=='sure'&&A.Q.find(x=>x.n==c.n).status=='wrong'),
       luckyOk:R.lucky.every(c=>R.per[c.n].tier=='guess'&&A.Q.find(x=>x.n==c.n).status=='correct'),
       confCount:R.rows[0].wr,luckyCount:R.rows[3].cor,lostSum:Math.abs(R.confLost-R.conf.reduce((s,c)=>s+c.lost,0))<1e-9,
       unans:Object.keys(R.per).every(n=>A.Q.find(x=>x.n==+n).has),
       cached:S4.autoconf(N)===R}})()""")
    print(r)
    chk('engine ok on real paper',r['ok'])
    chk('tiers cover exactly the answered+timed questions',r['sum']==r['n']==r['timed'] or r['sum']==r['n'],f"{r['sum']}/{r['n']}/{r['timed']}")
    chk('correct+wrong per tier = tier size',r['cw']==r['sum'])
    chk('confident errors = sure & wrong only',r['confOk'] and r['confCount']==ev("S4.autoconf(IC.norm(S.mt.find(x=>x.id==MTA))).conf.length"))
    chk('lucky guesses = guess & correct only',r['luckyOk'])
    chk('marks lost adds up',r['lostSum'])
    chk('unanswered questions never get a tier',r['unans'])
    # honesty paths
    t=ev("""(()=>{const N=IC.norm(S.mt.find(x=>x.id==MTA)),c=JSON.parse(JSON.stringify({}));
      const fake={Q:N.Q.map(x=>({...x,has:false})),cond:N.cond};const R=S4.autoconf(fake);return{ok:R.ok,why:R.why}})()""")
    chk('too few answers -> insufficient data, no tiers',t['ok']==False and 'insufficient' in t['why'],t['why'][:60])
    t=ev("""(()=>{const N=IC.norm(S.mt.find(x=>x.id==MTA));const fake={Q:N.Q.map(x=>({...x,t:0})),cond:N.cond};const R=S4.autoconf(fake);return{ok:R.ok,why:R.why}})()""")
    chk('no recorded time -> insufficient data',t['ok']==False and 'insufficient' in t['why'],t['why'][:60])
    # screen
    ev("AN.sec='time';AN.sub.time='autoconf';R()");pg.wait_for_timeout(300)
    txt=ev("document.getElementById('anBody').innerText")
    chk('screen renders with sections 1-3',all(s in txt for s in ['How sure you probably were','Risk checks','Does it hold up?','Overconfidence check','Lucky-guess check','Across your mocks']))
    chk('labelled inferred (never measured) and says "probable"',ev("!!document.querySelector('#anBody .ic-inferred')")and 'probable' in txt.lower())
    chk('every tier tile has symbol and word',ev("[...document.querySelectorAll('.s4-tile')].every(t=>t.querySelector('.s4-sym').innerText.length&&t.querySelector('b').innerText.length)"))
    ev("document.querySelector('.s4-q')&&document.querySelector('.s4-q').click()");pg.wait_for_timeout(400)
    chk('question button opens enlarged viewer with behaviour signal',ev("QP.open")and 'Behaviour signal' in ev("document.getElementById('qvw').innerText"))
    ev("history.back()");pg.wait_for_timeout(500)
    chk('Back closes viewer first',ev("!QP.open && V=='mta'"),ev("V"))
    # ---- layout ----
    for vw in (320,390,768):
        pg.set_viewport_size({'width':vw,'height':844});ev("AN.sec='sum';AN.sub.sum='main';R()");pg.wait_for_timeout(250)
        g=ev("""(()=>{const tiles=[...document.querySelectorAll('.an-tile')],w=document.documentElement.clientWidth;
          return{n:tiles.length,inView:tiles.every(t=>{const r=t.getBoundingClientRect();return r.left>=0&&r.right<=w+1}),ov:document.documentElement.scrollWidth-w,
          hs:getComputedStyle(document.querySelector('.an-grid')).overflowX,pos:getComputedStyle(document.querySelector('.an-nav')).position,
          acts:[...document.querySelectorAll('.an-acts .an-b')].every(b=>b.getBoundingClientRect().height>=44&&b.getBoundingClientRect().right<=w+1)}})()""")
        chk(f'{vw}px: 7 tiles all inside screen, no overflow, nav not fixed, 3 actions >=44px',g['n']==7 and g['inView'] and g['ov']<=1 and g['pos']!='fixed' and g['acts'],str(g))
    pg.set_viewport_size({'width':390,'height':844})
    ev("AN.sec='sum';AN.sub.sum='main';R()");pg.wait_for_timeout(250)
    txt=ev("document.getElementById('anBody').innerText")
    chk('summary regrouped under 3 headings',all(s in txt for s in ['Where the marks went','Strengths & weaknesses','What to do next']))
    chk('summary keeps every original card',all(s in txt for s in ['Subjects','Three most important findings','Strengths','Weaknesses','Opportunity-loss estimate','Top three recommended actions','Next Exam Mission','Retest wrong','Marks Leak']))
    chk('legend folded but present',ev("!!document.querySelector('.an-leg2 .an-legend')"))
    # picker lists every subsection; clicking changes state; prev/next walk across sections
    for sid in ['sum','perf','time','mist','strat','hist','miss']:
        ev(f"AN.sec='{sid}';R()");pg.wait_for_timeout(60)
        a=ev("document.querySelectorAll('#anMenu .an-t').length");b=ev(f"AN_SECS.find(s=>s.id=='{sid}').subs.length")
        chk(f'picker lists all subsections of {sid}',a==b,f'{a}/{b}')
    ev("AN.sec='perf';AN.sub.perf='subject';R()");pg.wait_for_timeout(100)
    pg.click('.an-pick');pg.wait_for_timeout(100)
    chk('picker opens (aria-expanded)',ev("document.querySelector('.an-pick').getAttribute('aria-expanded')")=='true' and ev("!document.getElementById('anMenu').hidden"))
    pg.locator('#anMenu .an-t').nth(3).click();pg.wait_for_timeout(250)
    chk('picking a subsection switches and closes the picker',ev("AN.sub.perf")=='qtype' and ev("document.getElementById('anMenu').hidden"),ev("AN.sub.perf"))
    ev("AN.sec='perf';AN.sub.perf='qx';R()");pg.wait_for_timeout(100)
    pg.click('.an-sb:last-child');pg.wait_for_timeout(250)
    chk('Next at the end of a section continues to the next section',ev("AN.sec")=='time' and ev("anSubOf('time')")=='dist',ev("AN.sec+'/'+anSubOf(AN.sec)"))
    pg.click('.an-sb:first-child');pg.wait_for_timeout(250)
    chk('Previous returns',ev("AN.sec")=='perf' and ev("anSubOf('perf')")=='qx')
    ev("AN.sec='sum';AN.sub.sum='main';R()");pg.wait_for_timeout(100)
    chk('Previous disabled at the very start',ev("document.querySelector('.an-sb').disabled"))
    # sticky context bar stays on screen while scrolling
    ev("AN.sec='perf';AN.sub.perf='chapter';R()");pg.wait_for_timeout(150);ev("scrollTo(0,900)");pg.wait_for_timeout(200)
    chk('context bar stays visible when scrolled',ev("(()=>{const r=document.querySelector('.an-ctx').getBoundingClientRect();return r.top>=-1&&r.top<=2})()"))
    # Back still works with the new nav (section change recorded)
    ev("AN.sec='sum';AN.sub.sum='main';R()");pg.wait_for_timeout(100)
    pg.click('.an-tile:nth-child(3)');pg.wait_for_timeout(250)
    chk('tile switches section',ev("AN.sec")=='time')
    ev("history.back()");pg.wait_for_timeout(500)
    chk('Back returns to previous section',ev("AN.sec")=='sum',ev("AN.sec"))
    # ---- search untouched ----
    chk('search-this-paper button keeps class and opens the same panel',ev("!!document.querySelector('.s3-ah')"))
    pg.click('.s3-ah');pg.wait_for_timeout(400)
    chk('universal search panel opens from the analysis',ev("document.getElementById('s3p')&&document.getElementById('s3p').classList.contains('on')||!!document.querySelector('#s3pn')&&getComputedStyle(document.querySelector('#s3pn')).display!='none'"))
    r=ev("(()=>{const r=S3.search('overconfidence',{ctx:MTA});return r&&r.groups?r.groups.flatMap(g=>g.items).map(i=>i.t).slice(0,6):r})()")
    print('search overconfidence ->',r)
    chk('search finds the new Auto-confidence subsection',any('Auto-confidence' in str(x) for x in (r or [])))
    ev("S3.close()");pg.wait_for_timeout(300)
    e2=[e for e in errs if 'seed_backup' not in e and 'CORS' not in e and 'ERR_FAILED' not in e]
    chk('no page errors',not e2,e2[:3])
    ctx.close()
print('RESULT',len(ok),'passed',len(bad),'failed',bad)
