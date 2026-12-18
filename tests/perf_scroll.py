# Frame-time benchmark: scroll the Home screen for ~2.5 s under 4x CPU throttle, per theme. Usage: perf_scroll.py <index.html path> label
import sys, json, shutil
from playwright.sync_api import sync_playwright
path, label = sys.argv[1], sys.argv[2]
JS = """async()=>{const iv=[];let last=performance.now(),end=last+2600,y=0,dir=1;
 const max=()=>document.documentElement.scrollHeight-innerHeight;
 await new Promise(r=>{(function f(t){iv.push(t-last);last=t;y+=dir*14;if(y>max()){y=max();dir=-1}if(y<0){y=0;dir=1}scrollTo(0,y);t<end?requestAnimationFrame(f):r()})(last)});
 iv.shift();iv.sort((a,b)=>a-b);const n=iv.length,avg=iv.reduce((a,b)=>a+b,0)/n;
 return{frames:n,avg:+avg.toFixed(1),p95:+iv[Math.floor(n*.95)].toFixed(1),max:+iv[n-1].toFixed(1),janky:iv.filter(x=>x>33.4).length}}"""
out = {}
with sync_playwright() as p:
    for th in sys.argv[3:]:
        shutil.rmtree('/tmp/pwperf', ignore_errors=True)
        ctx = p.chromium.launch_persistent_context('/tmp/pwperf', viewport={'width': 390, 'height': 844})
        pg = ctx.new_page(); pg.goto('file://' + path); pg.wait_for_timeout(1200)
        pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
        cdp = ctx.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        pg.evaluate(f"S.set.theme='{th}';S.set.fx='full';FXT='';R()"); pg.wait_for_timeout(1500)
        r = pg.evaluate(JS)
        # re-render cost (navigating between screens), 20 hops
        t = pg.evaluate("(()=>{const t=performance.now();for(let i=0;i<20;i++){go(['home','train','more','ana'][i%4])}return +((performance.now()-t)/20).toFixed(1)})()")
        r['render_ms'] = t; out[th] = r; ctx.close()
print(label.ljust(8), json.dumps(out))
