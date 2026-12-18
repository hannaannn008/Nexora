from common import *
import base64,struct,zlib
def png_bytes(w=40,h=30):
    raw=b''.join(b'\x00'+bytes([200,50,50]*w) for _ in range(h))
    def ch(t,d):
        c=struct.pack('>I',len(d))+t+d; return c+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b'')
open('/tmp/test.png','wb').write(png_bytes())
with sync_playwright() as p:
    ctx,pg,errs=boot(p)
    ev=pg.evaluate
    # ---- flashcards
    ev("go('cards')");print('cards lib:',ev("S.cards.length"),'due/new',ev("cardsAll().filter(c=>cardState(c)=='new').length"))
    ev("CF.lib='all';cardsStart('due')");pg.wait_for_timeout(200)
    print('cstudy view',ev("V"),'list',ev("CS.list.length"))
    # tap to flip via pointer events
    box=pg.locator('#swc').bounding_box();cx,cy=box['x']+box['width']/2,box['y']+box['height']/2
    pg.mouse.click(cx,cy);pg.wait_for_timeout(120);print('flipped by tap:',ev("CS.flip"))
    # swipe right => mastered
    pg.mouse.move(cx,cy);pg.mouse.down();pg.mouse.move(cx+60,cy+4,steps=4);pg.mouse.move(cx+200,cy+6,steps=6);pg.mouse.up();pg.wait_for_timeout(450)
    id0=ev("CS.list[0]");print('swipe right ->',ev(f"cmem('{id0}').lr"),'index',ev("CS.i"))
    box=pg.locator('#swc').bounding_box();cx,cy=box['x']+box['width']/2,box['y']+box['height']/2
    pg.mouse.move(cx,cy);pg.mouse.down();pg.mouse.move(cx-60,cy+3,steps=4);pg.mouse.move(cx-210,cy+4,steps=6);pg.mouse.up();pg.wait_for_timeout(450)
    id1=ev("CS.list[1]");print('swipe left ->',ev(f"cmem('{id1}').lr"),'nt in ms',ev(f"cmem('{id1}').nt-Date.now()"))
    # vertical scroll must NOT trigger
    box=pg.locator('#swc').bounding_box();cx,cy=box['x']+box['width']/2,box['y']+30
    pg.mouse.move(cx,cy);pg.mouse.down();pg.mouse.move(cx+4,cy+80,steps=5);pg.mouse.up();pg.wait_for_timeout(300)
    print('vertical drag ignored (index still 2):',ev("CS.i")==2)
    # button on card shouldn't flip/act: click Star
    pg.get_by_text('Star').first.click();pg.wait_for_timeout(100);print('star button works, no flip:',ev("CS.flip")==0)
    pg.get_by_text('Difficult').first.click();pg.wait_for_timeout(100);print('difficult ->',ev(f"cmem(CS.list[2]).lr"))
    pg.get_by_text('Easy').first.click();pg.wait_for_timeout(100)
    ev("cardAnswer('mastered');cardAnswer('forgot')")
    # finish whole deck
    while ev("!CS.done"): ev("cardAnswer('easy')")
    pg.wait_for_timeout(100);print('deck done screen:','Cards complete' in ev("document.body.innerText"))
    # ---- card editor + image + dup
    ev("cardEdit()");pg.wait_for_timeout(100)
    ev("document.getElementById('ce_q').value='Test question?';document.getElementById('ce_a').value='Test answer';document.getElementById('ce_t').value='x, y'")
    pg.locator('input[type=file]').first.set_input_files('/tmp/test.png');pg.wait_for_timeout(600)
    print('card img id',ev("CE.img"))
    ev("cardSave()");pg.wait_for_timeout(200);c=ev("S.cards[S.cards.length-1]");print('card saved',c['q'],c['tags'],c.get('img'))
    print('image in IDB',ev(f"imgGet('{c['img']}').then(v=>!!v&&v.startsWith('data:image'))"))
    # ---- blitz
    ev("go('blitz')");ev("blStart('std','mix',false)");pg.wait_for_timeout(300)
    print('blitz view',ev("V"),'timer text',ev("document.getElementById('blt')&&document.getElementById('blt').textContent"))
    for i in range(6):
        q=ev("BL.list[BL.i]");oi=q['a'] if i%3 else (q['a']+1)%len(q['o'])
        ev(f"blAns({oi})");pg.wait_for_timeout(1000)
    pg.wait_for_timeout(1200)
    print('timer after ~7s',ev("document.getElementById('blt')&&document.getElementById('blt').textContent"),'score',ev("BL.score"),'ok',ev("BL.ok"),'bad',ev("BL.bad"))
    ev("BL.end=Date.now()+300");pg.wait_for_timeout(900)
    print('blitz auto-ended:',ev("BL.done"),'record',ev("JSON.stringify(S.bl[S.bl.length-1])"),'report',('Blitz report' in ev("document.body.innerText")))
    ev("BL=null");
    # ---- organic arena session
    ev("go('oarena')");ev("startList('orgarena',orgPick(5,null))");pg.wait_for_timeout(200)
    print('org session q:',ev("A.l.map(q=>q.fmt).join(' | ')"))
    for k in range(5): answer_one(pg,correct=(k%2==0),conf=1); next_q(pg)
    print('org attempts',ev("S.att.filter(a=>a.id.startsWith('OR')).length"),'mem OR',ev("Object.keys(S.mem).filter(k=>k.startsWith('OR')).length"),'vault OR',ev("Object.keys(S.mv).filter(k=>k.startsWith('OR')).length"))
    ev("go('oarena')");print('arena view stats ok',('arena accuracy' in ev("document.body.innerText")))
    # qById regeneration of OR id
    print('qById OR:',ev("qById(Object.keys(S.mv).find(k=>k.startsWith('OR')))!=null"))
    print('ERRORS',errs[:6]);ctx.close()
