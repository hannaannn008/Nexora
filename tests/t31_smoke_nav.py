from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch()
    for w in (320,390,768):
        pg=b.new_page(viewport={'width':w,'height':800});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto('file:///home/claude/app/nexora-jee/www/index.html');pg.wait_for_timeout(600)
        tabs=pg.eval_on_selector_all('nav button, .dock button, .nav button, [data-go]','els=>els.map(e=>e.getAttribute("data-go")||e.textContent.trim().slice(0,12))')
        ov=[]
        for t in ['home','train','vault','arena','stats','more','bank']:
            try:
                pg.evaluate(f"go('{t}')");pg.wait_for_timeout(150)
                ov.append((t,pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")))
            except Exception as e: ov.append((t,'ERR '+str(e)[:50]))
        # import screen with broken JSON through real UI
        pg.evaluate("go('bank')");pg.wait_for_timeout(200)
        print(w,'errors:',errs,'overflow-ok:',ov)
    b.close()
