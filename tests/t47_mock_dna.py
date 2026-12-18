"""t47 - Stage 4 m3: Mock DNA Fingerprint (B4) on the real bundled backup. Engine truth recomputed independently, insufficient-data paths,
screen, compare/series (in-memory clone), shareable card, layout 320/390/768, picker/prev/next, Back, search, stored attempts untouched."""
import shutil,os,json,re
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_t47';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'],accept_downloads=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev=pg.evaluate
    ev("MTA=S.mt[0].id;V='mta';AN.id=null;R()");pg.wait_for_timeout(500)
    before=ev("JSON.stringify(S.mt)")
    # ---- engine truth, recomputed independently from the raw attempt ----
    r=ev("""(()=>{const a=S.mt[0],N=IC.norm(a),f=S4D.fp(N),Q=N.Q;
      const ans=Q.filter(x=>x.has),cor=ans.filter(x=>x.status=='correct').length;
      const ax=Object.fromEntries(f.axes.map(x=>[x.k,x]));
      /* stamina from the raw answer history: time of the last non-null answer, thirds of the exam clock */
      const last=x=>{const h=(x.hist||[]).filter(z=>z.v!=null);return h.length?h[h.length-1].t:null};
      const th=t=>t<N.end/3?0:t<2*N.end/3?1:2;
      const e=ans.filter(x=>last(x)!=null&&th(last(x))==0),l=ans.filter(x=>last(x)!=null&&th(last(x))==2);
      const ce=e.filter(x=>x.status=='correct').length,cl=l.filter(x=>x.status=='correct').length;
      const stam=(e.length>=6&&l.length>=6&&ce>0)?Math.min(100,(cl/l.length)/(ce/e.length)*100):null;
      const ord=ans.filter(x=>last(x)!=null).sort((p,q)=>last(p)-last(q));let w=0,nc=0;
      for(let i=0;i<ord.length-1;i++)if(ord[i].status=='wrong'){w++;if(ord[i+1].status=='correct')nc++}
      const rec=w>=6?nc/w*100:null;
      const tm=ans.filter(x=>x.t>0).map(x=>x.t).sort((p,q)=>p-q),m=tm.length%2?tm[tm.length>>1]:(tm[tm.length/2-1]+tm[tm.length/2])/2;
      const spd=Math.min(100,(a.alloc/Q.length)/m*100);
      return{ok:f.ok,valid:f.valid,acc:[ax.accuracy.val,cor/ans.length*100],risk:[ax.risk.val,ans.length/Q.length*100],spd:[ax.speed.val,spd],stam:[ax.stamina.val,stam],rec:[ax.recovery.val,rec],
        cached:S4D.fp(N)===f,kinds:f.axes.map(x=>x.kind),n:[ans.length,Q.length],raw:f.axes.map(x=>x.raw||x.why),inr:f.axes.every(x=>x.val==null||(x.val>=0&&x.val<=100))}})()""")
    print({k:v for k,v in r.items() if k!='raw'});print(r['raw'])
    chk('fingerprint ok on the real paper',r['ok'] and r['valid']>=3)
    for k,l in [('acc','accuracy'),('risk','risk'),('spd','speed'),('stam','stamina'),('rec','recovery')]:
        a,b=r[k];chk(f'{l} equals the independent recompute',(a is None and b is None) or (a is not None and b is not None and abs(a-b)<1e-6),f'{a} vs {b}')
    chk('every axis index is within 0-100',r['inr'])
    chk('every axis is labelled calculated',all(k=='calculated' for k in r['kinds']))
    chk('result is cached on the normalised attempt',r['cached'])
    # ---- insufficient-data paths (synthetic papers, read-only) ----
    s=ev("""(()=>{const mk=(n,fn)=>({id:'x',a:{alloc:3600000,name:'t',ts:1},cond:{kind:'full'},Q:Array.from({length:n},(_,i)=>fn(i))}),
      q=(i,o)=>Object.assign({n:i+1,has:true,status:i%2?'wrong':'correct',t:60000,band:i%3,tLastAns:i*1000},o||{});
      const few=S4D.fp(mk(6,q)),
        notime=S4D.fp(mk(20,i=>q(i,{t:0}))),
        allright=S4D.fp(mk(30,i=>q(i,{status:'correct'}))),
        noband=S4D.fp(mk(30,i=>q(i,{band:1}))),
        nofirst=S4D.fp(mk(30,i=>q(i,{status:i%3==0?'wrong':'correct'})));
      return{few:[few.ok,few.why.includes('insufficient')],
        notime:[notime.axes.find(x=>x.k=='speed').val,notime.ok],
        allright:[allright.axes.find(x=>x.k=='recovery').val,allright.axes.find(x=>x.k=='recovery').why.length>0,allright.axes.find(x=>x.k=='accuracy').val],
        noband:[noband.axes.find(x=>x.k=='stamina').val,noband.axes.find(x=>x.k=='stamina').why.length>0],
        cap:S4D.fp(mk(30,i=>q(i,{t:1000}))).axes.find(x=>x.k=='speed').val}})()""")
    print(s)
    chk('fewer than 10 answers -> not ok, says insufficient data',s['few']==[False,True])
    chk('no recorded time -> speed is null (not 0), others still drawn',s['notime'][0] is None and s['notime'][1])
    chk('no wrong answers -> recovery undefined with a reason, accuracy 100',s['allright'][0] is None and s['allright'][1] and s['allright'][2]==100)
    chk('no answers in the first/last third -> stamina null with a reason',s['noband'][0] is None and s['noband'][1])
    chk('speed is capped at 100',s['cap']==100)
    # ---- screen ----
    ev("AN.sec='hist';AN.sub={hist:'dna'};R()");pg.wait_for_timeout(500)
    txt=pg.inner_text('#m')
    chk('screen shows Mock DNA',('Mock DNA' in txt) and ('Radar' in txt))
    chk('five axis tiles',pg.locator('.s4d-tile').count()==5)
    chk('radar svg + accessible text',pg.locator('svg.s4d-svg').count()>=1 and 'Speed' in (pg.locator('svg.s4d-svg').first.get_attribute('aria-label') or ''))
    chk('sub-section is in the picker list',ev("AN_SECS.find(s=>s.id=='hist').subs.some(x=>x[0]=='dna')"))
    chk('compare says insufficient (1 full paper only)','Needs at least 2 papers' in txt)
    chk('evidence label + how-calculated present',('Calculated' in txt) and pg.locator('.s4d-tile details').count()==5)
    # ---- compare + series using an in-memory clone (never saved) ----
    ev("""(()=>{const c=JSON.parse(JSON.stringify(S.mt[0]));c.id=c.id+'_clone';c.ts=c.ts+86400000;S.mt.push(c);IC.cache.clear();R()})()""");pg.wait_for_timeout(500)
    txt=pg.inner_text('#m')
    chk('with 2 same-condition papers the compare card + delta table appear',pg.locator('.s4d-pick select').count()==1 and 'Change' in txt)
    chk('two radar polygons (solid + dashed)',pg.locator('.s4d-s0').count()>=1 and pg.locator('.s4d-s1').count()>=1 and pg.locator('rect.s4d-m1').count()>=3)
    chk('identical papers read "about the same" on every comparable axis',ev("(()=>{const N=IC.norm(S.mt[0]),M=IC.norm(S.mt[S.mt.length-1]);return S4D.diff(S4D.fp(N),S4D.fp(M)).every(r=>r.d==null||r.dir=='same')})()"))
    chk('series table lists both papers',pg.locator('.s4d-cur').count()==1 and pg.locator('table').nth(1).locator('tr').count()>=3)
    # ---- shareable card ----
    with pg.expect_download() as dl: pg.locator('.s4d-save').click()
    d=dl.value;path=d.path();h=open(path,encoding='utf8').read()
    chk('card downloads as a standalone html file',d.suggested_filename.startswith('nexora-mock-dna-') and h.startswith('<!DOCTYPE html>'))
    chk('card holds an inline svg radar and 5 trait rows',h.count('<svg')==1 and h.count('class="s4d-lb"')==5 and len(re.findall(r'<tr><td>',h))==5)
    chk('card has no script, network call or image',('<script' not in h) and ('http://' not in h.replace('http://www.w3.org/2000/svg','')) and ('https://' not in h) and ('<img' not in h))
    qs=ev("S.mt[0].tid?JSON.stringify(mtGet(S.mt[0].tid).questions.slice(0,6).map(q=>[q.text||'',q.ch||'',q.sol||'']).flat().filter(x=>x&&x.length>12)):'[]'")
    leak=[x for x in json.loads(qs) if x in h]
    chk('card contains no question text / chapter / solution',not leak)
    chk('card has no paper name by default',ev("S.mt[0].name")not in h)
    pg.locator('#s4dNm').check()
    with pg.expect_download() as dl2: pg.locator('.s4d-save').click()
    h2=open(dl2.value.path(),encoding='utf8').read()
    chk('"include name" puts the paper name in the card',ev("S.mt[0].name")in h2)
    d.save_as('/tmp/card47.html');pg2=ctx.new_page();pg2.goto('file:///tmp/card47.html');pg2.wait_for_timeout(400)
    chk('card opens offline and shows the radar',pg2.locator('svg.s4d-svg').count()==1 and pg2.locator('.s4d-s1').count()==1);pg2.close()
    # remove the clone: stored data untouched
    ev("S.mt=S.mt.filter(a=>!String(a.id).endsWith('_clone'));IC.cache.clear();R()");pg.wait_for_timeout(300)
    chk('stored attempts untouched by the module',ev("JSON.stringify(S.mt)")==before)
    # ---- layout at 3 widths ----
    for w in (320,390,768):
        pg.set_viewport_size({'width':w,'height':844});ev("AN.sec='hist';AN.sub={hist:'dna'};R()");pg.wait_for_timeout(400)
        ov=ev("document.documentElement.scrollWidth-document.documentElement.clientWidth");chk(f'no sideways overflow at {w}px',ov<=1,str(ov))
        small=ev("[...document.querySelectorAll('#m button,#m select,#m .an-b')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<30&&!e.closest('summary')).length")
        chk(f'no tiny touch targets at {w}px',small==0,str(small))
    pg.set_viewport_size({'width':390,'height':844})
    # ---- picker / prev / next / back ----
    ev("AN.sec='hist';AN.sub={hist:'dna'};R()");pg.wait_for_timeout(300)
    chk('context bar crumb shows 06 and K · Mock DNA',('Mock DNA' in pg.inner_text('.an-ctx')) if pg.locator('.an-ctx').count() else 'Mock DNA' in pg.inner_text('#m'))
    ev("anStep(-1)");pg.wait_for_timeout(300)
    chk('prev walks to subsection J',ev("AN.sub.hist")=='recEff')
    ev("anStep(1)");pg.wait_for_timeout(300)
    chk('next returns to Mock DNA',ev("AN.sub.hist")=='dna')
    # ---- search ----
    ev("S3.open({ctx:MTA})");pg.wait_for_timeout(400)
    for q in ['mock dna','fingerprint','stamina']:
        ev(f"S3.q&&(S3.q={json.dumps(q)})");
        n=ev(f"(()=>{{try{{return JSON.stringify(S3.search({json.dumps(q)},{{ctx:MTA}})).toLowerCase().includes('dna')}}catch(e){{return 'ERR '+e.message}}}})()")
        chk(f'search finds Mock DNA for "{q}"',n is True,str(n))
    chk('no page errors',not [e for e in errs if 'seed_backup' not in e and 'ERR_FAILED' not in e],str(errs[:3]))
    print(len(ok),'PASS',len(bad),'FAIL',bad)
    ctx.close()
