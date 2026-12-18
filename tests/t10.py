from common import *
import zipfile,io,shutil,base64,os
SRC='/home/claude/work/src/nexora-jee/tools/sample/JEE_Main_2025_22Jan_Shift1_sample_package.zip'
INIT="(()=>{const r=Date.now.bind(Date);window.__off=0;Date.now=()=>r()+window.__off})();"
def variant(path,name,date,mut=None,drop=None,keyfn=None,skipassets=None):
    zi=zipfile.ZipFile(SRC);zo=zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED)
    man=json.loads(zi.read('manifest.json'));man['name']=name;man['date']=date
    qs=json.loads(zi.read('questions.json'));key=json.loads(zi.read('answer_key.json'))
    if mut: mut(man,qs,key)
    for n in zi.namelist():
        if n in('manifest.json','questions.json','answer_key.json','original.pdf'): continue
        if skipassets and n in skipassets: continue
        zo.writestr(n,zi.read(n))
    zo.writestr('manifest.json',json.dumps(man));zo.writestr('questions.json',json.dumps(qs));zo.writestr('answer_key.json',json.dumps(key));zo.close()
variant('/tmp/pB.zip','Test Paper B','2025-01-23')
def m_c(man,qs,key): key['1']={'a':1,'verified':True}
variant('/tmp/pC.zip','Test Paper C','2025-01-24',m_c)
def m_count(man,qs,key): man['total_questions']=76
variant('/tmp/bad_count.zip','Bad Count','2025-02-01',m_count)
def m_nokey(man,qs,key):
    for n in ('3','40','66'): key.pop(n)
