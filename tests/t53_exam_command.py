"""t53 - Exam Command Centre: calendar, 5PM switch, fixed blocks, generator, records, chapters, notifications (mock native plugin), backup, themes, overflow."""
import shutil,os,json,sys
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
BK=sys.argv[1] if len(sys.argv)>1 else '/mnt/user-data/uploads/DOC-20261202-WA0005_.json'
ok=[];bad=[]
def chk(n,c,x=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,x)
MOCK="""
(()=>{window.__N={pending:[],actions:null,listeners:{},cancelled:[],delivered:[]};
const L={checkPermissions:async()=>({display:'granted'}),requestPermissions:async()=>({display:'granted'}),registerActionTypes:async(o)=>{__N.actions=o.types},createChannel:async()=>{},
checkExactNotificationSetting:async()=>({exact_alarm:'granted'}),getPending:async()=>({notifications:__N.pending.map(n=>({id:n.id,title:n.title,body:n.body}))}),
getDeliveredNotifications:async()=>({notifications:[]}),removeDeliveredNotifications:async()=>{},
cancel:async(o)=>{o.notifications.forEach(c=>{__N.cancelled.push(c.id);__N.pending=__N.pending.filter(n=>n.id!=c.id)})},
schedule:async(o)=>{o.notifications.forEach(n=>{__N.pending=__N.pending.filter(p=>p.id!=n.id);__N.pending.push(n)})},
addListener:(e,f)=>{__N.listeners[e]=f}};
window.Capacitor={isNativePlatform:()=>true,Plugins:{LocalNotifications:L,App:{minimizeApp:()=>{window.__min=1}}}};})();
"""
with sync_playwright() as p:
    ud='/tmp/pw_t53';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.add_init_script(MOCK)
    pg.goto(URL);pg.wait_for_timeout(5000);ev=pg.evaluate
    ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    # restore the user's real backup first (existing data must survive)
    txt=open(BK).read()
    r=ev("(t)=>{const v=validateBackup(t);return v.err?v.err:{att:v.info.att,xc:Object.keys(v.data.examCommand||{}).length}}",txt)
    chk('real backup validates and migrates (examCommand added)',isinstance(r,dict) and r['att']>0,str(r))
    ev("(t)=>{BK.pv=validateBackup(t);S=BK.pv.data;rq();save();return 1}",txt);ev("XC.norm();XC.recompute()")
    att=ev("S.att.length");chk('existing attempts preserved after restore',att==r['att'],str(att))
    chk('calendar seeded: 4 PT + 10 FT',ev("XC.X().calendar.filter(e=>e.type=='PT').length==4&&XC.X().calendar.filter(e=>e.type=='FT').length==10"))
    chk('exact PT-1 date/syllabus',ev("(()=>{const e=XC.exam('PT-1');return e.date=='2026-12-07'&&e.syllabus.Physics.length==7&&e.syllabus.Chemistry.length==5&&e.syllabus.Mathematics[6]=='Binomial Theorem'})()"))
    chk('PT-4 syllabus 6/5/7, FT full syllabus = union',ev("(()=>{const e=XC.exam('PT-4');const f=XC.syllabus(XC.exam('FT-1'));return e.syllabus.Physics.length==6&&e.syllabus.Chemistry.length==5&&e.syllabus.Mathematics.length==7&&f.Physics.length==7+5+7+6&&XC.exam('FT-10').date=='2027-01-17'})()"))
    chk('fixed blocks: holiday 7 slots, school 4, totals from the exact times',ev("XC.BLOCKS.holiday.length==7&&XC.BLOCKS.school.length==4&&XC.TOTAL.holiday==745&&XC.TOTAL.school==365"))
    # ---- 5 PM transition ----
    def at(y,m,d,h,mi):return ev(f"XC._now=new Date({y},{m-1},{d},{h},{mi}).getTime();XC.active().id")
    chk('06 Dec: PT-1 active',at(2026,12,6,12,0)=='PT-1')
    chk('07 Dec 16:59:  still PT-1',at(2026,12,7,16,59)=='PT-1')
    chk('07 Dec 17:00: PT-2 active, PT-1 due for confirmation',at(2026,12,7,17,0)=='PT-2' and ev("XC.pendingExamConfirms().map(e=>e.id).includes('PT-1')"))
    chk('next exam never early (07 Dec 09:00 is PT-1)',at(2026,12,7,9,0)=='PT-1')
    chk('FT-10 17 Jan 17:00 -> JEE Main',at(2027,1,17,17,0)=='JEE')
    # ---- 02 Dec 04:00: nothing classified ----
    at(2026,12,2,4,0)
    chk('unclassified day: no schedule generated, nothing assumed',ev("XC.mode('2026-12-02')==null&&!XC.sched('2026-12-02')"))
    ev("XCN.sync()");pg.wait_for_timeout(600)
    n=ev("__N.pending.map(n=>({id:n.id,t:n.title,b:n.body,a:n.actionTypeId,at:+new Date(n.schedule.at)}))")
    prompts=[x for x in n if x['t']=='NEXORA — DAILY SCHEDULE ACTIVATION']
    chk('5:00 AM prompt scheduled for each future day (exact text)',len(prompts)==7 and all(x['b']=="Is today a school day or a holiday? Your study schedule is waiting." for x in prompts),str(len(prompts)))
    chk('prompts fire at exactly 05:00 local',all(ev(f"(()=>{{const d=new Date({x['at']});return d.getHours()==5&&d.getMinutes()==0}})()") for x in prompts))
    chk('action types registered (HOLIDAY/SCHOOL, YES/NO)',ev("JSON.stringify(__N.actions)").count('HOLIDAY')>=1 and 'YES' in ev("JSON.stringify(__N.actions)") and 'NO' in ev("JSON.stringify(__N.actions)"))
    chk('ids unique, inside reserved range',len({x['id'] for x in n})==len(n) and all(1000000<=x['id']<2000000 for x in n))
    chk('existing reminders (101-106) untouched by sync',ev("(()=>{__N.pending.push({id:101,title:'x',body:'y'});return 1})()")==1)
    ev("XCN.sync()");pg.wait_for_timeout(400);chk('sync does not cancel foreign id 101',ev("__N.pending.some(n=>n.id==101)"))
    # ---- 5:xx AM: choose HOLIDAY via notification action ----
    at(2026,12,2,5,1)
    ev("""document.dispatchEvent(new Event('visibilitychange'));XCN.noMinimize=false;__N.listeners.localNotificationActionPerformed({actionId:'HOLIDAY',notification:{id:1,extra:{nx:1,t:'day',date:'2026-12-02'}}})""");pg.wait_for_timeout(1200)
    chk('notification action saved HOLIDAY for today',ev("XC.mode('2026-12-02')=='holiday'"))
    chk('schedule generated (7 sessions) immediately',ev("XC.sched('2026-12-02').sessions.length==7"))
    chk('no session exceeds fixed block; total == 745',ev("XC.view('2026-12-02').total==745"))
    s=ev("XC.view('2026-12-02').sessions.map(s=>[s.start,s.end,XC.label(s),s.cat])")
    print(s)
    chk('exam-prep sessions show only "Study time for PT-1" (no topics)',all(x[2]=='Study time for PT-1' for x in s if x[3]=='A') and any(x[3]=='A' for x in s))
    chk('unfinished chapters named with task',any(' — Concept Learning' in x[2] for x in s))
    chk('no chapter in consecutive sessions',all(not(s[i][2]==s[i+1][2] and s[i][3]!='A') for i in range(len(s)-1)))
    chk('5:20 reminder for today cancelled, session-end notifications scheduled',ev("(()=>{const ids=__N.pending.map(n=>n.id);return !__N.pending.some(n=>n.title=='NEXORA — SCHEDULE STILL WAITING'&&n.extra.date=='2026-12-02')&&__N.pending.filter(n=>n.actionTypeId=='NX_SESSION'&&n.extra.date=='2026-12-02').length==7})()"))
    sess=ev("__N.pending.filter(n=>n.actionTypeId=='NX_SESSION'&&n.extra.date=='2026-12-02').map(n=>n.body)")
    chk('session text matches spec',"Did you complete Session 1 (5:30 AM – 7:30 AM)?" in sess,str(sess[:2]))
    pg.wait_for_timeout(600);chk('app sent to background after action',ev("window.__min===1"))
    # mode correction -> school
    ev("XC.setMode('2026-12-02','school','app')");ev("XCN.sync()");pg.wait_for_timeout(600)
    chk('switching to school regenerates: 4 sessions; outdated holiday notifications cancelled',ev("XC.sched('2026-12-02').sessions.length==4&&__N.pending.filter(n=>n.actionTypeId=='NX_SESSION'&&n.extra.date=='2026-12-02').length==4"))
    ev("XC.setMode('2026-12-02','holiday','app')")
    # ---- record sessions ----
    at(2026,12,2,7,31)
    ev("__N.listeners.localNotificationActionPerformed({actionId:'YES',notification:{id:2,extra:{nx:1,t:'sess',date:'2026-12-02',key:'0530'}}})");pg.wait_for_timeout(800)
    chk('YES saved as done with timestamp',ev("XC.rec('2026-12-02','0530').status=='done'&&XC.rec('2026-12-02','0530').at>0"))
    chk('completed session no longer notified',ev("!__N.pending.some(n=>n.extra&&n.extra.key=='0530'&&n.extra.date=='2026-12-02')"))
    chk('chapter minutes updated from completion',ev("(()=>{const s=XC.sched('2026-12-02').sessions[0];return s.chId?XC.chapters().find(c=>c.id==s.chId).mins[s.tk]==120:true})()"))
    at(2026,12,2,10,55)
    before=ev("JSON.stringify(XC.sched('2026-12-02').sessions.slice(0,2))")
    ev("__N.listeners.localNotificationActionPerformed({actionId:'NO',notification:{id:3,extra:{nx:1,t:'sess',date:'2026-12-02',key:'0830'}}})");pg.wait_for_timeout(800)
    chk('NO saved as missed, not counted completed',ev("XC.rec('2026-12-02','0830').status=='missed'&&XC.view('2026-12-02').nDone==1&&XC.view('2026-12-02').nMissed==1"))
    chk('recorded sessions unchanged by re-plan',ev("JSON.stringify(XC.sched('2026-12-02').sessions.slice(0,2))")==before)
    chk('stale duplicate action ignored (already recorded)',ev("XC.setRec('2026-12-02','0830','done','notification').ok===false"))
    chk('completion math: done/missed/pending minutes',ev("(()=>{const v=XC.view('2026-12-02');return v.doneMin==120&&v.missedMin==140&&v.total==745&&v.doneMin+v.missedMin+v.pendMin==745})()"))
    chk('day record survives reload of state (persisted)',ev("(async()=>{await flush();const o=await idbGet('st');return !!o.examCommand.sessionRecords['2026-12-02']['0530']})()"))
    # ---- chapters: explicit confirmation ----
    chk('7 unfinished chapters seeded',ev("XC.chapters().length==7&&XC.chapters().every(c=>c.examId=='PT-4')"))
    chk('cannot skip milestones',ev("XC.confirmStage('ray',3).ok===false"))
    ev("XC.confirmStage('ray',2)");chk('explicit confirm moves stage; never mastered by sessions',ev("XC.chapters().find(c=>c.id=='ray').stage==2&&XC.chapters().every(c=>c.stage<5)"))
    # ---- feasibility ----
    chk('projection finishes all seven before PT-4 deadline',ev("XC.project().allOk"),ev("XC.project().finishAll"))
    ev("XC.setEstimate('ray',5000,5000,5000)");chk('impossible workload warns, no completion date claimed',ev("XC.project().impossible&&XC.project().finishAll==null"))
    ev("XC.setEstimate('ray',420,180,120)")
    # ---- next day recovery summary ----
    at(2026,12,3,5,30);ev("XC.setMode('2026-12-03','school','app')");rc=ev("XC.recovery()");chk('recovery summary for yesterday',rc and rc['total']==7 and rc['done']==1 and rc['missed']>=1,str(rc))
    chk('Dec 3 never schedules beyond 365 min',ev("XC.view('2026-12-03').total==365"))
    # ---- exam day: after 5PM sessions belong to next exam; analysis ----
    at(2026,12,7,5,0);ev("XC.setMode('2026-12-07','school','app')")
    lab=ev("XC.view('2026-12-07').sessions.map(s=>XC.label(s))")
    chk('exam day: morning PT-1 prep, post-5PM analysis of PT-1, later slots belong to PT-2',lab[0]=='Study time for PT-1' and lab[1]=='Mock analysis — PT-1' and ev("XC.examAt(XC.atT('2026-12-07','20:30').getTime()).id=='PT-2'"),str(lab))
    # ---- backup ----
    ev("BK.pv=null");b=ev("(async()=>{const o=await buildBackup();return {has:!!o.data.examCommand,rec:Object.keys(o.data.examCommand.sessionRecords).length,tx:JSON.stringify(o).length>0}})()")
    chk('backup includes examCommand with records',b['has'] and b['rec']>=1)
    ev("(async()=>{const o=await buildBackup();window.__bk=JSON.stringify(o)})()");pg.wait_for_timeout(500)
    ev("S.examCommand={};XC.norm()");chk('wiped -> reseeded safely',ev("XC.X().calendar.length==14&&Object.keys(XC.X().sessionRecords).length==0"))
    ev("(()=>{const v=validateBackup(window.__bk);S=v.data;rq();XC.norm()})()")
    chk('restore brings records back',ev("XC.rec('2026-12-02','0530').status=='done'&&XC.mode('2026-12-02')=='holiday'"))
    ev("S.examCommand.sessionRecords['bad']=1;S.examCommand.dailyModes['2026-13-45']={mode:'x'};S.examCommand.calendar.push({id:'z',date:'nope'});XC.norm()")
    chk('corrupt records dropped safely',ev("!XC.X().sessionRecords['bad']&&!XC.X().dailyModes['2026-13-45']&&!XC.X().calendar.some(e=>e.id=='z')"))
    # ---- UI ----
    at(2026,12,2,12,0)
    for th in ['aether','nexus','neural','pink','sketch','racer']:
        ev(f"S.set.theme='{th}';ap();go('home')");pg.wait_for_timeout(500)
        chk(f'[{th}] home card below countdown, no overflow',ev("(()=>{const c=document.querySelector('.xc-card');if(!c)return false;const a=document.querySelector('.cc-hero,.cd,.nbc');const below=!a||(a.compareTo?1:a.compareDocumentPosition(c)&4);return !!below&&document.documentElement.scrollWidth<=innerWidth+1})()"))
        ev("go('xc')");pg.wait_for_timeout(500)
        chk(f'[{th}] screen renders, no horizontal overflow',ev("(()=>{const m=document.getElementById('m');return !!m.querySelector('.xc-s')&&m.scrollWidth<=innerWidth+1&&document.documentElement.scrollWidth<=innerWidth+1})()"))
    ev("S.set.theme='aether';ap();go('home')");pg.wait_for_timeout(400)
    t=ev("document.querySelector('.xc-card').innerText");chk('home card content',all(k in t for k in ['NEXT EXAMINATION','PT-1','07 DECEMBER 2026','Preparation progress',"Today's completion"]),t[:80])
    pg.screenshot(path='/tmp/xc_home.png')
    ev("go('xc')");pg.wait_for_timeout(500);pg.screenshot(path='/tmp/xc_screen.png',full_page=True)
    pg.locator('.xc-s .xc-b').first.click();pg.wait_for_timeout(300)
    chk('in-app mark completed works',ev("XC.view(XC.today()).nDone>=1"))
    ev("XC._now=new Date(2026,11,7,17,1).getTime();XCUI.refresh(true)");pg.wait_for_timeout(400)
    chk('after 5 PM home card switches to PT-2 + 14 DECEMBER',ev("go('home'),document.querySelector('.xc-card').innerText").find('PT-2')>=0)
    ev("go('settings')");pg.wait_for_timeout(300);chk('diagnostics card in Settings',ev("document.body.innerText.includes('notification diagnostics')"))
    d=ev("XCN.diag()");chk('diagnostics reports permission/pending',d['perm']=='granted' and d['pending']>0)
    chk('existing JEE date setting untouched',ev("S.set.date=='2027-01-20'"))
    chk('no page errors',len(errs)==0,str(errs[:3]))
    ctx.close()
print(len(ok),'passed',len(bad),'failed');print(bad)
