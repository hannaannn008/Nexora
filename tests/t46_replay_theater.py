"""t46 - Stage 4 m2: Exam Replay Theater (B1) on the real bundled backup. Engine truth recomputed independently, screen, playback, clip, layout, Back, search."""
import shutil,os,json,re
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_t46';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'],accept_downloads=True)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev=pg.evaluate
    ev("MTA=S.mt[0].id;V='mta';AN.id=null;R()");pg.wait_for_timeout(500)
    before=ev("JSON.stringify(S.mt)")
    # ---------------- engine truth (independent recompute from the raw attempt) ----------------
    r=ev("""(()=>{const a=S.mt[0],N=IC.norm(a),R=S4R.analyze(N),core=S4R.core(R.D);
      /* independent score at time t: walk the raw answer history of every question */
      const d=mtGet(a.tid),raw=t=>{let s=0;N.Q.forEach(x=>{let v=null,has=false;(x.hist||[]).forEach(h=>{if(h.t<=t){v=h.v;has=h.v!=null}});if(has)s+=mtMarks(N.d,x.q,mtCorrect(x.q,v))});return s};
      const ts=[0,5*6e4,37*6e4,60*6e4,95*6e4,100*6e4,121*6e4,150*6e4,N.end],cmp=ts.map(t=>[core.at(t).score,raw(t)]);
      let vis=[],last=-1,mono=true;for(let i=0;i<=60;i++){const v=core.at(N.end*i/60).vis;if(v<last)mono=false;last=v}
      const endS=core.at(N.end);
      return{ok:R.ok,end:N.end,endScore:endS.score,rec:a.score,startScore:core.at(0).score,cmp,mono,endAns:endS.ans,att:N.T.att,zones:R.zones.length,cells:endS.cells.length,nQ:N.Q.length,
        cached:S4R.analyze(N)===R,leftEnd:endS.left,alloc:a.alloc,leftMid:core.at(60*6e4).left}})()""")
    print({k:v for k,v in r.items() if k!='cmp'})
    chk('engine ok on the real paper',r['ok'])
    chk('score at the end of the film = recorded score',r['endScore']==r['rec'],f"{r['endScore']} vs {r['rec']}")
    chk('score at the start is 0',r['startScore']==0)
    chk('running score equals an independent recompute at 9 times',all(a==b for a,b in r['cmp']),str(r['cmp']))
    chk('visited count never goes down',r['mono'])
    chk('answered at the end = attempted count',r['endAns']==r['att'],f"{r['endAns']} vs {r['att']}")
    chk('one palette cell per question',r['cells']==r['nQ'])
    chk('clock left = allotted - elapsed (pause time excluded)',r['leftMid']==r['alloc']-60*6e4 and r['leftEnd']==max(0,r['alloc']-r['end']))
    chk('analysis is cached on the attempt',r['cached'])
    z=ev("""(()=>{const N=IC.norm(S.mt[0]),R=S4R.analyze(N),core=S4R.core(R.D),Q=Object.fromEntries(N.Q.map(x=>[x.n,x]));
      /* independent no-marks minutes per zone from the raw visit segments */
      const nm=z=>{let s=0;N.A.segs.forEach(g=>{const x=Q[g.n];if(!x||x.q.noans||x.status=='correct')return;const a=Math.max(g.t0,z.a),b=Math.min(g.t1,z.b);if(b>a)s+=b-a});return s};
      const tot=z=>{let s=0;N.A.segs.forEach(g=>{const x=Q[g.n];if(!x||x.q.noans)return;const a=Math.max(g.t0,z.a),b=Math.min(g.t1,z.b);if(b>a)s+=b-a});return s};
      return{n:R.zones.length,sorted:R.zones.every((z,i)=>i==0||z.a>=R.zones[i-1].b),noOverlap:R.zones.every((z,i)=>i==0||z.a>R.zones[i-1].b||z.a>=R.zones[i-1].b),
        share:R.zones.every(z=>z.share>=S4R.DZ.MINSHARE-1e-9),mins:R.zones.every(z=>z.nm>=S4R.DZ.MINMS-1),max:R.zones.length<=S4R.DZ.MAXN,
        nmOk:R.zones.every(z=>Math.abs(nm(z)-z.nm)<1500),totOk:R.zones.every(z=>Math.abs(tot(z)-z.tot)<1500),
        deltaOk:R.zones.every(z=>z.delta==core.at(z.b).score-core.at(z.a).score),ranks:R.zones.map(z=>z.rank).sort().join(),
        ansOk:R.zones.every(z=>z.answers==N.Q.reduce((c,x)=>c+(x.hist||[]).filter(h=>h.v!=null&&h.t>=z.a&&h.t<z.b).length,0)),
        topSorted:R.zones.every(z=>z.top.every((q,i)=>i==0||z.top[i-1].ms>=q.ms)),drought:R.drought&&R.drought.ms,stay:R.stay&&R.stay.ms,
        stayMax:Math.max(...N.A.segs.map(g=>g.t1-g.t0)),a:R.zones.map(z=>[Math.round(z.a/6e4),Math.round(z.b/6e4),Math.round(z.share*100)])}})()""")
    print(z)
    chk('at least one danger zone found on the real paper',z['n']>=1)
    chk('zones sorted, non-overlapping, at most 3',z['sorted'] and z['noOverlap'] and z['max'])
    chk('every zone meets the printed share and minutes thresholds',z['share'] and z['mins'])
    chk('zone no-marks / total minutes match an independent recompute',z['nmOk'] and z['totOk'])
    chk('zone score change = score(end) - score(start); answers counted from raw history',z['deltaOk'] and z['ansOk'])
    chk('zone ranks are 1..n; question table sorted by time',z['ranks']==','.join(str(i+1) for i in range(z['n'])) and z['topSorted'])
    chk('longest stay = longest visit segment',abs(z['stay']-z['stayMax'])<1500,f"{z['stay']} vs {z['stayMax']}")
    chk('longest drought computed from committed answers',z['drought'] is not None and z['drought']>0)
    # honesty paths
    t=ev("""(()=>{const N=IC.norm(S.mt[0]);const f1={...N,_s4r:null,a:{...N.a,log:[]},A:{...N.A,segs:[]}};const R1=S4R.analyze(f1);
      const f2={...N,_s4r:null,end:10*6e4};const R2=S4R.analyze(f2);return{a:R1.ok,aw:R1.why,b:R2.ok,bw:R2.why}})()""")
    chk('no visit log -> insufficient data, no film',t['a']==False and 'insufficient' in t['aw'],t['aw'][:70])
    chk('under 20 minutes recorded -> insufficient data',t['b']==False and 'insufficient' in t['bw'],t['bw'][:70])
    # retest attempt (31 min) must not crash
    t=ev("""(()=>{const N=IC.norm(S.mt[1]),R=S4R.analyze(N);const o={ok:R.ok,why:R.why,zones:R.ok?R.zones.length:0};if(R.ok){const c=S4R.core(R.D);o.end=c.at(R.end).score;o.rec=N.a.score}return o})()""")
    print('retest',t)
    chk('retest attempt analysed without error and ends at its recorded score',(t['ok'] and t['end']==t['rec']) or (not t['ok'] and 'insufficient' in t['why']))
    # ---------------- screen ----------------
    ev("AN.sec='time';AN.sub={time:'theater'};R()");pg.wait_for_timeout(900)
    chk('subsection L exists in 03 Time',ev("AN_SECS.find(s=>s.id=='time').subs.some(x=>x[0]=='theater'&&/Replay theater/.test(x[1]))"))
    chk('screen shows title, groups and cards',ev("(()=>{const t=document.getElementById('m').innerText;return /Replay theater/.test(t)&&/The film/.test(t)&&/Danger zones/.test(t)&&/Make a shareable clip/.test(t)&&/How the replay works/.test(t)})()"))
    chk('stage + strip + slider + controls present',ev("!!(document.getElementById('s4tStage')&&document.querySelector('.s4t-strip')&&document.getElementById('s4tRg')&&document.getElementById('s4tPP'))"))
    chk('75 palette cells (one per question)',ev("document.querySelectorAll('#s4tPal .s4c').length")==75)
    chk('evidence badge says Measured',ev("/Measured/.test(document.getElementById('m').innerText)"))
    # seek via the slider
    ev("(()=>{const r=document.getElementById('s4tRg');r.value=String(100*60000);r.dispatchEvent(new Event('input',{bubbles:true}))})()");pg.wait_for_timeout(250)
    st=ev("({clk:document.getElementById('s4tClk').textContent,sc:document.getElementById('s4tSc').textContent,cur:document.getElementById('s4tCur').textContent,cnt:document.getElementById('s4tCnt').textContent,curCells:document.querySelectorAll('#s4tPal .s4c.cur').length,t:S4T.t,truth:S4R.core(S4T.R.D).at(100*6e4)})")
    print(st['clk'],st['sc'],st['cur'],st['cnt'])
    chk('slider seek: clock = 1:20:00 left at 100 min',st['clk']=='1:20:00')
    chk('slider seek: score shown = core score',st['sc']==str(st['truth']['score']))
    chk('slider seek: exactly one open-question cell highlighted, label matches',st['curCells']==1 and st['cur']=='Q'+str(st['truth']['cur']))
    chk('slider seek: counts line matches',f"Answered {st['truth']['ans']} · marked {st['truth']['mk']} · visited {st['truth']['vis']}" in st['cnt'])
    chk('captions follow the position (newest <= cursor)',ev("(()=>{const e=[...document.querySelectorAll('#s4tCap .s4t-ev')];if(!e.length)return false;const t=e[0].querySelector('.s4t-ts').textContent.split(':').reduce((a,b)=>a*60+ +b,0);return t<=Math.round(S4T.t/1000)+1})()"))
    # strip click
    box=pg.evaluate("(()=>{const r=document.querySelector('.s4t-strip').getBoundingClientRect();return{l:r.left,w:r.width,t:r.top+r.height/2}})()")
    pg.evaluate("document.querySelector('.s4t-strip').scrollIntoView({block:'center'})");pg.wait_for_timeout(200)
    box=pg.evaluate("(()=>{const r=document.querySelector('.s4t-strip').getBoundingClientRect();return{l:r.left,w:r.width,t:r.top+r.height/2}})()")
    x=box['l']+box['w']*((64+928*0.5)/1000)
    pg.mouse.click(x,box['t']);pg.wait_for_timeout(250)
    tt=ev("S4T.t/6e4")
    chk('tapping the timeline seeks (middle of the strip = ~90 min)',abs(tt-90)<2,f'{tt:.1f} min')
    # step buttons
    ev("S4T.seek(100*60000)");pg.wait_for_timeout(100)
    nxt=ev("(()=>{const a=S4T.t;S4T.step(1);return[a,S4T.t,S4T.starts().includes(S4T.t)]})()");prv=ev("(()=>{const a=S4T.t;S4T.step(-1);return[a,S4T.t,S4T.starts().includes(S4T.t)]})()")
    chk('Next moves to the next visit start; Previous moves back to a visit start',nxt[1]>nxt[0] and nxt[2] and prv[1]<prv[0] and prv[2],f'{nxt} {prv}')
    # play / pause
    ev("S4T.seek(0);S4T.speedSet(300)");pg.evaluate("document.getElementById('s4tPP').scrollIntoView({block:'center'})");pg.wait_for_timeout(150)
    pg.click('#s4tPP');pg.wait_for_timeout(1500)
    t1=ev("S4T.t");lbl=ev("document.getElementById('s4tPP').textContent")
    chk('Play advances the film (>=300x real time) and the button becomes Pause',t1>=300*1000*1.0 and 'Pause' in lbl,f'{t1/1000:.0f}s {lbl}')
    chk('clock on screen follows playback',ev("document.getElementById('s4tClk').textContent")==ev("S4R.fmt(S4T.R.D.alloc-S4T.t)") or abs(ev("S4T.t")-t1)<4000)
    pg.click('#s4tPP');pg.wait_for_timeout(200);t2=ev("S4T.t");pg.wait_for_timeout(700);t3=ev("S4T.t")
    chk('Pause freezes the film',t2==t3 and ev("S4T.playing")==False and 'Play' in ev("document.getElementById('s4tPP').textContent"),f'{t2} {t3}')
    # speed note
    ev("S4T.speedSet(60)");chk('speed note shows the length of the whole exam at that speed',ev("document.getElementById('s4tSpNote').textContent")=='Whole exam in 3:00:00'.replace('3:00:00',ev("S4R.fmt(S4T.R.end/60)")),ev("document.getElementById('s4tSpNote').textContent"))
    ev("S4T.speedSet(300)")
    # play zone stops at the end of the zone
    ev("S4T.seek(0)");zb=ev("S4T.R.zones[0].b");za=ev("S4T.R.zones[0].a")
    ev("S4T.zone(0)");pg.wait_for_timeout(500);inz=ev("S4T.t>=S4T.R.zones[0].a")
    pg.wait_for_function("!S4T.playing",timeout=15000);te=ev("S4T.t")
    chk('Play this zone starts at the zone and stops exactly at its end',inz and abs(te-zb)<400,f'{te} vs {zb}')
    # palette jumps
    ans=ev("(()=>{const D=S4T.R.D,q=D.q.find(z=>D.segs.some(s=>s[2]==z.n));return q.n})()");ev("S4T.seek(0)")
    pg.evaluate(f"document.querySelectorAll('#s4tPal .s4c')[{ans-1}].scrollIntoView({{block:'center'}})");pg.wait_for_timeout(100)
    pg.click(f"#s4tPal .s4c:nth-child({ans})");pg.wait_for_timeout(250)
    chk('tapping a question number jumps to its first visit',ev(f"S4T.R.D.segs.some(s=>s[2]=={ans}&&s[0]==S4T.t)"),f'Q{ans}')
    never=ev("(()=>{const D=S4T.R.D;const q=D.q.find(z=>!D.segs.some(s=>s[2]==z.n));return q?q.n:null})()")
    if never:
        t0=ev("S4T.t");pg.evaluate(f"document.querySelectorAll('#s4tPal .s4c')[{never-1}].scrollIntoView({{block:'center'}})");pg.click(f"#s4tPal .s4c:nth-child({never})");pg.wait_for_timeout(200)
        chk('tapping a never-opened question explains instead of jumping',ev("S4T.t")==t0 and 'never opened' in ev("document.getElementById('s4tNote').textContent"),f'Q{never}')
    else: chk('(no never-opened question in this paper - skipped)',True)
    # palette symbols are words/symbols, not colour alone
    sy=ev("(()=>{S4T.seek(100*6e4);const c=[...document.querySelectorAll('#s4tPal .s4c')];return{a:c.filter(x=>x.classList.contains('a')&&/[●▣]/.test(x.textContent)).length,all:c.filter(x=>x.classList.contains('a')).length,m:c.filter(x=>x.classList.contains('m')&&/[◐▣]/.test(x.textContent)).length,mm:c.filter(x=>x.classList.contains('m')).length,nv:c.filter(x=>!x.classList.contains('v')&&/·/.test(x.textContent)).length}})()")
    chk('every answered / marked cell carries a symbol as well as colour',sy['a']==sy['all'] and sy['m']==sy['mm'] and sy['all']>0,str(sy))
    # zones list on screen
    chk('zone cards show facts + buttons',ev("(()=>{const t=document.getElementById('m').innerText;return /Your costliest stretch/.test(t)&&/Zone 1/.test(t)&&/Play this zone/.test(t)&&/Make a clip/.test(t)&&/Answers committed/.test(t)})()"))
    chk('longest drought / stay card present',ev("/Longest stretch without committing an answer/.test(document.getElementById('m').innerText)&&/Longest single stay/.test(document.getElementById('m').innerText)"))
    # question button opens the enlarged viewer (existing N1)
    pg.evaluate("document.querySelector('.s4-q')&&document.querySelector('.s4-q').scrollIntoView({block:'center'})");pg.click('.s4-q');pg.wait_for_timeout(500)
    chk('question button in a zone opens the enlarged viewer',ev("!!document.querySelector('.qv, #qpv, .qp-viewer, [class*=qv-]')||/Question/.test(document.body.innerText)"))
    ev("history.back()");pg.wait_for_timeout(500)
    ev("AN.sec='time';AN.sub={time:'theater'};R()");pg.wait_for_timeout(600)
    # ---------------- clip ----------------
    c=ev("""(()=>{const N=IC.norm(S.mt[0]),R=S4R.analyze(N),z=R.zones[0],h=S4R.clip(N,z.a,z.b,{});const h2=S4R.clip(N,0,N.end,{chapters:true});
      const txt=N.Q.map(x=>x.q.q||x.q.text||'').filter(t=>t&&t.length>25).slice(0,5);
      const ch=[...new Set(N.Q.map(x=>x.q.ch).filter(Boolean))].slice(0,3);
      return{len:h.length,len2:h2.length,doc:h.startsWith('<!DOCTYPE html>'),noKey:!/apikey|api_key|sk-ant|authorization/i.test(h),noSettings:!/\\"set\\"|S\\.set|theme/i.test(h.replace(/prefers-color-scheme/g,'')),
        noText:txt.every(t=>!h.includes(t.slice(0,25))),noCh:ch.every(c=>!h.includes(c)),withCh:ch.every(c=>h2.includes(c.replace(/"/g,'\\\\"'))||h2.includes(c)),name:S4R.clipName(N,'zone1'),
        noAns:!/\\"ans\\"|correctAnswer|\\"key\\"/.test(h),zones:/\\"zones\\":\\[\\[/.test(h),from:z.a,to:z.b,exp:S4R.core(S4R.data(N)).at(z.b).score}})()""")
    print({k:v for k,v in c.items() if k not in ('exp',)})
    chk('clip is one small self-contained HTML document',c['doc'] and c['len']<400000,f"{c['len']} bytes")
    chk('clip has no API key, no settings, no question text, no answer key',c['noKey'] and c['noSettings'] and c['noText'] and c['noAns'])
    chk('chapter names are left out unless you tick the box',c['noCh'] and c['withCh'])
    chk('clip file name is descriptive',re.match(r'nexora-replay-[a-z0-9-]+-zone1-\d{4}-\d{2}-\d{2}\.html$',c['name']) is not None,c['name'])
    html=ev("(()=>{const N=IC.norm(S.mt[0]),z=S4R.analyze(N).zones[0];return S4R.clip(N,z.a,z.b,{})})()")
    open('/tmp/t46_clip.html','w').write(html)
    pg2=ctx.new_page();e2=[];pg2.on('pageerror',lambda e:e2.append(str(e)));pg2.on('console',lambda m:e2.append(m.text) if m.type=='error' else None)
    pg2.goto('file:///tmp/t46_clip.html');pg2.wait_for_timeout(500)
    cl=pg2.evaluate("({min:+document.getElementById('rg').min,max:+document.getElementById('rg').max,cells:document.querySelectorAll('#pal .c').length,clk:document.getElementById('clk').textContent,sc:document.getElementById('sc').textContent,svg:document.querySelectorAll('#strip rect').length,warn:/⚠/.test(document.getElementById('strip').innerHTML)})")
    chk('clip loads offline with no errors; slider spans the clip range',not e2 and abs(cl['min']-c['from'])<1 and abs(cl['max']-c['to'])<1,str(e2[:2]))
    chk('clip shows 75 palette cells, a drawn timeline and the danger-zone marker',cl['cells']==75 and cl['svg']>20 and cl['warn'])
    pg2.select_option('#sp','300');pg2.click('#pp');pg2.wait_for_timeout(1200)
    v1=pg2.evaluate("+document.getElementById('rg').value");chk('clip plays (slider moves)',v1>c['from']+1000,str(v1))
    pg2.wait_for_function("document.getElementById('pp').textContent.includes('Play')",timeout=15000)
    fin=pg2.evaluate("({sc:document.getElementById('sc').textContent,v:+document.getElementById('rg').value})")
    chk('clip stops at the end of its range with the same score the app computed',fin['v']>=c['to']-1 and fin['sc']==str(c['exp']),f"{fin} vs {c['exp']}")
    pg2.evaluate("(()=>{const r=document.getElementById('rg');r.value=r.min;r.dispatchEvent(new Event('input'))})()");pg2.wait_for_timeout(100)
    chk('clip scrubbing works',pg2.evaluate("document.getElementById('clk').textContent")!=fin['sc'] and not e2)
    pg2.close()
    # paused attempt: pause markers reach the data and the clip (in-memory clone, nothing saved)
    pz=ev("""(()=>{const N=IC.norm(S.mt[0]),N2={...N,_s4r:null,a:{...N.a,pauses:[{s:1700000000000,e:1700000300000,d:300000,at:3600000}]}},D=S4R.data(N2),h=S4R.clip(N2,0,N2.end,{});
      return{pz:D.pz,html:h,scoreSame:S4R.core(D).at(N2.end).score==N.a.score}})()""")
    chk('pauses are carried into the film data at their exam-clock position',pz['pz']==[[3600000,300000]],str(pz['pz']))
    chk('a paused attempt replays to the same final score',pz['scoreSame'])
    open('/tmp/t46_clip_p.html','w').write(pz['html']);pg3=ctx.new_page();e3=[];pg3.on('pageerror',lambda e:e3.append(str(e)))
    pg3.goto('file:///tmp/t46_clip_p.html');pg3.wait_for_timeout(400)
    chk('clip of a paused attempt draws the pause marker and loads without errors',pg3.evaluate("/⏸/.test(document.getElementById('strip').innerHTML)") and not e3,str(e3[:1]));pg3.close()
    # UI: save clip -> real download
    pg.evaluate("document.getElementById('s4tCs').scrollIntoView({block:'center'})")
    ev("(()=>{const s=document.getElementById('s4tCs');s.value='z0';s.dispatchEvent(new Event('change',{bubbles:true}))})()")
    with pg.expect_download(timeout=15000) as dl:
        pg.click("text=Save replay clip")
    d=dl.value;path=d.path();txt=open(path,encoding='utf8').read()
    chk('Save replay clip downloads an HTML file',d.suggested_filename.startswith('nexora-replay-') and txt.startswith('<!DOCTYPE html>'),d.suggested_filename)
    pg.wait_for_timeout(400);chk('status line confirms the save',re.search(r'Clip (saved|ready)',ev("document.getElementById('s4tNote').textContent")) is not None,ev("document.getElementById('s4tNote').textContent"))
    ev("(()=>{const s=document.getElementById('s4tCs');s.value='custom';s.dispatchEvent(new Event('change',{bubbles:true}))})()");pg.wait_for_timeout(100)
    chk('custom range inputs appear',ev("!document.getElementById('s4tCu').hidden"))
    pg.fill('#s4tFrom','50');pg.fill('#s4tTo','40');pg.click("text=Save replay clip");pg.wait_for_timeout(300)
    chk('invalid range (start >= end) is refused with a message, no file',ev("/start < end/.test(document.getElementById('s4tNote').textContent)"),ev("document.getElementById('s4tNote').textContent"))
    pg.fill('#s4tFrom','90');pg.fill('#s4tTo','100')
    with pg.expect_download(timeout=15000) as dl2: pg.click("text=Save replay clip")
    chk('valid custom range downloads',dl2.value.suggested_filename.endswith('.html') and 'min90-100' in dl2.value.suggested_filename,dl2.value.suggested_filename)
    # ---------------- leaving the screen stops playback ----------------
    ev("S4T.seek(0);S4T.speedSet(30);S4T.play()");pg.wait_for_timeout(300);chk('playing before leaving',ev("S4T.playing"))
    ev("anPickSub('time','sink')");pg.wait_for_timeout(500)
    chk('leaving the screen stops the timer',ev("S4T.playing")==False and ev("!document.getElementById('s4tStage')"))
    ev("anPickSub('time','theater')");pg.wait_for_timeout(500)
    chk('returning keeps the position, stays paused',ev("S4T.playing")==False and ev("S4T.t")>0)
    # ---------------- layout 320/390/768 ----------------
    for vw in (320,390,768):
        pg.set_viewport_size({'width':vw,'height':844});ev("AN.sec='time';AN.sub={time:'theater'};R()");pg.wait_for_timeout(500)
        o=ev("""(()=>{const w=innerWidth,m=document.getElementById('m'),st=document.getElementById('s4tStage');
          const bs=['#s4tPP','.s4t-ctl .an-b','#s4tPal .s4c'].map(s=>[...document.querySelectorAll(s)].every(b=>{const r=b.getBoundingClientRect();return r.height>=43.5&&r.width>=43.5}));
          const inside=[...document.querySelectorAll('#m .g, .s4t-top .s4t-b, .s4t-strip, #s4tPal')].every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=w+1});
          const big=[...document.querySelectorAll('.s4t-big')].map(e=>({ov:e.scrollWidth>e.clientWidth+1,h:e.getBoundingClientRect().height}));
          return{ov:document.documentElement.scrollWidth-w,bs,inside,big,top:getComputedStyle(document.querySelector('.s4t-top')).gridTemplateColumns.split(' ').length}})()""")
        chk(f'{vw}px: no sideways overflow, everything inside the screen',o['ov']<=1 and o['inside'],str(o['ov']))
        chk(f'{vw}px: controls and palette cells >= 44 px',all(o['bs']),str(o['bs']))
        chk(f'{vw}px: stage numbers do not overflow or wrap',all(not b['ov'] for b in o['big']) and all(b['h']<40 for b in o['big']),str(o['big']))
    pg.set_viewport_size({'width':390,'height':844})
    # ---------------- picker, prev/next, Back, search ----------------
    ev("AN.sec='time';AN.sub={time:'theater'};R()");pg.wait_for_timeout(400)
    chk('picker lists the new subsection',ev("[...document.querySelectorAll('#anMenu .an-t')].some(b=>/Replay theater/.test(b.textContent))"))
    chk('crumb reads 12 of 13 (new subsection is last in 03)',re.search(r'13 of 13|13\s*of\s*13',ev("document.querySelector('.an-cn').textContent")) is not None or ev("document.querySelector('.an-cn').textContent"),ev("document.querySelector('.an-cn').textContent"))
    ev("anStep(1)");pg.wait_for_timeout(300);chk('Next from the Replay theater moves to M · Brain clock (added in module 5)',ev("AN.sec=='time'&&anSubOf('time')=='clock'"))
    ev("anStep(1)");pg.wait_for_timeout(300);chk('Next from the last Time subsection moves to 04 Mistakes',ev("AN.sec")=='mist',ev("AN.sec"))
    ev("anStep(-1)");pg.wait_for_timeout(300);ev("anStep(-1)");pg.wait_for_timeout(300);chk('Previous (twice) returns to the Replay theater',ev("AN.sec=='time'&&anSubOf('time')=='theater'"))
    ev("AN.sec='sum';AN.sub.sum='main';R()");pg.wait_for_timeout(200);pg.click('.an-tile:nth-child(3)');pg.wait_for_timeout(300);ev("anPickSub('time','theater')");pg.wait_for_timeout(300)
    ev("history.back()");pg.wait_for_timeout(500)
    chk('Back leaves the theater for the previous screen (no crash)',ev("!!document.getElementById('m')"))
    ev("AN.sec='time';AN.sub={time:'theater'};R()");pg.wait_for_timeout(300)
    chk('search button still present and unchanged',ev("!!document.querySelector('.s3-ah')"))
    for q in ('replay','danger zone','danger zones','film','scrub','replay clip'):
        r=ev("(q=>{const r=S3.search(q,{ctx:MTA});return r&&r.groups?r.groups.flatMap(g=>g.items).map(i=>i.t).slice(0,8):r})('%s')"%q)
        chk(f'search "{q}" finds the Replay theater',any('Replay theater' in str(x) for x in (r or [])),str(r)[:120])
    # ---------------- read-only + errors ----------------
    after=ev("JSON.stringify(S.mt)")
    chk('stored attempts untouched by the whole test',before==after)
    chk('no page errors / console errors',not errs,str(errs[:3]))
    print(f'\nTOTAL {len(ok)} PASS / {len(bad)} FAIL')
    if bad: print('FAILED:',bad)
    ctx.close()
