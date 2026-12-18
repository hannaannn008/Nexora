"""t33 - Part 3 on the real bundled backup: strategy engines, strategy memory, mission lifecycle, all screens."""
import shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    ud='/tmp/pw_p3';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/app/nexora-jee/www/index.html');pg.wait_for_timeout(11000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    r=pg.evaluate("""(()=>{const N=IC.all()[0],S=IC.strat;const sel=S.selection(N),al=S.allocation(N),ng=S.negrisk(N),ps=S.passes(N),od=S.order(),rv=S.review();
     const chk=sel.pick.every(i=>i.ev>0)&&sel.usedMin<=sel.budgetMin;
     return{sel:{pick:sel.pick.length,skip:sel.skip.length,unk:sel.unk.length,opt:sel.opt,act:sel.act,used:sel.usedMin,okBudget:chk},
      alloc:al.ok?al.scen.map(s=>[s.name.slice(0,12),s.lo,s.mid,s.hi]):al.why,
      neg:{be:Math.round(ng.scheme.be*100),below:ng.belowBreakEven.length,skipGain:ng.skipGain},passes:ps.passes.map(x=>[x.attempt,x.total,x.ev]),
      order:{ok:od.ok,n:od.rows.length,d:od.distinct},review:{ok:rv.ok,n:rv.n}}})()""")
    for k,v in r.items(): print(k,v)
    m=pg.evaluate("""(()=>{const N=IC.all()[0],M=IC.mission;const a=M.generate(N);
      const days=new Set(a.tasks.map(t=>t.due)).size,over=Object.values(a.tasks.reduce((o,t)=>(o[t.due]=(o[t.due]||0)+t.est,o),{})).filter(v=>v>a.budget).length;
      M.setTask(a.tasks[0].id,'done');a.tasks[1].due=M.add(M.today(),-2);const moved=M.replan();
      const st=M.status();const first=a.tasks.map(t=>t.title);
      const b=M.generate(N);return{n:a.tasks.length,days,overBudgetDays:over,moved,done:st.done,resched:a.tasks.find(t=>t.resched>0)?1:0,hist:IC.store().missionHist.length,
       ev:M.evalMission(b).verdict,tasks:first.slice(0,6)}})()""")
    for k,v in m.items(): print('mission',k,v)
    a=pg.evaluate("""(()=>{const N=IC.all()[0];const ok=IC.strat.adopt('skip_neg',N),dup=IC.strat.adopt('skip_neg',N);return{ok,dup,ev:IC.strat.evaluate().map(s=>s.verdict)}})()""");print('adopt',a)
    bad=[]
    for sec,subs in [('strat',['order','pass3','select','alloc','negrisk','review','cmp','eff']),('miss',['pri','mark','daily','sched','prac','recall','check','prevm','next'])]:
        for sub in subs:
            pg.evaluate("MTA=S.mt[0].id;MTAT='ov';V='mta';R()")
            pg.evaluate(f"AN.sec='{sec}';AN.sub['{sec}']='{sub}';AN.drill=null;R()");pg.wait_for_timeout(120)
            x=pg.evaluate("(()=>{const b=document.getElementById('anBody');const t=b?b.innerText:'';return{len:t.length,pend:/Planned ·/.test(t),err:/could not be built|hit a problem|Something went wrong/.test(document.body.innerText),ov:document.documentElement.scrollWidth-document.documentElement.clientWidth,h:t.slice(0,60).replace(/\\n/g,' | ')}})()")
            if x['err'] or x['pend'] or x['ov']>1 or x['len']<40: bad.append((sec,sub,x))
            print(sec,sub,x['len'],x['h'])
    for w in (320,768):
        pg.set_viewport_size({'width':w,'height':800});pg.wait_for_timeout(150)
        for sub in ('select','alloc','sched'):
            sec='strat' if sub!='sched' else 'miss'
            pg.evaluate(f"AN.sec='{sec}';AN.sub['{sec}']='{sub}';R()");pg.wait_for_timeout(100)
            ov=pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
            if ov>1: bad.append((w,sub,'overflow',ov))
    print('BAD',bad);print('ERRS',errs);ctx.close()
