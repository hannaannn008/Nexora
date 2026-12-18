# Nexora Quantum theme: renders every hub screen, checks for JS errors, takes screenshots
from common import *
import shutil
with sync_playwright() as p:
    ctx,pg,errs=boot(p)
    ev=pg.evaluate
    print('theme default:',ev("S.set.theme"),'| title:',pg.title())
    pg.wait_for_timeout(300); pg.screenshot(path='/tmp/nx_home.png')
    pg.evaluate("window.scrollTo(0,700)"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/nx_home2.png')
    for v in ['train','vault','mt','ana','more','settings','bank','backup','radar','planner','audit','cards','blitz','oarena','inolab','retain','sheet']:
        ev(f"go('{v}')"); pg.wait_for_timeout(80)
        t=ev("document.querySelector('#m').innerText.length")
        assert t>20,(v,t)
    ev("go('train')"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/nx_train.png')
    ev("go('settings')"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/nx_settings.png')
    # start a real session
    ev("go('home')"); pg.wait_for_timeout(100)
    pg.locator('.sess').first.click(); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/nx_q1.png')
    pg.locator('#m .opt').first.click(); pg.wait_for_timeout(100)
    if pg.locator('.conf .opt').count(): pg.locator('.conf .opt').nth(2).click()
    pg.screenshot(path='/tmp/nx_q2.png')
    pg.locator('#m .btn').filter(has_text='Check').first.click(); pg.wait_for_timeout(250)
    pg.screenshot(path='/tmp/nx_q3.png')
    # every theme still renders every main screen (no regressions)
    for th in ['neural','pink','sketch','racer','nexus']:
        for v in ['home','train','settings','ana']:
            ev(f"S.set.theme='{th}';FXT='';go('{v}')"); pg.wait_for_timeout(40)
            assert ev("document.querySelector('#m').innerText.length")>20,(th,v)
    print('ERRORS:',errs[:5]); ctx.close()
