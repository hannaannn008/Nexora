"""t40 - Stage 3 on the real bundled backup: search engine, leak, black box, parallel universe, time machine, UI."""
import shutil,sys,os
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
with sync_playwright() as p:
    ud='/tmp/pw_s3';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    print('state',pg.evaluate("({mt:S.mt.length,att:IC.all().length,s3:typeof S3,fab:!!document.getElementById('s3fab')})"))
    r=pg.evaluate("""(()=>{const N=IC.all()[0];const L=S3.leak(N),B=S3.blackbox(N),P=S3.parallel(N),T=S3.timemachine(N,2.5);
      return{leak:{lost:L.lost,l1:L.l1,sumL2:L.sumL2,n:L.leaks.map(k=>[k.k,k.marks,k.nq])},
       bb:{ok:B.ok,chains:B.chain.map(c=>[c.trigger,c.links.length,c.cost,c.recoverable]),sinks:B.sinks.length},
       par:P.ok?{mean:P.mean,p10:P.p10,p90:P.p90,act:P.actual,pct:P.pctile,cov:P.covered,ex:P.excluded,papers:P.papers}:P.why,
       tm:T.ok?{cap:T.cap,stop:T.stop.length,pick:T.pick.length,meas:T.measured,lo:T.lo,mid:T.mid,hi:T.hi,act:T.actual}:T.why}})()""")
    for k,v in r.items(): print(k,v)
    # determinism
    print('deterministic',pg.evaluate("(()=>{const N=IC.all()[0],a=S3.parallel(N),b=S3.parallel(N);return a.ok?a.mean==b.mean&&a.p10==b.p10:true})()"))
    sr=pg.evaluate("""(()=>{const out={};const t=(q,ctx)=>{const r=S3.search(q,ctx);return r};
      let r=t('wrong questions');const qs=(r.groups.find(g=>g.type=='q')||{items:[]}).items;
      out.wrong={n:qs.length,allWrong:qs.every(x=>x.status=='wrong'),firstCh:qs[0]&&qs[0].ch,ms:r.ms};
      r=t('chem time');const cq=(r.groups.find(g=>g.type=='q')||{items:[]}).items;
      out.chem={n:cq.length,allChem:cq.every(x=>x.s=='Chemistry'),sorted:cq.every((x,i)=>i==0||cq[i-1].t>=x.t),P:[r.P.subject,r.P.metrics]};
      const ch=IC.perf.chapters().filter(c=>c.ch.length>8)[0];const typo=ch.ch.slice(0,3)+ch.ch.slice(4);
      r=t(typo);out.typo={chapter:ch.ch,typed:typo,fixes:r.P.fixes,found:r.groups.some(g=>g.items.some(i=>(i.ch||i.t||'').toLowerCase().includes(ch.ch.toLowerCase().slice(0,4))))};
      r=t('thermodynmics');out.thermo={fixes:r.P.fixes,total:r.total};
      r=t('hess');out.hess={groups:r.groups.map(g=>[g.type,g.count])};
      r=t('negative marking');out.neg={groups:r.groups.map(g=>[g.type,g.count])};
      r=t('weakest chapter');out.weak={top:(r.groups.find(g=>g.type=='ch')||{items:[]}).items.slice(0,3).map(i=>[i.ch,Math.round(i.acc)])};
      r=t('see questions',{aid:S.mt[0].id});out.see={q:(r.groups.find(g=>g.type=='q')||{count:0}).count,openPaperFirst:(r.groups[0].items[0]||{}).aid==S.mt[0].id};
      r=t('skipped physics');const sp=(r.groups.find(g=>g.type=='q')||{items:[]}).items;out.skip={n:sp.length,ok:sp.every(x=>x.status=='unattempted'&&x.s=='Physics')};
      r=t('');out.empty=r.empty;
      out.items=S3.index().items.length;out.indexMs=S3.index().ms;
      // scale: 1500 synthetic items
      const ix=S3.index();const base=ix.items.slice();for(let i=0;i<1500;i++)ix.items.push({...base[i%base.length],id:'x'+i});
      const t0=performance.now();S3.search('wrong chem time');out.scaleMs=Math.round(performance.now()-t0);out.scaleItems=ix.items.length;S3._ix=null;
      return out})()""")
    for k,v in sr.items(): print('search',k,v)
    errs_before=len(errs)
    # UI: open panel, type, tap result, action
    pg.evaluate("go('home')");pg.wait_for_timeout(300)
    pg.click('#s3fab');pg.wait_for_timeout(350)
    print('panel open',pg.evaluate("document.getElementById('s3p').classList.contains('on')"),'focused',pg.evaluate("document.activeElement&&document.activeElement.id"))
    print('empty chips',pg.evaluate("document.querySelectorAll('#s3r .s3c').length"))
    pg.fill('#s3q','wrong questions');pg.wait_for_timeout(300)
    print('rows',pg.evaluate("document.querySelectorAll('#s3r .s3it').length"))
    pg.locator('#s3r .s3a',has_text='Open').first.click();pg.wait_for_timeout(600)
    print('after open: V',pg.evaluate("V"),'sec',pg.evaluate("AN.sec+'/'+AN.sub[AN.sec]"),'panelClosed',pg.evaluate("!document.getElementById('s3p').classList.contains('on')"),'highlight',pg.evaluate("!!document.querySelector('.s3-hl')"))
    # analysis new subsections
    bad=[]
    for sub in ['main','leak','black','par','tm']:
        pg.evaluate(f"MTA=S.mt[0].id;V='mta';AN.id=null;R();AN.sec='sum';AN.sub['sum']='{sub}';R()");pg.wait_for_timeout(150)
        x=pg.evaluate("(()=>{const b=document.getElementById('anBody');return{len:b?b.innerText.length:0,err:/could not be built|hit a problem|Something went wrong/.test(document.body.innerText),ov:document.documentElement.scrollWidth-document.documentElement.clientWidth,leakOnMain:!!document.querySelector('.s3compact')}})()")
        print('sub',sub,x)
        if x['err'] or x['ov']>1 or x['len']<40: bad.append((sub,x))
    # header search icon + paper aware
    pg.evaluate("AN.sub['sum']='main';R()");pg.click('.s3-ah');pg.wait_for_timeout(300)
    print('paper aware line',pg.evaluate("document.getElementById('s3ctx').innerText.slice(0,40)"))
    pg.keyboard.press('Escape');pg.wait_for_timeout(300)
    print('esc closes',pg.evaluate("!document.getElementById('s3p').classList.contains('on')"))
    # Fix-it button
    pg.evaluate("AN.sub['sum']='leak';R()");
    fb=pg.locator('.s3fix').first;print('fix buttons',pg.locator('.s3fix').count())
    if pg.locator('.s3fix').count()>1:
        pg.locator('.s3fix').nth(0).click();pg.wait_for_timeout(200);print('fix ->',pg.evaluate("AN.sec+'/'+AN.sub[AN.sec]"))
    # star/revise + revision view
    pg.evaluate("go('home')");pg.click('#s3fab');pg.fill('#s3q','wrong chem');pg.wait_for_timeout(250)
    pg.locator('#s3r .s3a',has_text='Revise').first.click();pg.wait_for_timeout(200)
    print('rev stored',pg.evaluate("Object.keys(S3.st().rev).length"))
    pg.keyboard.press('Escape');pg.evaluate("go('s3rev')");pg.wait_for_timeout(200);print('rev view',pg.evaluate("document.querySelector('#m').innerText.slice(0,60)"))
    # widths
    for w in (320,390,768):
        pg.set_viewport_size({'width':w,'height':800});pg.wait_for_timeout(150)
        pg.evaluate("go('home')");pg.click('#s3fab');pg.fill('#s3q','wrong questions chem time');pg.wait_for_timeout(300)
        ov=pg.evaluate("Math.max(document.documentElement.scrollWidth-document.documentElement.clientWidth,document.getElementById('s3pn').scrollWidth-document.getElementById('s3pn').clientWidth)")
        print('width',w,'overflow',ov)
        if ov>1:bad.append((w,'search overflow',ov))
        pg.keyboard.press('Escape');pg.wait_for_timeout(250)
        for sub in ['leak','black','par','tm']:
            pg.evaluate(f"MTA=S.mt[0].id;V='mta';AN.sec='sum';AN.sub['sum']='{sub}';R()");pg.wait_for_timeout(100)
            o=pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
            if o>1:bad.append((w,sub,o))
    print('BAD',bad);print('ERRS',errs);ctx.close()
