from common2 import *
import time
BK='/mnt/user-data/attachments/aed048a7-56e1-5f0f-a818-cf2cd2390bda/10fc57bc-DOC-20261128-WA0000..json'
with sync_playwright() as p:
    ctx,pg,errs=boot(p,fx=False)
    pg.on('dialog',lambda d:(print('dialog:',d.message[:80]),d.accept()))
    pg.evaluate("go('backup')"); pg.wait_for_timeout(500)
    pg.set_input_files('input[type=file]',BK); pg.wait_for_timeout(3000)
    t=time.time()
    try:
        pg.locator('button',has_text='Replace everything').click(timeout=5000)
        pg.wait_for_timeout(6000)
    except Exception as e: print('click fail',str(e)[:200])
    print('secs',round(time.time()-t,1),'msg:',pg.evaluate("BK.msg"))
    print(pg.evaluate("({att:S.att.length,uq:S.uq.length,mt:S.mt.length,mtl:S.mtl.length,v:S.v,err:STORE_ERR})"))
    pg.reload(); pg.wait_for_timeout(3000)
    print('after reload',pg.evaluate("({att:S.att.length,uq:S.uq.length,mt:S.mt.length,v:S.v,err:STORE_ERR})"))
    print('ERR',errs[:5]); ctx.close()
