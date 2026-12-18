from common import *
import zipfile,shutil,base64,os
SP='/home/claude/work/src/nexora-jee/tools/sample/Inorganic_sample_pack.zip'
def mod(path,fn):
    zi=zipfile.ZipFile(SP);zo=zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED);qs=json.loads(zi.read('questions.json'));man=json.loads(zi.read('manifest.json'));skip=fn(qs,man) or []
    for n in zi.namelist():
        if n in('questions.json','manifest.json') or n in skip: continue
        zo.writestr(n,zi.read(n))
    zo.writestr('questions.json',json.dumps(qs));zo.writestr('manifest.json',json.dumps(man));zo.close()
def f_miss(qs,man): return ['assets/p_oxoacids.png']
mod('/tmp/ino_missing.zip',f_miss)
def f_count(qs,man): man['total_questions']=9
mod('/tmp/ino_count.zip',f_count)
def f_bad(qs,man): qs[4]['a']='x'; qs[6]['o']=['only one']
mod('/tmp/ino_bad.zip',f_bad)
zi=zipfile.ZipFile(SP);assets={n:'data:image/png;base64,'+base64.b64encode(zi.read(n)).decode() for n in zi.namelist() if n.endswith('.png')}
qs=json.loads(zi.read('questions.json'));
json.dump({'name':'JSON fallback pack','questions':[dict(q,tp=q['tp']+' (json)',q=q['q']+' [json]') for q in qs[:3]],'assets':assets},open('/tmp/ino_pack.json','w'))
open('/tmp/not_zip.zip','wb').write(b'garbage'*20)
with sync_playwright() as p:
    ctx,pg,errs=boot(p,vw=1100,vh=800);ev=pg.evaluate;ev("S.set.blind='off';save()")
    print('no question generator shipped:',ev("typeof INO_F=='undefined'&&typeof inoMake=='undefined'"))
    ev("go('inolab')");print('empty lab:', 'No inorganic questions yet' in ev("document.body.innerText"))
    def up(f): pg.locator('#m input[type=file]').first.set_input_files(f);pg.wait_for_timeout(1500)
    up('/tmp/not_zip.zip');print('garbage zip ->',ev("INV.res.err"));ev("INV.res=null;R()")
    up('/tmp/ino_missing.zip');a=ev("INV.res.audit");print('missing image flagged:',[ (r['n'],r['iss']) for r in a['rows'] if r['st']=='fail'],'| import hidden:',not ev("[...document.querySelectorAll('#m button')].some(b=>/Import \\d+ question/.test(b.textContent))"));ev("INV.res=null;R()")
    up('/tmp/ino_count.zip');print('count mismatch:',ev("INV.res.block"));ev("INV.res=null;R()")
    up('/tmp/ino_bad.zip');print('bad answers:',[(r['n'],r['iss']) for r in ev("INV.res.audit.rows") if r['st']=='fail']);ev("INV.res=null;R()")
    up(SP);a=ev("INV.res.audit");print('sample pack audit:',{k:a[k] for k in('total','ok','warn','fail','dup')},'block',ev("INV.res.block"))
    ev("inoCommit()");pg.wait_for_timeout(1500);print('imported:',ev("inoQ().length"),'| msg:',ev("INV.msg")[:80]);print('flags:',ev("inoQ().every(q=>q.unv&&!qx(q.id).vf&&q.ino)"),'| images stored:',ev("S.uq.filter(q=>q.img).length"),'multi-image q:',ev("S.uq.filter(q=>q.imgs&&q.imgs.length).length"),'explanation figs:',ev("S.uq.filter(q=>q.eimg&&q.eimg.length).length"))
    up(SP);print('same pack again -> duplicate blocked:',ev("!!INV.res.dupPack"));ev("INV.res=null;R()")
    up('/tmp/ino_pack.json');a=ev("INV.res.audit");print('JSON fallback pack:',{k:a[k] for k in('total','ok','warn','fail','dup')});ev("inoCommit()");pg.wait_for_timeout(1200);print('total ino now',ev("inoQ().length"))
    # lab UI
    ev("go('inolab')");t=ev("document.getElementById('m').innerText");print('lab shows chapters:',all(s in t for s in ['Coordination Compounds','p-Block Elements','Classification of Elements']),'| Drill button:','Drill Inorganic Only' in t)
    ev("INV.chap='Coordination Compounds';R()");print('chapter topics listed:',ev("[...document.querySelectorAll('#m button')].filter(b=>/Drill topic/.test(b.textContent)).length"))
    # drill with images
    ev("inoStart(inoQ().filter(q=>q.img),'inochap')");pg.wait_for_timeout(1000);print('drill started:',ev("V"),'slot',ev("A.slot"),'n',ev("A.l.length"))
    for k in range(ev("A.l.length")):
        q=ev("A.l[A.i]");hasimg=ev("document.querySelectorAll('#m img.qimg').length");loaded=ev("[...document.querySelectorAll('#m img.qimg')].every(i=>i.complete&&i.naturalWidth>50)")
        print(f"  Q{k+1} ty={q['ty']} images shown={hasimg} loaded={loaded}",end=';')
        answer_one(pg,correct=(k%2==0),conf=2)
        ex=ev("document.querySelectorAll('#m img.qimg').length");print(f" after answer figures={ex}")
        next_q(pg)
    print('attempts recorded:',ev("S.att.filter(a=>QM.get(a.id)&&QM.get(a.id).ino).length"),'| mem records:',ev("Object.keys(S.mem).filter(k=>QM.get(k)&&QM.get(k).ino).length"),'| wrong -> vault:',ev("Object.keys(S.mv).filter(k=>QM.get(k)&&QM.get(k).ino).length"),'| scheduled 10-min retry on wrong:',ev("Object.entries(S.mem).filter(([k,m])=>QM.get(k)&&QM.get(k).ino&&m.rep==0&&m.nt>Date.now()).length"))
    ev("go('inolab')");t=ev("document.getElementById('m').innerText");print('stats update (seen/accuracy):',ev("/seen/.test(document.getElementById('m').innerText)&&/accuracy/.test(document.getElementById('m').innerText)"))
    ev("INV.q='ionisation';R()");print('search finds graph question with image:',ev("document.querySelectorAll('#m img.qimg').length"))
    ev("INV.q='';startOrg&&0")
    # coexists with organic section + bank
    ev("go('oarena')");print('organic arena unaffected:','Organic Reaction Arena' in ev("document.body.innerText"));ev("go('bank')");print('bank lists inorganic items:',ev("Q.filter(q=>q.ino).length")>0)
    # backup / restore keeps images
    bk=json.loads(ev("buildBackup().then(b=>JSON.stringify(b))"));imgs=[k for k in bk['images'] if k.startswith('ino_')];print('backup images (ino):',len(imgs),'| packs',len(bk['data']['ipk']))
    json.dump(bk,open('/tmp/bk_ino.json','w'));ev("S=D0();rq();save();IMGC.clear()")
    ev("go('backup')");pg.locator('input[type=file]').first.set_input_files('/tmp/bk_ino.json');pg.wait_for_timeout(500);pg.once('dialog',lambda d:d.accept());ev("restoreReplace()");pg.wait_for_timeout(1200)
    ev("startList('t',inoQ().filter(q=>q.img))");pg.wait_for_timeout(1000);print('after restore: lab questions',ev("inoQ().length"),'| figure still shows:',ev("[...document.querySelectorAll('#m img.qimg')].some(i=>i.complete&&i.naturalWidth>50)"))
    ev("A=null;go('inolab')")
    # delete pack
    pid=ev("S.ipk[0].id");pg.once('dialog',lambda d:d.accept());ev(f"inoDelPack('{pid}')");pg.wait_for_timeout(500);print('pack deleted -> questions left',ev("inoQ().length"),'| images removed from store:',ev(f"idbKeys('img').then(k=>k.filter(x=>x.startsWith('ino_{pid}')).length)"))
    print('ERRORS',errs[:6]);ctx.close()
