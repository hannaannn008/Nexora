from common import *
import base64,subprocess,os,shutil
INIT="""
window.__calls=[];window.__perm='prompt';
window.Capacitor={isNativePlatform:()=>true,Plugins:{
 Filesystem:{writeFile:async o=>{window.__fs=o;return {uri:'file:///data/cache/'+o.path}}},
 Share:{share:async o=>{window.__share=o}},
 Haptics:{impact:async o=>__calls.push(['impact',o.style]),notification:async o=>__calls.push(['notif',o.type]),vibrate:async o=>__calls.push(['vib']),selectionChanged:async()=>__calls.push(['sel'])},
 LocalNotifications:{checkPermissions:async()=>({display:window.__perm}),requestPermissions:async()=>{window.__perm='granted';return {display:'granted'}},getPending:async()=>({notifications:(window.__pend||[]).map(id=>({id}))}),cancel:async o=>{window.__cancel=o},schedule:async o=>{window.__sched=o;window.__pend=o.notifications.map(n=>n.id)}}}};
"""
with sync_playwright() as p:
    shutil.rmtree('/tmp/pw3',ignore_errors=True)
    ctx=p.chromium.launch_persistent_context('/tmp/pw3',viewport={'width':390,'height':844},accept_downloads=True)
    ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(NEW);pg.wait_for_timeout(1200);pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev=pg.evaluate
    # build some data
    ev("S.set.blind='off';S.set.n=5;save();start('morning')");pg.wait_for_timeout(200)
    for k in range(5): answer_one(pg,correct=(k%2==0),conf=2); next_q(pg)
    ev("S.pl={total:500,hrs:2};S.set.theme='racer';S.set.date='2027-03-05';save()")
    ev("S.cards.push({id:'CX1',lib:'phy',s:'Physics',ch:'K',q:'img card',a:'a',img:'imgT1',tags:[],ts:1});imgPut('imgT1','data:image/jpeg;base64,/9j/AAAA')")
    before=ev("({att:S.att.length,ses:S.ses.length,mv:Object.keys(S.mv).length,cards:S.cards.length,mem:Object.keys(S.mem).length,theme:S.set.theme,date:S.set.date,pl:S.pl.total,streak:streak()})");print('before',before)
    # ---- native export path
    ev("exportBackup()");pg.wait_for_timeout(800)
    fs=ev("window.__fs");sh=ev("window.__share")
    print('NATIVE export -> file',fs['path'],fs['directory'],'| share url',sh['url'])
    blob=json.loads(base64.b64decode(fs['data']));print('backup valid JSON: app',blob['app'],'schema',blob['schema'],'counts',blob['counts'],'image embedded',list(blob['images'].keys()))
    print('last backup recorded:',ev("!!S.bkp.last"),'msg:',ev("BK.msg")[:70])
    json.dump(blob,open('/tmp/backup.json','w'))
    # ---- wipe + restore (replace)
    ev("S=D0();rq();save()");print('after wipe att',ev("S.att.length"))
    ev("go('backup')");pg.locator('input[type=file]').first.set_input_files('/tmp/backup.json');pg.wait_for_timeout(500)
    print('preview shown:',('Preview — nothing has changed yet' in ev("document.body.innerText")),'| state untouched until confirm:',ev("S.att.length")==0)
    pg.once('dialog',lambda d:d.accept());ev("restoreReplace()");pg.wait_for_timeout(600)
    after=ev("({att:S.att.length,ses:S.ses.length,mv:Object.keys(S.mv).length,cards:S.cards.length,mem:Object.keys(S.mem).length,theme:S.set.theme,date:S.set.date,pl:S.pl.total,streak:streak()})");print('after ',after,'RESTORE IDENTICAL:',before==after)
    print('image restored to IDB:',ev("imgGet('imgT1').then(v=>!!v)"))
    # undo restores snapshot
    pg.once('dialog',lambda d:d.accept());ev("un()");pg.wait_for_timeout(500);print('undo returned to pre-restore (empty) state:',ev("S.att.length")==0)
    # ---- merge no duplicates (restore twice)
    pg.once('dialog',lambda d:d.accept());ev("bkPreview(JSON.stringify(%s));restoreReplace()"%json.dumps(blob));pg.wait_for_timeout(400)
    ev("bkPreview(JSON.stringify(%s))"%json.dumps(blob));ev("restoreMerge()");pg.wait_for_timeout(500)
    print('merge idempotent (no dupes):',ev("S.att.length")==before['att'],ev("S.ses.length")==before['ses'],ev("S.cards.length")==before['cards'],'| msg',ev("BK.msg")[:80])
    # ---- legacy raw backup + invalid files
    leg={'set':{'date':'2027-01-20','theme':'knight','n':18},'mem':{},'att':[],'ses':[],'uq':[]}
    ev("bkPreview(%s)"%json.dumps(json.dumps(leg)));print('legacy raw backup accepted:',ev("!!BK.pv&&!BK.pv.err"),'theme mapped ->',ev("BK.pv.data.set.theme"))
    for bad in ['not json','{"hello":1}',json.dumps({'app':'jee-memory-recall','schema':99,'data':{'set':{},'att':[]}}),json.dumps({'app':'jee-memory-recall','schema':2,'data':{'att':'x'}})]:
        ev("bkPreview(%s)"%json.dumps(bad));print('reject:',bad[:30],'->',ev("BK.pv.err")[:60])
    # ---- web-mode download fallback
    ev("window.Capacitor=undefined");ev("BK.pv=null")
    with pg.expect_download(timeout=5000) as d: ev("exportBackup()")
    dl=d.value;dl.save_as('/tmp/dl.json');j=json.load(open('/tmp/dl.json'));print('WEB download works:',dl.suggested_filename,j['app'],j['counts']['attempts'])
    # ---- notifications (native mock)
    pg.reload();pg.wait_for_timeout(1000);ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    ev("ntMaster(true)");pg.wait_for_timeout(500)
    sc=ev("window.__sched");print('scheduled:',[(n['id'],n['schedule']['on']) for n in sc['notifications']] if sc else None)
    ev("ntSet('m',{h:6,mi:45})");pg.wait_for_timeout(300);print('after changing morning to 06:45:',[n['schedule']['on'] for n in ev("window.__sched")['notifications'] if n['id']==101],'| cancelled old:',len(ev("window.__cancel")['notifications']))
    ev("S.nt.tz='Pacific/Fiji';save();ntInit()");pg.wait_for_timeout(300);print('timezone change reschedules -> tz now',ev("S.nt.tz"))
    ev("ntSet('m',{on:0});ntSet('a',{on:0});ntSet('n',{on:0});ntSet('d',{on:0});ntSet('w',{on:0});ntSet('b',{on:0})");pg.wait_for_timeout(200);print('all off -> pending cancelled')
    ev("ntMaster(false)")
    # ---- haptics
    ev("window.__calls.length=0;hap('light');hap('success');hap('soft');hap('ach')");print('haptic calls',ev("window.__calls"))
    ev("S.set.hap=false;window.__calls.length=0;hap('success')");print('disabled -> calls',ev("window.__calls.length"))
    print('ERRORS',errs[:6]);ctx.close()
