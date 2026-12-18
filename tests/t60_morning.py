import json,sys,shutil
from playwright.sync_api import sync_playwright
URL='file:///home/claude/proj/nexora-jee/www/index.html'
MOCK="""
window.__calls=[];window.__ring=[{id:'builtin:loud',name:'Loud alarm (built-in)',builtin:true},{id:'system:alarm',name:'Device default alarm tone',builtin:true}];
window.__active=false;
window.__MWP={
 configure:async a=>{__calls.push(['configure',JSON.parse(a.config)]);return {exactOk:true,notifOk:true,fsiOk:true,batteryIgnored:false,hasVibrator:false,next:Date.now()+3600000,nextMode:'exact',alarmVol:5,alarmVolMax:7,sdk:33}},
 status:async()=>({exactOk:true,notifOk:true,fsiOk:true,batteryIgnored:false,hasVibrator:false,next:Date.now()+3600000,alarmVol:5,alarmVolMax:7,sdk:33,manufacturer:'LENOVO',model:'TB300'}),
 signal:async a=>{__calls.push(['signal',a.type])},
 getState:async()=>({active:__active,sid:'S1',test:false,stateName:'A',gain:.3,conf:0,idleMs:0}),
 dismiss:async()=>{__calls.push(['dismiss']);__active=false},
 windowFlags:async()=>{},requestNotifPermission:async()=>{},
 listRingtones:async()=>({items:__ring}),deleteRingtone:async a=>{__calls.push(['del',a.id]);__ring=__ring.filter(r=>r.id!==a.id);return{deleted:true}},
 ringtoneChunk:async a=>{__calls.push(['chunk',a.data.length])},ringtoneEnd:async a=>{__ring.push({id:'user:'+a.id,name:a.name,builtin:false,size:1000});return{id:'user:'+a.id}},
 previewRingtone:async()=>({}),stopPreview:async()=>({}),startTest:async()=>{__active=true},openSettings:async()=>({})
};"""
errs=[];fails=[]
def ck(n,c):
    print(('PASS ' if c else 'FAIL ')+n)
    if not c: fails.append(n)
