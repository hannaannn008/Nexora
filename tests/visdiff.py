import shutil
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
def shot(path, th, out, v='home', scroll=0):
    shutil.rmtree('/tmp/pwvd', ignore_errors=True)
    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context('/tmp/pwvd', viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); pg.goto('file://' + path); pg.wait_for_timeout(1000)
        pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
        pg.evaluate(f"S.set.theme='{th}';S.set.fx='off';FXT='';go('{v}')"); pg.wait_for_timeout(1300)
        pg.evaluate(f"scrollTo(0,{scroll})"); pg.wait_for_timeout(200); pg.screenshot(path=out); ctx.close()
for th in ['pink', 'racer', 'sketch']:
    for v, sc in [('home', 0), ('home', 600), ('ana', 0)]:
        shot('/tmp/orig/jee-memory-recall/www/index.html', th, f'/tmp/vd_o.png', v, sc); shot('/home/claude/app/jee-memory-recall/www/index.html', th, f'/tmp/vd_n.png', v, sc)
        a, b = Image.open('/tmp/vd_o.png').convert('RGB'), Image.open('/tmp/vd_n.png').convert('RGB')
        d = ImageChops.difference(a, b); bbox = d.getbbox(); px = sum(1 for x in d.convert('L').getdata() if x > 24)
        print(th, v, sc, 'differing px(>24):', px, 'of', a.size[0] * a.size[1], 'bbox', bbox)
