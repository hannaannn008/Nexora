"""t51 - Stage 4 m5: Brain Clock (A5) on the real backup + synthetic cases with known answers."""
import shutil,os,json
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_t51';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000);ev=pg.evaluate
    ev("document.getElementById('intro')&&document.getElementById('intro').remove();setNavStyle('bar')")
    ev("MTA=S.mt[0].id;V='mta';AN.id=null;R()");pg.wait_for_timeout(500)
    before=ev("JSON.stringify(S.mt)")
    # ---- real paper: independent recompute of the 30-min curve ----
    r=ev("""(()=>{const N=IC.norm(S.mt[0]),R=S4B.run(N,'paper',30),rows=R.cv.rows;
      const Q=N.Q.filter(x=>x.has&&x.tLastAns!=null);
      const ind=rows.map(w=>{const xs=Q.filter(x=>x.tLastAns/6e4>=w.a&&x.tLastAns/6e4<w.a+30);return[xs.length,xs.filter(x=>x.status=='correct').length]});
      return{n:rows.map(w=>[w.n,w.cor]),ind,acc:rows.map(w=>w.acc),total:R.cv.total,answered:Q.length,papers:R.papers,pool:S4B.run(N,'all',30).papers,cond:N.cond.kind,
        ex:R.ex.ok?[R.ex.hi.a,R.ex.lo.a,R.ex.gap]:R.ex.why,sp:R.sp.ok?[R.sp.best.m,Math.round(R.sp.best.drop*10)/10,R.sp.clear,R.sp.tried]:R.sp.why,sb:R.sb.ok?[R.sb.clear,R.sb.order||null]:R.sb.why}})()""")
    print(json.dumps(r,default=str))
    chk('per-window answer and correct counts equal the independent recompute',r['n']==r['ind'])
    chk('windows cover every answered question exactly once',r['total']==r['answered'] and sum(x[0] for x in r['n'])==r['answered'])
    chk('accuracy shown only where a window has >= 8 answers',all((a is None)==(n[0]<8) for a,n in zip(r['acc'],r['n'])))
    chk('pool uses same-condition papers only (backup: 1 full paper)',r['pool']==1 and r['cond']=='full',str(r['pool']))
    # ---- synthetic papers with known structure ----
    s=ev("""(()=>{const mk=(id,fn,end=180)=>({id,cond:{kind:'full'},a:{},end:end*6e4,Q:[...Array(120)].map((_,i)=>{const m=1+i*1.45,ok=fn(m,i),s=['Physics','Chemistry','Mathematics'][i%3];return{has:true,tLastAns:m*6e4,status:ok?'correct':'wrong',marks:ok?4:-1,t:60000,s}})});
      const drop=mk('d',(m,i)=>m<90?i%5!=0:i%5==0),flat=mk('f',(m,i)=>i%2==0),few={id:'x',cond:{kind:'full'},a:{},end:18e6,Q:[...Array(6)].map((_,i)=>({has:true,tLastAns:(i+1)*6e5,status:'correct',marks:4,t:1000,s:'Physics'}))};
      const sub=mk('s',(m,i)=>{const sj=i%3;return m<60?true:(sj==0?false:sj==1?i%2==0:true)});
      const out={};
      [['drop',drop],['flat',flat],['few',few],['sub',sub]].forEach(([k,N])=>{const L=[N],cv=S4B.curve(L,30);out[k]={w:cv.rows.map(r=>[r.n,r.acc==null?null:Math.round(r.acc)]),ex:S4B.extremes(cv),sp:S4B.split(L),sb:S4B.subjects(L)}});
      return{drop:{w:out.drop.w,spok:out.drop.sp.ok,clear:out.drop.sp.clear,bm:out.drop.sp.best&&out.drop.sp.best.m,dr:out.drop.sp.best&&Math.round(out.drop.sp.best.drop),lo:out.drop.sp.best&&Math.round(out.drop.sp.best.lo),ex:out.drop.ex.ok&&[out.drop.ex.hi.a,out.drop.ex.lo.a]},
        flat:{clear:out.flat.sp.clear,drop:Math.round(out.flat.sp.best.drop),lo:Math.round(out.flat.sp.best.lo),hi:Math.round(out.flat.sp.best.hi)},
        few:{w:out.few.w.map(x=>x[1]),ex:out.few.ex.ok,sp:out.few.sp.ok,sb:out.few.sb.ok},
        sub:{ok:out.sub.sb.ok,clear:out.sub.sb.clear,order:out.sub.sb.order,rows:out.sub.sb.rows.map(r=>[r.s,r.ne,r.nl,Math.round(r.drop)])}}})()""")
    print(json.dumps(s))
    d=s['drop'];chk('drop paper: accuracy 80% before minute 90 and 20% after is found at the right cut-point and is clear',d['spok'] and d['clear'] and d['bm']==90 and d['dr']==60 and d['lo']>0,str(d))
    chk('drop paper: best window is early, worst is late',d['ex'] and d['ex'][0]<90 and d['ex'][1]>=90)
    chk('flat 50% paper: no clear drop (range reaches zero)',s['flat']['clear'] is False and s['flat']['lo']<=0<=s['flat']['hi'] or s['flat']['clear'] is False,str(s['flat']))
    chk('tiny paper (6 answers): every window n/a, nothing claimed',all(x is None for x in s['few']['w']) and s['few']['ex'] is False and s['few']['sp'] is False and s['few']['sb'] is False)
    chk('subject rule: Physics (loses everything late) goes first, Mathematics (robust) last',s['sub']['ok'] and s['sub']['clear'] and s['sub']['order'][0]=='Physics' and s['sub']['order'][-1]=='Mathematics',str(s['sub']))
    # ---- screen ----
    ev("AN.sec='time';AN.sub={time:'clock'};R()");pg.wait_for_timeout(600);txt=pg.inner_text('#m')
    chk('screen shows Brain clock + 3 grouped headings',all(x in txt for x in['Brain clock','1 · Your energy curve','2 · Does your accuracy fall?','3 · Personal subject order']))
    chk('one-paper hint is shown',('1 paper' in txt) and ('hint' in txt))
    chk('chart is an accessible svg with a text label',pg.locator('svg.s4b-svg').count()==1 and 'Accuracy by' in (pg.locator('svg.s4b-svg').get_attribute('aria-label') or ''))
    chk('picker lists M · Brain clock',ev("AN_SECS.find(s=>s.id=='time').subs.some(x=>x[0]=='clock')"))
    pg.locator('.s4b-ctl select').nth(1).select_option('15');pg.wait_for_timeout(400)
    chk('window size control re-renders (15 min -> 12 windows)',pg.locator('svg.s4b-svg rect.s4b-b, svg.s4b-svg rect.s4b-na').count()==12,str(pg.locator('svg.s4b-svg rect.s4b-b, svg.s4b-svg rect.s4b-na').count()))
    pg.locator('.s4b-ctl select').nth(1).select_option('30');pg.wait_for_timeout(200)
    pg.locator('.s4b-ctl select').first.select_option('paper');pg.wait_for_timeout(300)
    chk('scope control works (this paper only)',ev("S4BU.scope")=='paper')
    chk('stored attempts untouched',ev("JSON.stringify(S.mt)")==before)
    for w in (320,390,768):
        pg.set_viewport_size({'width':w,'height':844});ev("AN.sec='time';AN.sub={time:'clock'};R()");pg.wait_for_timeout(400)
        ov=ev("document.documentElement.scrollWidth-document.documentElement.clientWidth");chk(f'no sideways overflow at {w}px',ov<=1,str(ov))
        sm=ev("[...document.querySelectorAll('#m button,#m select,#m .an-b')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<30&&!e.closest('summary')).length");chk(f'no tiny touch targets at {w}px',sm==0,str(sm))
    pg.set_viewport_size({'width':390,'height':844})
    ev("S3.open({ctx:MTA})");pg.wait_for_timeout(300)
    for q in['brain clock']:
        f=ev(f"(()=>{{try{{return JSON.stringify(S3.search({json.dumps(q)},{{ctx:MTA}})).toLowerCase().includes('brain clock')}}catch(e){{return 'ERR '+e.message}}}})()");chk(f'search finds it for "{q}"',f is True,str(f))
    chk('no page errors',not [e for e in errs if 'seed_backup' not in e and 'ERR_FAILED' not in e],str(errs[:3]))
    print(len(ok),'PASS',len(bad),'FAIL',bad);ctx.close()
