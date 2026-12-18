from common import *
import subprocess,os
with sync_playwright() as p:
    ctx,pg,errs=boot(p)
    ev=pg.evaluate; pg.evaluate("S.set.blind='off';save()")
    # ---- confusion pairs + contrast drill
    ev("go('pairs')");print('pairs view',len(ev("document.body.innerText")))
    ev("pairDrill('cw')");print('contrast drill q:',ev("A.l[0].q"),'| options',ev("A.l[0].o"))
    for k in range(2): answer_one(pg,correct=False,conf=2); next_q(pg)
    ev("go('pairs')");ev("PO='cw'");ev("R()");print('table shown',('Zn–Hg' in ev("document.body.innerText")))
    ev("PO=null;go('pairs')");print("flagged score cw",ev("pairScore(CONF_SEED[0]).score"))
    ev("document.getElementById('pn_a').value='Series';document.getElementById('pn_b').value='Shunt';document.getElementById('pn_r').value='carries same current | yes | no | a\\nhas same voltage | no | yes | b';pairAdd()")
    print('manual pair:',ev("S.cp.length"),ev("cpQuestions(S.cp[0]).length"))
    # ---- retention check: fake mastered
    ev("Q.slice(0,8).forEach(q=>{S.mem[q.id]={att:5,cor:5,rep:4,int:30,ease:2.6,next:addD(20),last:addD(-10),lt:Date.now()-10*864e5,mist:0,conf:2,wm:1}})")
    print('retDue',ev("JSON.stringify(retDue())"))
    ev("go('retain')");ev("retStart()");print('retention session slot',ev("A.slot"),'n',ev("A.l.length"))
    for k in range(ev("A.l.length")):
        answer_one(pg,correct=(k%2==0),conf=2); next_q(pg)
    print('S.rt',ev("JSON.stringify(S.rt.map(r=>({n:r.n,ok:r.ok})))"),'| wrong ones lost mastery:',ev("Q.slice(0,8).filter(q=>mem(q.id).int<21).length>0"))
    ev("go('retain')");print('retain view mentions retained %:',('retained' in ev("document.body.innerText")))
    # slow recall
    ev("Q.slice(8,12).forEach(q=>{S.mem[q.id]={att:3,cor:2,rep:1,int:2,ease:2.4,next:addD(1),last:day(),lt:Date.now(),mist:1,tn:3,tm:90000,avg:30000,mn:20000,mx:45000}})")
    print('slow list',ev("slowList().length"));ev("go('retain')");print('slow shown',('Slow Recall Repair' in ev("document.body.innerText")))
    # weakness radar
    ev("go('radar')");print('radar text',ev("document.body.innerText.slice(0,200).replace(/\\n/g,' | ')"))
    # best time insufficient
    print('bestTime',ev("bestTime().ok"),ev("bestTime().msg||''")[:60])
    # ---- planner
    ev("S.pl={total:2000,done:800,buffer:5,daily:80,hrs:3};S.set.date=addD(35);save()");pc=ev("planCalc()")
    print('planner:',pc['remaining'],pc['daysLeft'],round(pc['req'],1),pc['status'],'newT',pc['newT'],'over',pc['over'])
    ev("go('planner')");print('planner view ok',('Week plan' in ev("document.body.innerText")))
    ev("S.pl.done=2000;");print('completed ->',ev("planCalc().status"))
    ev("S.pl={}")
    # ---- mocks
    ev("go('mocks')")
    for i,(n,pp,cc,mm) in enumerate([('Mock 1',60,70,50),('Mock 2',80,75,66)]):
        ev(f"document.getElementById('mk_n').value='{n}';document.getElementById('mk_d').value='2026-11-0{i+1}';document.getElementById('mk_p').value={pp};document.getElementById('mk_c').value={cc};document.getElementById('mk_m').value={mm};document.getElementById('mk_a').value=60;document.getElementById('mk_o').value={36+i*6};document.getElementById('mk_i').value={24-i*6};document.getElementById('mk_u').value=15;document.getElementById('mk_ti').value=170;mkAdd()")
        ev("document.getElementById('mm_c').value='Rotational Motion';mkMist(MKO)");ev("go('mocks')") if False else None
        ev("MKO=null;R()")
    print('mocks',ev("S.mk.map(t=>t.name+':'+mkTot(t))"))
    ev("MKO=S.mk[1].id;R()");t=ev("document.body.innerText");print('detail shows recs:',('Next-mock recommendations' in t),'no AIR claim:',('No percentile' in t),'compare:', 'Compared with Mock 1' in t)
    ev("MKO=null;R()");print('chart svg:',ev("!!document.querySelector('#m svg polyline')"))
    # ---- syllabus
    ev("go('syl')");print('syllabus coverage line:',ev("document.body.innerText.match(/Chapters with questions: [^\\n]+/)[0]"))
    print('matching demo q:',ev("JSON.stringify(Q.slice(0,5).map(q=>[q.ch,sylMatch(q)&&sylMatch(q).ch]))"))
    print('ERRORS',errs[:6]);ctx.close()
