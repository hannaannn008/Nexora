from common import *
import shutil
with sync_playwright() as p:
    shutil.rmtree('/tmp/pw12',ignore_errors=True)
    ctx=p.chromium.launch_persistent_context('/tmp/pw12',viewport={'width':1100,'height':800});pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(NEW);pg.wait_for_timeout(1500);ev=pg.evaluate;ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    # heavy data: 12 attempts across the bundled paper
    ev("""(()=>{const d=mtGet('jan22s1');for(let k=0;k<12;k++){const qs={};d.questions.forEach(q=>{const r=Math.random();qs[q.n]={vis:1,ans:r<.5?q.a:(r<.8?(q.ty=='num'?String(+q.a+2):(q.a%4)+1):null),mk:r>.9?1:0,t:Math.round(20000+Math.random()*150000),v:1+(r*3|0),hist:[],vs:[],ev:[]};});let sc=0,cor=0,inc=0,un=0;d.questions.forEach(q=>{const r=qs[q.n],c=r.ans!=null?mtCorrect(q,r.ans):null;sc+=mtMarks(d,q,c);c==null?un++:c?cor++:inc++});S.mt.push({id:'A'+k,tid:'jan22s1',name:d.name,ts:Date.now()-(12-k)*864e5,mode:'exam',alloc:108e5,used:9e6,qs,log:[],score:sc,max:300,cor,inc,un,att:cor+inc,active:8e6,bg:0})}})()""")
    for v,pre in [('home',''),('mt',"EAT='intel'"),('mt',"EAT='qiv'"),('mt',"EAT='hist'"),('mta',"MTA='A5';MTAT='ques'"),('mta',"MTA='A5';MTAT='chap'"),('mta',"MTA='A5';MTAT='time'")]:
        if pre: ev(pre)
        ms=ev(f"(()=>{{const t=performance.now();go('{v}');return Math.round(performance.now()-t)}})()");print(v,pre[:24],'render ms:',ms)
    ev("EAT='intel';go('mt')");
    for th in ['neural','pink','sketch','racer']:
        ev(f"S.set.theme='{th}';save();FXT='';EAT='avail';go('mt')");pg.wait_for_timeout(250);pg.screenshot(path=f'/tmp/arena_{th}.png')
    ev("S.set.theme='racer';FXT='';MTA='A5';MTAT='ov';go('mta')");pg.wait_for_timeout(300);pg.screenshot(path='/tmp/mta_racer.png',full_page=False)
    ev("S.set.theme='pink';FXT='';MTAT='time';R()");pg.wait_for_timeout(300);pg.screenshot(path='/tmp/mta_pink.png')
    ev("mtStart('jan22s1','exam')");pg.wait_for_timeout(800);pg.screenshot(path='/tmp/exam_final.png')
    print('ERRORS',errs[:3]);ctx.close()
