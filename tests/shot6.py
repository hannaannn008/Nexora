from common2 import *
import sys
with sync_playwright() as p:
    ud='/tmp/pw_real'; 
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},args=['--allow-file-access-from-files'])
    pg=ctx.new_page(); pg.on('dialog',lambda d:d.accept()); pg.goto(NEW); pg.wait_for_timeout(3500)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    for v,js in [('home',"go('home')"),('ready',"go('p6ready')"),('graph',"go('p6graph');P6.openGraph('Chemical Bonding and Molecular Structure')"),('gen',"go('p6gen')")]:
        pg.evaluate(js); pg.wait_for_timeout(500); pg.screenshot(path=f'/tmp/s_{v}.png',full_page=False)
    print(pg.evaluate("P6.readiness().comps.map(c=>[c.id,c.val==null?null:Math.round(c.val)])"))
    ctx.close()
