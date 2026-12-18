from common2 import *
BK='/mnt/user-data/attachments/aed048a7-56e1-5f0f-a818-cf2cd2390bda/10fc57bc-DOC-20261128-WA0000..json'
with sync_playwright() as p:
    ctx,pg,errs=boot(p,fx=False)
    pg.evaluate("go('backup')"); pg.wait_for_timeout(500)
    pg.set_input_files('input[type=file]',BK); pg.wait_for_timeout(4000)
    print('msg:',pg.evaluate("BK.msg"), '| pv err:',pg.evaluate("BK.pv&&BK.pv.err"), '| info:',pg.evaluate("BK.pv&&BK.pv.info"))
    print('ERR',errs[:5])
    ctx.close()