with sync_playwright() as p:
    br=p.chromium.launch()
    ctx=br.new_context(viewport={'width':390,'height':844})
    ctx.add_init_script(MOCK)
    HW=1400
    pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL,wait_until='domcontentloaded',timeout=60000);pg.wait_for_timeout(2000)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    pg.evaluate("go('mw')");pg.wait_for_timeout(400)
    ck('hub renders',  'Morning Awakening' in pg.inner_text('#m'))
    # alarm settings
    pg.evaluate("go('mwa')");pg.wait_for_timeout(600)
    t=pg.inner_text('#m');ck('alarm settings + ringtones', 'Loud alarm' in t and 'Add ringtone' in t)
    pg.evaluate("MWU.time('06:45')");pg.wait_for_timeout(500)
    cfg=[c for c in pg.evaluate("__calls") if c[0]=='configure'][-1][1]
    ck('custom alarm time pushed to native', cfg['hour']==6 and cfg['minute']==45)
    pg.evaluate("MWU.alarmOn(true)");pg.wait_for_timeout(500)
    cfg=[c for c in pg.evaluate("__calls") if c[0]=='configure'][-1][1]
    ck('alarm enabled', cfg['enabled'] is True and cfg['vibeStrength']=='max' and cfg['vibeOn'] is True)
    ck('quiet hostel defaults sent', abs(cfg['startVol']-.10)<1e-6 and cfg['adaptive'] is True)
    # add + delete ringtone (mock file via DataTransfer)
    pg.evaluate("""(async()=>{const f=new File([new Uint8Array(900000).fill(7)],'my tone.mp3',{type:'audio/mpeg'});const dt=new DataTransfer();dt.items.add(f);const i=document.querySelector('input[type=file][accept="audio/*"]');i.files=dt.files;i.onchange&&0;MWU.addRing({files:dt.files,value:''})})()""")
    pg.wait_for_timeout(1200)
    ck('ringtone added', any(c[0]=='chunk' for c in pg.evaluate("__calls")) and 'my tone.mp3' in pg.inner_text('#m'))
    ck('ringtone chunks <=524288 b64 chars', all(c[1]<=524288 for c in pg.evaluate("__calls") if c[0]=='chunk'))
    pg.evaluate("MWU.delRing('user:'+__ring[2].id.split(':')[1])");pg.wait_for_timeout(200)
    pg.evaluate("MWU.delRing('user:'+__ring[2].id.split(':')[1])");pg.wait_for_timeout(600)
    ck('ringtone deleted & selection falls back', 'my tone.mp3' not in pg.inner_text('#m').replace('Ringtone deleted.','') and pg.evaluate("MW.get().alarm.ringtone")=='builtin:loud')
    # other screens render
    for v in ['mws','mwd','mwl','mwst']:
        pg.evaluate(f"go('{v}')");pg.wait_for_timeout(300)
        ck('view '+v, len(pg.inner_text('#m'))>80 and 'went wrong' not in pg.inner_text('#m'))
    # full sequence preview
    pg.evaluate("MWS.previewAll()");pg.wait_for_timeout(500)
    ck('countdown shows days', pg.evaluate("document.querySelector('#cdDays').textContent")==str(pg.evaluate("MW.countdown().days")))
    ck('basmala + label', 'JEE MAIN 2027' in pg.inner_text('#mwo'))
    box=pg.evaluate("(()=>{const r=document.getElementById('mwCd').getBoundingClientRect();return [r.width,r.height]})()")
    def tap(n,gap=120):
        for i in range(n):
            pg.mouse.click(200,300);pg.wait_for_timeout(gap)
    tap(1);pg.wait_for_timeout(1300)
    ck('single tap does nothing', pg.evaluate("MWS.phase")=='count')
    tap(3);pg.wait_for_timeout(600)
    ck('triple tap enters dua 1', pg.evaluate("MWS.phase")=='dua' and 'upon waking up' in pg.inner_text('#mwo').lower())
    ck('progress 0 / 9', '0 / 9 interactions' in pg.inner_text('#mwo'))
    pg.wait_for_timeout(4300)
    ck('4s entry timeout returns to countdown', pg.evaluate("MWS.phase")=='count')
    tap(4,100);pg.wait_for_timeout(700)
    ck('four taps does not trigger', pg.evaluate("MWS.phase")=='count')
    tap(3);pg.wait_for_timeout(600)
    # early release
    bx=pg.locator('#dvBtn').bounding_box();cx,cy=bx['x']+bx['width']/2,bx['y']+bx['height']/2
    pg.mouse.move(cx,cy);pg.mouse.down();pg.wait_for_timeout(2000);pg.mouse.up();pg.wait_for_timeout(300)
    ck('early release cancels', pg.evaluate("MWS.i")==0 and pg.evaluate("document.querySelector('#hbArc').getAttribute('stroke-dasharray')").startswith('0 '))
    # full hold: completion shown, advances only on release
    pg.mouse.move(cx,cy);pg.mouse.down();pg.wait_for_timeout(5400)
    ck('hold complete waits for release', pg.evaluate("MWS.i")==0 and pg.evaluate("document.querySelector('#dvBtn').classList.contains('ok')"))
    pg.mouse.up();pg.wait_for_timeout(900)
    ck('advanced after release to dua 2', pg.evaluate("MWS.i")==1 and 'entering the morning' in pg.inner_text('#mwo').lower())
    pos=[]
    HW=1400
    pg.evaluate("MWS.steps.forEach(s=>s.hold=1);MWS.hold=1;MW.get().duas.forEach(d=>d.hold=1)")
    def hold():
        b=pg.locator('#dvBtn').bounding_box();x,y=b['x']+b['width']/2,b['y']+b['height']/2
        pg.mouse.move(x,y);pg.mouse.down();pg.wait_for_timeout(HW);pg.mouse.up();pg.wait_for_timeout(900)
    def overlap():
        return pg.evaluate("(()=>{const a=document.querySelector('#dvText').getBoundingClientRect(),b=document.querySelector('#dvBtn').getBoundingClientRect();return !(b.top>=a.bottom-1||b.bottom<=a.top||b.left>=a.right||b.right<=a.left)})()")
    for k in range(1,9):
        name=pg.inner_text('#mwo')
        ck(f'step {k+1}: button never overlaps text', not overlap())
        hold()
    ck('all 9 holds -> final', pg.evaluate("MWS.phase")=='final' and 'Alhamdulillah' in pg.inner_text('#mwo') and 'START MY DAY' in pg.inner_text('#mwo'))
    pg.evaluate("document.getElementById('fnGo').click()");pg.wait_for_timeout(400)
    ck('preview not recorded in stats', pg.evaluate("MW.get().hist.length")==0)
    sigs=[c[1] for c in pg.evaluate("__calls") if c[0]=='signal']
    ck('preview sends no native signals', len(sigs)==0)
    # real session via native: signals + stats + dismiss
    pg.evaluate("__active=true;MWS.start({sid:'S1',force:true})");pg.wait_for_timeout(600)
    pg.evaluate("__calls.length=0")
    pg.evaluate("MWS.steps.forEach(s=>s.hold=1)")
    tap(3);pg.wait_for_timeout(600);pg.evaluate("MWS.hold=1");hold()
    sigs=[c[1] for c in pg.evaluate("__calls") if c[0]=='signal']
    ck('signals tripleTap,enterDua,holdStart,holdComplete,duaAdvance', all(s in sigs for s in ['tap','tripleTap','enterDua','holdStart','holdComplete','duaAdvance']))
    # recovery: close and reopen same sid
    pg.evaluate("MWS.close();MWS.start({sid:'S1',force:true})");pg.wait_for_timeout(500)
    ck('session recovery restores step 2', pg.evaluate("MWS.i")==1 and pg.evaluate("MWS.phase")=='dua')
    pg.evaluate("MWS.close();MWS.start({sid:'S2',force:true})");pg.wait_for_timeout(300)
    ck('new session id starts from scratch', pg.evaluate("MWS.i")==0 and pg.evaluate("MWS.phase")=='count')
    pg.evaluate("MWS.close()")
    # finish a real session quickly via direct state
    pg.evaluate("MWS.start({sid:'S3',force:true});MWS.i=MWS.steps.length;MWS.phase='final'");pg.evaluate("MWS.close();MWS.start({sid:'S3',force:true})")
    pg.evaluate("MW.get().sess={sid:'S3',i:9,phase:'final'};MWS.close();MWS.start({sid:'S3',force:true})");pg.wait_for_timeout(400)
    ck('recovery goes to final screen', 'START MY DAY' in pg.inner_text('#mwo'))
    pg.evaluate("document.getElementById('fnGo').click()");pg.wait_for_timeout(500)
    st=pg.evaluate("MW.stats()")
    ck('START MY DAY records morning + dismisses', st['mornings']==1 and st['streak']==1 and any(c[0]=='dismiss' for c in pg.evaluate("__calls")))
    ck('overlay closed', pg.evaluate("document.getElementById('mwo').style.display")=='none')
    # reboot persistence of settings
    pg.reload();pg.wait_for_timeout(1500)
    ck('settings persist after reload', pg.evaluate("MW.get().alarm.h")==6 and pg.evaluate("MW.get().alarm.mi")==45 and pg.evaluate("MW.get().hist.length")==1)
    # landscape + small screen layout
    pg.set_viewport_size({'width':780,'height':360});pg.evaluate("MWS.previewAll()");pg.wait_for_timeout(300)
    pg.mouse.click(300,200);pg.mouse.click(300,200);pg.mouse.click(300,200);pg.wait_for_timeout(700)
    ck('landscape layout: no overlap', not overlap())
    pg.screenshot(path='/tmp/mw_land.png')
    pg.evaluate("MWS.close()");pg.set_viewport_size({'width':320,'height':568})
    pg.evaluate("MWS.previewDua('d3')");pg.wait_for_timeout(500)
    ck('small phone: Dua 3 (longest) button no overlap', not overlap())
    pg.screenshot(path='/tmp/mw_small.png')
    ctx.close()
print('PAGE ERRORS:',errs[:5])
print('FAILED:',fails)
sys.exit(1 if fails or errs else 0)
