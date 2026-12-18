"""t32 - Part 2 on the real bundled backup: opportunity loss, priority, drill-down, recurrence."""
import shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    ud='/tmp/pw_p2';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/app/nexora-jee/www/index.html');pg.wait_for_timeout(11000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    r=pg.evaluate("""(()=>{const N=IC.all()[0],O=IC.opp.attempt(N);
      const sumTheo=O.rows.reduce((a,r)=>a+r.lost,0),dup=new Set(O.rows.map(r=>r.n)).size==O.rows.length;
      const bucketTheo=O.buckets.reduce((a,b)=>a+b.theo,0);
      const P=IC.opp.priority(),X=IC.opp.recurrence();
      return{T:N.T.lost,sumTheo,bucketTheo,dup,tot:O.tot,buckets:O.buckets.map(b=>[b.k,b.n,b.theo,Math.round(b.mid*10)/10]),
        ranked:P.rows.filter(x=>x.score!=null).length,needs:P.rows.filter(x=>x.score==null).length,top:P.rows.slice(0,3).map(x=>[x.ch,x.cat,Math.round(x.score*100)/100]),
        rec:{ev:X.events,rep:X.repeat,ch:X.byChapter.length},drill:!!IC.opp.chapter(P.rows[0].k)}})()""")
    for k,v in r.items(): print(k,v)
    print('theoretical adds up:',r['T']==r['sumTheo']==r['bucketTheo'])
    bad=[]
    for sec,sub in [('mist','opp'),('mist','rep'),('miss','pri'),('miss','mark'),('sum',None)]:
        pg.evaluate("MTA=S.mt[0].id;MTAT='ov';V='mta';R()");pg.evaluate(f"AN.sec='{sec}'"+(f";AN.sub['{sec}']='{sub}'" if sub else "")+";AN.drill=null;R()")
        pg.wait_for_timeout(400)
        x=pg.evaluate("({txt:(document.getElementById('anBody')||{innerText:''}).innerText.slice(0,110).replace(/\\n/g,' | '),len:(document.getElementById('anBody')||{innerText:''}).innerText.length,pend:/Planned/.test(document.querySelector('#m').innerText),err:/Something went wrong|failed to render/.test(document.querySelector('#m').innerText),ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})")
        print(sec,sub,x)
        if x['err'] or x['ov']>1 or x['len']<60: bad.append((sec,sub,x))
    pg.evaluate("MTA=S.mt[0].id;MTAT='ov';V='mta';AN.sec='miss';AN.sub.miss='pri';R()");pg.wait_for_timeout(300)
    pg.evaluate("anDrill(IC.opp.priority().rows[0].k)");pg.wait_for_timeout(300)
    x=pg.evaluate("({t:(document.getElementById('anBody')||{innerText:''}).innerText.slice(0,200),ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})");print('drill',x)
    for w in (320,768):
        pg.set_viewport_size({'width':w,'height':800});pg.wait_for_timeout(200)
        print(w,'overflow',pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth"))
    print('BAD',bad,'ERRS',errs)
    ctx.close()
