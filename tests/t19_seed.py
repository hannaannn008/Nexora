from common2 import *
with sync_playwright() as p:
    ud='/tmp/pw_seed'; shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':700},args=['--allow-file-access-from-files'])
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
    pg.goto(NEW); pg.wait_for_timeout(9000)
    print(pg.evaluate("({att:S.att.length,uq:S.uq.length,mt:S.mt.length,mtl:S.mtl.length,v:S.v,seeded:!!(S.ic&&S.ic.seeded),err:STORE_ERR})"))
    pg.reload(); pg.wait_for_timeout(4000); print('reload',pg.evaluate("({att:S.att.length,mt:S.mt.length})")); print(errs[:3]); ctx.close()