variant('/tmp/nokey.zip','No Key Paper','2025-02-02',m_nokey)
variant('/tmp/noimg.zip','Missing Image Paper','2025-02-03',skipassets={'assets/q05.webp'})
def m_badans(man,qs,key): key['2']={'a':9,'verified':True}
variant('/tmp/badans.zip','Bad Answer Paper','2025-02-04',m_badans)
def m_nomf(man,qs,key): pass
z=zipfile.ZipFile('/tmp/nomanifest.zip','w');z.writestr('questions.json','[]');z.close()
open('/tmp/corrupt.zip','wb').write(b'PK\x03\x04this is not a real zip'+b'0'*50)
def ups(pg,path): pg.locator('#m input[type=file]').first.set_input_files(path);pg.wait_for_timeout(1500)
with sync_playwright() as p:
    shutil.rmtree('/tmp/pw10',ignore_errors=True)
    ctx=p.chromium.launch_persistent_context('/tmp/pw10',viewport={'width':1100,'height':800},accept_downloads=True);ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)));pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(NEW);pg.wait_for_timeout(1500);ev=pg.evaluate;ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev("EAT='imp';go('mt')")
    print('== arena tabs:',ev("[...document.querySelectorAll('#m .opt')].slice(0,9).map(b=>b.textContent.trim())"))
    # 1 duplicate of bundled paper
    ups(pg,SRC);t=ev("document.getElementById('m').innerText");print('dup of bundled blocked:','Duplicate' in t,'| publish button hidden:',not ev("[...document.querySelectorAll('#m button')].some(b=>/Publish/.test(b.textContent))"))
    ev("IM=null;R()")
    # 2 invalid packages
    for f,label in [('/tmp/corrupt.zip','corrupt zip'),('/tmp/nomanifest.zip','missing manifest/answer key')]:
        ups(pg,f);print(label,'->',ev("IM&&IM.err&&IM.err[0]"));ev("IM=null;R()")
    ups(pg,'/tmp/bad_count.zip');print('count mismatch blocking:',ev("IM.audit.blocking"),'| publish hidden:',not ev("[...document.querySelectorAll('#m button')].some(b=>/Publish/.test(b.textContent))"));ev("IM=null;R()")
    ups(pg,'/tmp/noimg.zip');print('missing image flagged:',ev("IM.audit.rows.filter(r=>r.st=='fail').map(r=>r.n+': '+r.iss.join(';'))"),'| blocking',ev("IM.audit.blocking"));ev("IM=null;R()")
    ups(pg,'/tmp/badans.zip');print('bad answer: failed rows',ev("IM.audit.rows.filter(r=>r.st=='fail').map(r=>r.n)"));ev("impEdit(1,'a','3')");print('after manual correction failed:',ev("IM.audit.summary.failed"),'blocking',ev("IM.audit.blocking"))
    ev("IM=null;R()")
    # 3 missing answer keys -> warn, publish, excluded from scoring
    ups(pg,'/tmp/nokey.zip');s=ev("IM.audit.summary");print('no-key audit',s,'| publish allowed:',ev("[...document.querySelectorAll('#m button')].some(b=>/Publish/.test(b.textContent))"))
    ev("impCommit()");pg.wait_for_timeout(2500);d=ev("(()=>{const d=mtAll().find(d=>d.name=='No Key Paper');return d?{n:d.questions.length,max:mtMax(d),noans:d.questions.filter(q=>q.noans).length}:null})()");print('published no-key paper:',d,'(max should be 300-12=288)')
    # 4 valid papers B and C
    for f,nm in [('/tmp/pB.zip','Test Paper B'),('/tmp/pC.zip','Test Paper C')]:
        ev("EAT='imp';go('mt')");ups(pg,f);s=ev("IM.audit.summary");print(nm,'audit',s,'blocking',ev("IM.audit.blocking"));ev("impCommit()");pg.wait_for_timeout(3000)
    print('tests now:',ev("mtAll().filter(d=>!d.derived).map(d=>d.name+' '+d.questions.length)"))
    ups(pg,'/tmp/pB.zip') if False else None
    ev("EAT='imp';go('mt')");ups(pg,'/tmp/pB.zip');print('re-import of B blocked as duplicate:',ev("!!(IM&&IM.dup)"),ev("IM.dup&&IM.dup.name"));ev("IM=null;R()")
    # published paper image served from IndexedDB; exam works for imported paper
    ev("mtStart(mtAll().find(d=>d.name=='Test Paper B').id,'exam')");pg.wait_for_timeout(1200);print('imported paper image loaded in exam (from IndexedDB):',ev("(()=>{const i=document.querySelector('.xqi');return !!i&&i.complete&&i.naturalWidth>500&&i.src.startsWith('data:')})()"))
    # background interruption: hidden time excluded from active time
    ev("window.__off+=20000;xTick()");t0=ev("X.qs[X.cur].t")
    ev("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))");ev("window.__off+=300000");ev("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))");ev("window.__off+=10000;xTick()")
    t1=ev("X.qs[X.cur].t");print(f'active time before bg {t0}ms; after 300s in background + 10s active: {t1}ms (≈ +10 000 expected); bg recorded:',ev("X.bg"))
    # android back button -> leave modal, exam not lost
    ev("history.back()");pg.wait_for_timeout(500);print('back button shows leave-protection modal:',ev("XMOD"),'| exam still active:',ev("!!X"))
    pg.locator('#exam button').filter(has_text='Save & exit').click();pg.wait_for_timeout(400);print('saved & exited -> resume possible:',ev("mtResume()"),'view',ev("V"));ev("mtContinue()");pg.wait_for_timeout(300);print('resumed',ev("!!X"))
    # rotation (portrait/landscape) layout
    pg.set_viewport_size({'width':800,'height':1200});pg.wait_for_timeout(300);pg.screenshot(path='/tmp/exam_portrait.png');pg.set_viewport_size({'width':1180,'height':820});pg.wait_for_timeout(300);pg.screenshot(path='/tmp/exam_landscape.png');print('rotation keeps state:',ev("X.cur"))
    # finish quickly: answer some, submit
    for n in (26,27,28,29): 
        ev(f"xMove({n});window.__off+=40000")
        q=ev(f"xQ({n}).a");ev(f"X.tmp={q if n!=28 else (q%4)+1};xSaveNext()")
    ev("xModal('submit')");pg.locator('#exam button').filter(has_text='Yes, submit').click();pg.wait_for_timeout(600)
    print('submitted ->',ev("V"),'score',ev("S.mt[S.mt.length-1].score"),'active/bg stored:',ev("[S.mt[S.mt.length-1].active>0,S.mt[S.mt.length-1].bg>=300000]"))
    # second attempt of a different paper for profile
    ev("mtStart(mtAll().find(d=>d.name=='Test Paper C').id,'practice')");
    for n in range(26,51):
        ev(f"xMove({n});window.__off+=30000");q=ev(f"xQ({n}).a");ev(f"X.tmp={q if n%2 else (q%4)+1};xSaveNext()")
    ev("xFinish(false)");pg.wait_for_timeout(500)
    # arena tabs render
    for tab in ['avail','imp','done','retest','intel','qiv','hist','set']:
        ev(f"EAT='{tab}';go('mt')");print('tab',tab,len(ev("document.getElementById('m').innerText")),end=' | ')
    print()
    ev("EAT='intel';go('mt')");t=ev("document.getElementById('m').innerText");print('intelligence shows priority formula:','Priority =' in t,'| heatmap:',ev("document.querySelectorAll('#m button[title]').length>0"))
    # custom chapter retest (cross-paper) + QIV
    ev("EAT='retest';go('mt')");ev("document.getElementById('rc_ch').selectedIndex=3");ev("eaChapterRetest()");pg.wait_for_timeout(300);print('chapter retest:',ev("S.mtl.filter(x=>x.refs).map(x=>x.name+' / '+x.refs.length)"))
    rid=ev("S.mtl.filter(x=>x.refs)[0].id");print('cross-paper retest def ok:',ev(f"mtGet('{rid}').questions.length"),'roots',ev(f"[...new Set(mtGet('{rid}').questions.map(q=>q.root))]"))
    ev("EAT='qiv';go('mt')");ev("QV.q='motion';R()");print('QIV search "motion":',ev("document.querySelectorAll('#m details').length"));ev("QV.q='';R()")
    k=ev("(()=>{const d=mtAll()[0];return d.questions[0].root+':'+d.questions[0].on})()");ev(f"mtmSet('{k}',{{bm:1,note:'remember',col:'Hard ones',df:'h'}});QV.bm=1;R()");print('bookmark+note+collection+difficulty saved:',ev(f"mtm('{k}')"),'listed:',ev("document.querySelectorAll('#m details').length"));ev("QV.bm=0")
    # what-if
    aid=ev("S.mt.filter(a=>a.tid==mtAll().find(d=>d.name=='Test Paper B').id)[0].id");ev(f"MTA='{aid}';MTAT='sim';go('mta')");t=ev("document.getElementById('m').innerText");print('what-if tab text ok:','HYPOTHETICAL' in t.upper(),'| actual vs hypothetical:',ev("(()=>{const A=mtAnalyze(S.mt.find(x=>x.id==MTA));return [A.T.score,A.Q.filter(x=>x.status=='unattempted').length]})()"));ev("[...document.querySelectorAll('#m .g button.opt')].find(b=>/Answered correctly/.test(b.textContent)).click()");print('after toggling one unattempted -> hypothetical shown:',ev("[...document.querySelectorAll('#m .t1')].map(e=>e.textContent).slice(0,4)"));
    
    ev("MTAT='ques';R()");print('diagnostic reports:',ev("document.querySelectorAll('#m details summary').length"))
    # paper PDF download
    ev("EAT='avail';go('mt')");
    with pg.expect_download(timeout=20000) as d: ev("mtPaperPdf(mtAll().find(d=>d.name=='Test Paper B').id)")
    d.value.save_as('/tmp/paper.pdf');print('paper PDF:',os.path.getsize('/tmp/paper.pdf')//1024,'KB')
    # backup / restore with imported papers + attempts + retests
    ev("exportBackup()") if False else None
    blob=ev("buildBackup().then(b=>JSON.stringify(b))");bk=json.loads(blob);print('backup has mocks:',list(bk['mocks'].keys()),'| mock images:',len([k for k in bk['images'] if k.startswith('mq_')]),'| attempts',len(bk['data']['mt']),'| retests',len(bk['data']['mtl']),'| contains API keys?',('gsk_' in blob or 'AQ.' in blob))
    json.dump(bk,open('/tmp/bk_mock.json','w'))
    before=ev("({mt:S.mt.length,mtl:S.mtl.length,mtm:Object.keys(S.mtm).length})")
    ev("S=D0();rq();save();MTC={};")
    ev("go('backup')");pg.locator('input[type=file]').first.set_input_files('/tmp/bk_mock.json');pg.wait_for_timeout(600);pg.once('dialog',lambda d:d.accept());ev("restoreReplace()");pg.wait_for_timeout(1500)
    after=ev("({mt:S.mt.length,mtl:S.mtl.length,mtm:Object.keys(S.mtm).length})");print('restore:',before,'->',after)
    print('imported papers reconnected:',ev("mtAll().filter(d=>!d.builtin&&!d.derived).map(d=>d.name)"))
    ev("mtStart(mtAll().find(d=>d.name=='Test Paper B').id,'exam')");pg.wait_for_timeout(1000);print('restored paper image still displays:',ev("(()=>{const i=document.querySelector('.xqi');return !!i&&i.complete&&i.naturalWidth>500})()"))
    ev("X=null;S.mtx={};xClose()")
    print('ERRORS',errs[:8]);ctx.close()
