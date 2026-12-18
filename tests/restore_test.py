import time
from common2 import *
BK='/mnt/user-data/attachments/aed048a7-56e1-5f0f-a818-cf2cd2390bda/10fc57bc-DOC-20261128-WA0000..json'
with sync_playwright() as p:
    ctx,pg,errs=boot(p,fx=False)
    pg.on('dialog',lambda d:(print('DIALOG',d.message[:80]),d.accept()))
    pg.evaluate("go('backup')"); pg.wait_for_timeout(500)
    t=time.time(); pg.set_input_files('input[type=file]',BK); pg.wait_for_timeout(4000)
    print('preview secs',round(time.time()-t,1)); print(pg.evaluate("BK.msg"), pg.evaluate("!!BK.pv"), pg.evaluate("BK.pv&&BK.pv.info"))
    print(pg.evaluate("document.querySelector('#m').innerText.slice(0,500)"))
    pg.evaluate("restoreReplace()"); pg.wait_for_timeout(8000)
    print(pg.evaluate("BK.msg"), pg.evaluate("({att:S.att.length,uq:S.uq.length,mt:S.mt.length,mtl:S.mtl.length,v:S.v})"))
    print('errs',errs[:5]); ctx.close()
