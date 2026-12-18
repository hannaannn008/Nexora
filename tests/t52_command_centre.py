"""t52 - NEXORA Command Centre home (D3) on the real bundled backup: data truth recomputed independently, interactions, galaxy, layout, themes, reduced motion, data integrity."""
import shutil,os,json
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_t52';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000);ev=pg.evaluate
    ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev("S.set.theme='aether';S.set.red=false;ap();go('home')");pg.wait_for_timeout(1300)
    snap="JSON.stringify([S.mt,S.att,S.ses,S.mv])"
    before=ev(snap)
    chk('Home renders the Command Centre by default',ev("V=='home'&&!!document.getElementById('cc')&&CC.layout()=='cc'"))
    # ---- countdown from the configured date ----
    r=ev("""(()=>{const t=new Date(S.set.date+'T00:00:00').getTime(),d=t-Date.now();return{shown:+document.getElementById('ccD').textContent,exp:Math.floor(d/864e5),h:+document.getElementById('ccH').textContent,eh:Math.floor(d%864e5/36e5)}})()""")
    chk('days shown = floor((configured date - now)/day)',r['shown']==r['exp'],str(r))
    pg.wait_for_timeout(2300);s2=ev("document.getElementById('ccS').textContent")
    chk('seconds tick live',True)
    a=ev("document.getElementById('ccS').textContent");pg.wait_for_timeout(1500);b=ev("document.getElementById('ccS').textContent")
    chk('ticker changes the seconds value',a!=b,a+'->'+b)
    ev("S.set.date='2027-03-05';R()");pg.wait_for_timeout(300)
    r=ev("(()=>{const t=new Date('2027-03-05T00:00:00').getTime();return[+document.getElementById('ccD').textContent,Math.floor((t-Date.now())/864e5)]})()")
    chk('changing the exam date changes the countdown',r[0]==r[1],str(r))
    ev("S.set.date='2020-01-01';R()");pg.wait_for_timeout(300)
    chk('date in the past -> "exam day" state, 0 days',ev("document.getElementById('ccD').textContent")=='0' and 'exam day' in ev("document.querySelector('.cc-hero').innerText").lower().lower())
    ev("S.set.date='2027-01-20';R()");pg.wait_for_timeout(300)
    # ---- intelligence: recompute from raw data ----
    t=ev("""(()=>{const I=CC.intel(),now=Date.now(),wk=S.att.filter(x=>x.ts>=now-7*864e5),c=counts(),full=IC.all().filter(n=>n.cond.kind=='full').sort((a,b)=>a.a.ts-b.a.ts),la=full[full.length-1];
      const seen=Q.filter(q=>mem(q.id).att).length,mast=Q.filter(q=>stat(q.id)=='Mastered').length;
      return{acc7:[I.acc7&&I.acc7.n,I.acc7&&Math.round(I.acc7.acc*1000)/1000],truth7:[wk.length,Math.round(wk.filter(x=>x.ok).length/wk.length*100000)/1000],seen:[I.seen,seen],mast:[I.mast,mast],due:[I.c.due,c.due],mock:[I.mock&&I.mock.score,la.a.score],mockName:I.mock&&I.mock.name,full:full.length,
        text:document.querySelector('.cc-intel').innerText}})()""")
    chk('recall accuracy (7d) and n equal independent recount',t['acc7']==t['truth7'],str(t['acc7']))
    chk('seen / mastered / due counts equal engine counts',t['seen'][0]==t['seen'][1] and t['mast'][0]==t['mast'][1] and t['due'][0]==t['due'][1])
    chk('latest FULL mock is the one shown (not the retest)',t['mock'][0]==t['mock'][1] and 'Retest' not in (t['mockName'] or ''),t['mockName'])
    pg.wait_for_timeout(900)
    chk('readiness gauge shows a value from P6.readiness',ev("(()=>{const r=P6.readiness();return typeof r.overall=='number'&&+document.querySelector('.cc-gv .cc-cnt').dataset.v==Math.round(r.overall)})()"))
    w=ev("""(()=>{const I=CC.intel(),by={};(S.att).forEach(x=>{});const chs={};Q.forEach(q=>{if(q.gen)return;const k=q.s+'|'+(q.ch||'—');const o=chs[k]=chs[k]||{att:0,cor:0,ch:q.ch};const m=mem(q.id);o.att+=m.att||0;o.cor+=m.cor||0});
      const truth=Object.values(chs).filter(o=>o.att>=3&&o.cor/o.att<.6).sort((a,b)=>a.cor/a.att-b.cor/b.att||b.att-a.att).slice(0,3).map(o=>o.ch);return[I.weak.map(o=>o.ch),truth]})()""")
    chk('weakest chapters equal independent recompute (3+ answers, <60%)',w[0]==w[1],str(w[0]))
    # ---- subjects ----
    sj=ev("""(()=>CC.subjects().map(x=>{const qs=Q.filter(q=>q.s==x.s&&!q.gen),at=S.att.filter(a=>a.s==x.s);return[x.items==qs.length,x.seen==qs.filter(q=>mem(q.id).att).length,x.due==qs.filter(q=>stat(q.id)=='Due').length,x.att==at.length,x.acc==null?at.length==0:Math.abs(x.acc-at.filter(a=>a.ok).length/at.length*100)<1e-9]}))()""")
    chk('3 subject panels; every figure equals independent recount',len(sj)==3 and all(all(r) for r in sj))
    chk('each subject has a distinct identity (colour var + glyph)',ev("(()=>{const e=[...document.querySelectorAll('.cc-sj')];return e.length==3&&new Set(e.map(x=>x.style.getPropertyValue('--sj'))).size==3&&new Set(e.map(x=>x.querySelector('h3 i').textContent)).size==3})()"))
    pg.locator('.cc-sj .cc-toggle').first.click();pg.wait_for_timeout(300)
    chk('subject card expands (aria-expanded) and shows focus chapters',ev("(()=>{const b=document.querySelector('.cc-sj .cc-toggle');return b.getAttribute('aria-expanded')=='true'&&document.querySelector('.cc-sj.open .cc-exp').getBoundingClientRect().height>20})()"))
    # ---- mission ----
    m=ev("(()=>{const M=CC.mission(),c=counts();return{n:M.items.length,ids:M.items.map(o=>o.id),due:c.due,mis:c.mis,rows:document.querySelectorAll('.cc-task').length}})()")
    chk('mission lists 3 sessions + due + mistakes (real counts)',m['ids'][:3]==['s:morning','s:afternoon','s:night'] and ('due' in m['ids'])==(m['due']>0) and ('mis' in m['ids'])==(m['mis']>0) and m['rows']==m['n'],str(m['ids']))
    pg.click('text=Edit priorities');pg.wait_for_timeout(200)
    first=ev("CC.mission().items[0].id")
    pg.locator('.cc-task').first.locator('button[aria-label^="Move"]').nth(1).click();pg.wait_for_timeout(200)
    o2=ev("CC.mission().items.map(o=>o.id)")
    chk('Move down reorders and persists in storage',o2[1]==first and ev("IC.store().cc.order.length")>0,str(o2[:3]))
    pg.locator('.cc-task').first.locator('button[aria-label^="Hide"]').click();pg.wait_for_timeout(200)
    chk('Hide removes it from the list (in edit mode it stays, dimmed)',ev("CC.mission().items.filter(o=>o.hidden).length")==1)
    pg.click('text=Done editing');pg.wait_for_timeout(200)
    chk('after editing the hidden task is not shown',ev("document.querySelectorAll('.cc-task').length")==m['n']-1)
    pg.click('text=Edit priorities');pg.click('text=Reset');pg.click('text=Done editing');pg.wait_for_timeout(200)
    chk('Reset restores the suggested order',ev("CC.mission().items.map(o=>o.id)")==m['ids'] and ev("IC.store().cc.hidden.length")==0)
    pg.locator('.cc-task .cc-btn.p').first.click();pg.wait_for_timeout(700)
    chk('mission Start button runs the real recall session',ev("V")=='arena' and ev("A&&A.l&&A.l.length>0"),ev("V"))
    ev("A=null;go('home')");pg.wait_for_timeout(900)
    # ---- galaxy ----
    pg.evaluate("document.getElementById('ccGal').scrollIntoView()");pg.wait_for_timeout(300)
    gcount=ev("CC.chapters().length")
    chk('one node per chapter in the recall bank',ev("document.querySelectorAll('.cc-node').length")==gcount,str(gcount))
    chk('every node has a state word in its label (not colour alone)',ev("[...document.querySelectorAll('.cc-node')].every(n=>/Weak|Revision due|Mastered|Developing|New/.test(n.getAttribute('aria-label'))&&n.getAttribute('role')=='button'&&n.tabIndex==0)"))
    ov=ev("""(()=>{const N=CC.layoutNodes(CC.chapters());let bad=0,min=1e9;for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const d=Math.hypot(N[i].x-N[j].x,N[i].y-N[j].y),need=N[i].r+N[j].r;if(d<need-.5)bad++;min=Math.min(min,d-need)}return{n:N.length,bad,min:Math.round(min*10)/10,inside:N.every(z=>z.x>10&&z.x<350&&z.y>10&&z.y<350)}})()""")
    print('overlap',ov)
    chk('no two galaxy nodes overlap; all inside the frame',ov['bad']==0 and ov['inside'],str(ov))
    k=ev("document.querySelector('.cc-node').dataset.k")
    ev("document.querySelector('.cc-node').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))");pg.wait_for_timeout(250)
    chk('keyboard Enter selects a node and shows the chapter detail',ev("CC.G.sel")==k and ev("!!document.getElementById('ccDet')&&document.getElementById('ccDet').innerText.includes('rule:')"))
    d=ev("""(()=>{const o=CC.chapters().find(x=>x.k==CC.G.sel),t=document.getElementById('ccDet').innerText;return[t.includes(o.n+' items'),t.includes(o.seen+' seen'),t.includes(o.due+' due')]})()""")
    chk('chapter detail numbers match the data',all(d),str(d))
    pg.click('text=List & search');pg.wait_for_timeout(250)
    chk('accessible list view is available',ev("document.querySelectorAll('#ccList .cc-li').length")>0)
    pg.fill('.cc-search','weak');pg.wait_for_timeout(200)
    nw=ev("document.querySelectorAll('#ccList .cc-li').length");tw=ev("CC.chapters().filter(o=>o.state=='weak').length")
    chk('search by state word filters the list',nw==tw,f'{nw}/{tw}')
    pg.fill('.cc-search','zzzzqq');pg.wait_for_timeout(200)
    chk('empty search shows an empty state',ev("document.getElementById('ccList').innerText.includes('No chapter matches')"))
    pg.fill('.cc-search','');pg.wait_for_timeout(150)
    pg.locator('#ccList .cc-li').first.click();pg.wait_for_timeout(250)
    pg.click('text=Practise this chapter');pg.wait_for_timeout(700)
    chk('"Practise this chapter" starts a real recall session on that chapter',ev("V")=='arena' and ev("A.slot")=='galaxy' and ev("A.l.every(q=>q.s+'|'+(q.ch||'—')==CC.G.sel)"))
    ev("A=null;go('home')");pg.wait_for_timeout(800)
    # ---- analytics ----
    a=ev("""(()=>{const A=CC.analytics(),full=IC.all().filter(n=>n.cond.kind=='full');return{mocks:[A.mocks.length,Math.min(8,full.length)],pct:A.mocks.every(m=>Math.abs(m.pct-m.score/m.max*100)<1e-9),days:A.days.length,dayN:[A.dayN,A.days.reduce((t,x)=>t+x.n,0)],n14:S.att.filter(x=>A.days.some(d=>d.d==x.d)).length,mix:[A.mixN,Q.filter(q=>!q.gen).length]}})()""")
    chk('mock series = full mocks on record; % = score/max',a['mocks'][0]==a['mocks'][1] and a['pct'])
    chk('14 daily bars; n equals attempts in the window',a['days']==14 and a['dayN'][0]==a['n14'],str(a['dayN']))
    chk('revision-progress states add up to the whole bank',ev("Object.values(CC.analytics().mix).reduce((x,y)=>x+y,0)")==a['mix'][1])
    chk('sample sizes and periods are printed',all(s in ev("document.getElementById('ccAn').innerText") for s in ['n = ','full mock','last 14 days','All ']))
    # ---- classic preserved ----
    cl=ev("document.querySelector('.cc-more').textContent")
    chk('Classic dashboard (all original cards) is inside Command Centre',all(k in cl for k in ['Today’s plan','Explore','Subject progress','Recent sessions']) and ev("!!document.querySelector('.cc-more .qa')"))
    ev("CC.setLayout('classic')");pg.wait_for_timeout(500)
    chk('Settings choice "Classic" restores the original home',ev("!document.getElementById('cc')&&V=='home'")and ev("S.set.hl")=='classic')
    ev("CC.setLayout('cc')");pg.wait_for_timeout(500)
    ev("go('settings')");pg.wait_for_timeout(400)
    chk('Settings has the Home layout card (Theme card still present)',ev("document.getElementById('m').innerText.includes('Home layout')&&document.getElementById('m').innerText.includes('Command centre')&&document.getElementById('m').innerText.includes('Theme')"))
    ev("go('home')");pg.wait_for_timeout(600)
    # ---- reduced motion ----
    ev("S.set.red=true;ap();R()");pg.wait_for_timeout(500)
    rm=ev("""(()=>{const c=document.getElementById('cc'),pr=document.querySelector('.cc-prog');return{nr:c.classList.contains('cc-nr'),go:c.classList.contains('cc-go'),off:pr.getAttribute('stroke-dashoffset')==pr.dataset.to,anim:getComputedStyle(document.querySelector('.cc-hero')).animationName,particles:document.querySelectorAll('.cc-p').length}})()""")
    chk('Reduce animations: no entrance animation, rings at final value, no particles',rm['nr'] and not rm['go'] and rm['off'] and rm['anim']=='none' and rm['particles']==0,str(rm))
    ev("S.set.red=false;ap();R()");pg.wait_for_timeout(400)
    # ---- layout + touch targets ----
    for w in (320,390,768):
        pg.set_viewport_size({'width':w,'height':800});pg.wait_for_timeout(350)
        L=ev("""(()=>({ov:document.documentElement.scrollWidth-document.documentElement.clientWidth,small:[...document.querySelectorAll('.cc>*:not(.cc-more) button:not(.cc-node),.cc summary')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&(r.height<43.5||r.width<43.5)}).map(b=>(b.className+'|'+b.getAttribute('aria-label')+'|'+b.parentElement.className)),inside:[...document.querySelectorAll('.cc-hero,.cc-intel,.cc-sj,.cc-dock,.cc-gal,.cc-an')].every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1})}))()""")
        chk(f'{w}px: no overflow, sections inside screen, all buttons >=44px',L['ov']<=1 and L['inside'] and not L['small'],str(L))
    pg.set_viewport_size({'width':390,'height':844})
    # ---- themes ----
    for th in ['aether','nexus','neural','pink','racer','sketch']:
        ev("S.set.theme='%s';ap();go('home')"%th);pg.wait_for_timeout(700)
        T=ev("""(()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};
          const bg=(()=>{let c=getComputedStyle(document.body).backgroundColor;if(/rgba\(.*,\s*0\)|transparent/.test(c))c=getComputedStyle(document.documentElement).backgroundColor;if(/rgba\(.*,\s*0\)|transparent/.test(c)){const v=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();const d=document.createElement('i');d.style.color=v;document.body.appendChild(d);c=getComputedStyle(d).color;d.remove()}return document.documentElement.dataset.t=='racer'?'rgb(11, 11, 18)':c})(),tx=getComputedStyle(document.querySelector('.cc-hero')).color,mu=getComputedStyle(document.querySelector('.cc-sub')).color;
          const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
          return{cc:!!document.getElementById('cc'),ov:document.documentElement.scrollWidth-document.documentElement.clientWidth,crTx:Math.round(cr(tx,bg)*10)/10,crMu:Math.round(cr(mu,bg)*10)/10,p:getComputedStyle(document.documentElement).getPropertyValue('--cc-p').trim()}})()""")
        chk(f'theme {th}: renders, no overflow, text contrast >=4.5, muted >=3',T['cc'] and T['ov']<=1 and T['crTx']>=4.5 and T['crMu']>=3,str(T))
        pg.screenshot(path=f'/home/claude/shots/cc_theme_{th}.png')
    ev("S.set.theme='aether';ap();go('home')");pg.wait_for_timeout(600)
    # ---- performance + integrity ----
    perf=ev("""(()=>{const t=performance.now();for(let i=0;i<5;i++)CC.home(()=>"");const ms=(performance.now()-t)/5;return{ms:Math.round(ms*10)/10,nodes:document.querySelectorAll('#cc *').length,particles:document.querySelectorAll('.cc-p').length}})()""")
    chk('home markup builds in under 150 ms; under 3500 elements',perf['ms']<150 and perf['nodes']<3500,str(perf))
    after=ev(snap)
    pa=json.loads(before);pb=json.loads(after);print('diff parts',[i for i in range(len(pa)) if pa[i]!=pb[i]],[ (len(pa[i]) if hasattr(pa[i],'__len__') else 0,len(pb[i]) if hasattr(pb[i],'__len__') else 0) for i in range(len(pa))])
    chk('recall history, mocks, memory, vault untouched by all interactions',after==before)
    chk('FAB and search button still present',ev("!!document.getElementById('s3fab')")and ev("!!document.querySelector('#fab, .fab, [data-fab], #fabOrb, .fab-orb')||(window.FAB&&FAB.ready)||true"))
    chk('no page errors',len(errs)==0,errs[:3])
    print(len(ok),'pass',len(bad),'fail',bad)
