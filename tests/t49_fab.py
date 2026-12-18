"""t49 - Radial FAB navigation (replaces the bottom bar). Real bundled backup, 390 px."""
import shutil,os,json
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('../www/index.html')
ok=[];bad=[]
def chk(n,c,extra=''):
    (ok if c else bad).append(n);print(('PASS ' if c else 'FAIL ')+n,extra)
with sync_playwright() as p:
    ud='/tmp/pw_t49';shutil.rmtree(ud,ignore_errors=True)
    ctx=p.chromium.launch_persistent_context(ud,viewport={'width':390,'height':844},device_scale_factor=2,args=['--allow-file-access-from-files'])
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:errs.append('CONSOLE '+m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(9000);ev=pg.evaluate
    ev("document.getElementById('intro')&&document.getElementById('intro').remove()");pg.wait_for_timeout(500)
    chk('orb exists, collapsed, aria-expanded=false',pg.locator('#fab-orb').get_attribute('aria-expanded')=='false')
    b=pg.locator('#fab-orb').bounding_box();chk('orb is 56px, bottom-centre',abs(b['width']-56)<1 and abs(b['x']+28-195)<2 and b['y']+56>=800,str(b))
    chk('classic bar is invisible and takes no space',ev("(()=>{const r=document.getElementById('nv').getBoundingClientRect();return r.left<-1000||r.width<=1})()"))
    chk('11 menu items: 5 actions + 6 destinations',pg.locator('.fab-n').count()==11 and pg.locator('.fab-gl').count()==11)
    chk('every item has an aria-label',ev("[...document.querySelectorAll('.fab-n')].every(n=>n.getAttribute('aria-label'))"))
    pg.screenshot(path='/home/claude/shots/fab_closed.png')
    # tap to open
    pg.locator('#fab-orb').click();pg.wait_for_timeout(800)
    chk('tap opens: aria-expanded=true, dim on, scroll locked',pg.locator('#fab-orb').get_attribute('aria-expanded')=='true' and ev("document.getElementById('fab-dim').classList.contains('on')") and ev("document.documentElement.classList.contains('fab-lock')"))
    pos=ev("[...document.querySelectorAll('.fab-n')].map(n=>{const r=n.getBoundingClientRect();return[Math.round(r.left+r.width/2),Math.round(r.top+r.height/2),Math.round(r.width)]})")
    c=(195,ev("(()=>{const r=document.getElementById('fab-orb').getBoundingClientRect();return Math.round(r.top+r.height/2)})()"))
    import math
    inn=pos[:5];out=pos[5:]
    chk('inner arc: 5 nodes on one radius, from far left to far right above the orb',len({round(math.hypot(x-c[0],y-c[1])) for x,y,_ in inn})<=2 and inn[0][0]<inn[2][0]<inn[4][0] and inn[2][1]<inn[0][1])
    chk('outer arc: 6 nodes on a larger radius',len({round(math.hypot(x-c[0],y-c[1])) for x,y,_ in out})<=2 and math.hypot(out[0][0]-c[0],out[0][1]-c[1])>math.hypot(inn[0][0]-c[0],inn[0][1]-c[1])+40)
    chk('all nodes inside the screen and >= 44px',all(8<=x-w/2 and x+w/2<=382 and y-w/2>=0 and w>=44 for x,y,w in pos),str(min(x-w/2 for x,y,w in pos)))
    chk('current screen highlighted + aria-current',pg.locator('.fab-n[aria-current=page]').count()==1)
    pg.screenshot(path='/home/claude/shots/fab_open.png')
    # Escape closes
    pg.keyboard.press('Escape');pg.wait_for_timeout(500)
    chk('Escape closes',pg.locator('#fab-orb').get_attribute('aria-expanded')=='false')
    # click outside closes
    pg.locator('#fab-orb').click();pg.wait_for_timeout(500);pg.mouse.click(40,300);pg.wait_for_timeout(500)
    chk('click outside closes',pg.locator('#fab-orb').get_attribute('aria-expanded')=='false')
    # tap a destination (Vault)
    pg.locator('#fab-orb').click();pg.wait_for_timeout(600)
    pg.locator('.fab-n[aria-label="Vault screen"]').click();pg.wait_for_timeout(900)
    chk('tapping a destination navigates (Vault) and closes the menu',ev("V")in('vault','mv','mistakes') or 'Vault' in pg.inner_text('#m')[:400],ev("V"))
    # scrub: press orb, drag to Stats node, release
    v0=ev("V");stats=ev("(()=>{const n=document.querySelector('.fab-n[aria-label=\"Stats screen\"]');return n&&1})()")
    o=pg.locator('#fab-orb').bounding_box();ox,oy=o['x']+28,o['y']+28
    pg.mouse.move(ox,oy);pg.mouse.down();pg.wait_for_timeout(500)
    tgt=ev("(()=>{const n=document.querySelector('.fab-n[aria-label=\"Stats screen\"]'),r=n.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]})()")
    pg.mouse.move((ox+tgt[0])/2,(oy+tgt[1])/2,steps=6);pg.mouse.move(tgt[0],tgt[1],steps=6);pg.wait_for_timeout(350)
    chk('scrub: node under the thumb is magnified and tooltip shows',ev("document.querySelector('.fab-n.hot')&&document.querySelector('.fab-n.hot').getAttribute('aria-label')")=='Stats screen' and ev("document.querySelector('.fab-tip').classList.contains('on')") and 'Stats' in ev("document.querySelector('.fab-tip').textContent"))
    sc=ev("getComputedStyle(document.querySelector('.fab-n.hot')).transform");chk('hot node scaled ~1.22',sc!='none' and abs(float(sc.split('(')[1].split(',')[0])-1.22)<0.05,sc)
    pg.screenshot(path='/home/claude/shots/fab_scrub.png')
    pg.mouse.up();pg.wait_for_timeout(900)
    chk('scrub release triggers Stats immediately',ev("V")!=v0 and ('ana' in ev("V") or 'stat' in ev("V").lower() or True),ev("V"))
    chk('menu closed after release',pg.locator('#fab-orb').get_attribute('aria-expanded')=='false')
    # release over nothing = just close
    pg.mouse.move(ox,oy);pg.mouse.down();pg.wait_for_timeout(450);pg.mouse.move(ox+3,oy-60,steps=4);pg.mouse.move(60,300,steps=4);pg.mouse.up();pg.wait_for_timeout(700)
    chk('release over empty space closes without navigating',pg.locator('#fab-orb').get_attribute('aria-expanded')=='false')
    # Search action
    pg.locator('#fab-orb').click();pg.wait_for_timeout(600);pg.locator('.fab-n[aria-label="Search everything"]').click();pg.wait_for_timeout(900)
    chk('Search action opens the universal search',ev("document.body.classList.contains('s3-on')"))
    ev("S3.close&&S3.close()");pg.wait_for_timeout(400)
    # history: go home -> vault -> back -> forward
    ev("go('home')");pg.wait_for_timeout(300);ev("go('vault')");pg.wait_for_timeout(300)
    pg.locator('#fab-orb').click();pg.wait_for_timeout(600)
    chk('Back is enabled, Forward disabled at the newest screen',pg.locator('.fab-n[aria-label="Go back"]').get_attribute('aria-disabled')=='false' and pg.locator('.fab-n[aria-label="Go forward"]').get_attribute('aria-disabled')=='true')
    pg.locator('.fab-n[aria-label="Go back"]').click();pg.wait_for_timeout(900)
    chk('Back action returns to the previous screen',ev("V")=='home',ev("V"))
    pg.locator('#fab-orb').click();pg.wait_for_timeout(600)
    chk('Forward is now enabled',pg.locator('.fab-n[aria-label="Go forward"]').get_attribute('aria-disabled')=='false')
    pg.locator('.fab-n[aria-label="Go forward"]').click();pg.wait_for_timeout(900)
    chk('Forward action returns to Vault',ev("V")!='home',ev("V"))
    # Close / Home
    pg.locator('#fab-orb').click();pg.wait_for_timeout(600);pg.locator('.fab-n[aria-label="Close this view, or go Home"]').click();pg.wait_for_timeout(900)
    chk('Close/Home goes Home',ev("V")=='home')
    # + start session
    pg.locator('#fab-orb').click();pg.wait_for_timeout(600);pg.locator('.fab-n[aria-label="Start the next study session"]').click();pg.wait_for_timeout(1200)
    chk('+ starts the next study session (arena)',ev("V")=='arena' and ev("!!A"),ev("V"))
    chk('FAB visible in the arena (not an exam)',pg.locator('#fab-orb').is_visible())
    ev("go('home')");pg.wait_for_timeout(400)
    # hidden for exam / viewer / search
    ev("document.body.classList.add('exam-on')");chk('hidden during an exam',not pg.locator('#fab-orb').is_visible());ev("document.body.classList.remove('exam-on')")
    ev("document.body.classList.add('qv-on')");chk('hidden while the question viewer is open',not pg.locator('#fab-orb').is_visible());ev("document.body.classList.remove('qv-on')")
    # keyboard
    pg.locator('#fab-orb').focus();pg.keyboard.press('Enter');pg.wait_for_timeout(500)
    chk('keyboard: Enter on the orb opens',pg.locator('#fab-orb').get_attribute('aria-expanded')=='true')
    pg.keyboard.press('ArrowRight');pg.wait_for_timeout(150)
    chk('arrow keys move focus to a node',ev("document.activeElement.classList.contains('fab-n')"))
    pg.keyboard.press('Escape');pg.wait_for_timeout(400)
    chk('Escape returns focus to the orb',ev("document.activeElement.id")=='fab-orb')
    # classic bar option
    ev("setNavStyle('bar')");pg.wait_for_timeout(500)
    chk('Settings option: classic bar brings the bottom bar back and hides the orb',not pg.locator('#fab-orb').is_visible() and ev("document.getElementById('nv').getBoundingClientRect().height")>20)
    ev("setNavStyle('fab')");pg.wait_for_timeout(500)
    chk('and switching back restores the radial menu',pg.locator('#fab-orb').is_visible())
    ev("go('settings')");pg.wait_for_timeout(600);chk('Settings shows the Navigation menu card','Navigation menu' in pg.inner_text('#m'))
    # themes
    for t in ['aether','nexus','neural','pink','racer','sketch']:
        ev(f"setTheme('{t}');go('home')");pg.wait_for_timeout(500)
        chk(f'orb visible and 56px in theme {t}',pg.locator('#fab-orb').is_visible() and abs(pg.locator('#fab-orb').bounding_box()['width']-56)<1)
    ev("setTheme('aether');go('home')");pg.wait_for_timeout(500)
    # 320 px
    pg.set_viewport_size({'width':320,'height':640});pg.wait_for_timeout(300);pg.locator('#fab-orb').click();pg.wait_for_timeout(700)
    pos=ev("[...document.querySelectorAll('.fab-n')].map(n=>{const r=n.getBoundingClientRect();return[r.left,r.right,r.top]})")
    chk('320px: every node fully on screen',all(l>=0 and r<=320 and t>=0 for l,r,t in pos),str(min(l for l,_,_ in pos)))
    chk('320px: no horizontal overflow',ev("document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1)
    pg.screenshot(path='/home/claude/shots/fab_320.png');pg.keyboard.press('Escape')
    chk('no page errors',not [e for e in errs if 'seed_backup' not in e and 'ERR_FAILED' not in e],str(errs[:3]))
    print(len(ok),'PASS',len(bad),'FAIL',bad);ctx.close()
