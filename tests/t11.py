from common import *
import shutil
INIT="(()=>{const r=Date.now.bind(Date);window.__off=0;Date.now=()=>r()+window.__off})();"
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'}
log=[];mode={'groq':'ok','gem':'ok'}
def handler(route,req):
    if req.method=='OPTIONS': return route.fulfill(status=204,headers=CORS)
    u=req.url;body=req.post_data or '';kind='groq' if 'groq.com' in u else 'gem'
    log.append({'kind':kind,'url':u[:110],'auth':req.headers.get('authorization'),'gkey':req.headers.get('x-goog-api-key'),'body':json.loads(body) if body else None})
    m=mode[kind]
    if m=='429': return route.fulfill(status=429,headers={**CORS,'retry-after':'30'},body='{}')
    if m=='401': return route.fulfill(status=401,headers=CORS,body='{}')
    if m=='abort': return route.abort()
    if kind=='groq': return route.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'choices':[{'message':{'content':'GROQ says: **use the formula** first'}}]}))
    return route.fulfill(status=200,headers={**CORS,'content-type':'application/json'},body=json.dumps({'candidates':[{'content':{'parts':[{'text':'GEMINI says: step 1'}]}}]}))
with sync_playwright() as p:
    shutil.rmtree('/tmp/pw11',ignore_errors=True)
    ctx=p.chromium.launch_persistent_context('/tmp/pw11',viewport={'width':1100,'height':800});ctx.add_init_script(INIT)
    ctx.route('**/api.groq.com/**',handler);ctx.route('**/aiplatform.googleapis.com/**',handler);ctx.route('**/generativelanguage.googleapis.com/**',handler)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
    pg.goto(NEW);pg.wait_for_timeout(1500);ev=pg.evaluate;ev("document.getElementById('intro')&&document.getElementById('intro').remove()")
    # make a finished attempt with wrong answers
    ev("mtStart('jan22s1','practice')")
    for n in range(26,51):
        ev(f"xMove({n});window.__off+=25000");ev(f"X.tmp=(xQ({n}).ty=='num'?String(xQ({n}).a+3):(xQ({n}).a%4)+1);xSaveNext()")
    ev("xFinish(false)");pg.wait_for_timeout(500)
    print('attempt wrong/total',ev("[S.mt[0].inc,S.mt[0].att]"))
    r=ev("aiAsk('sys','hello',[],'t1')");print('AI off ->',r)
    ev("aiSet({on:true})");r=ev("aiAsk('sys','hello',[],'t1')");print('no key ->',r)
    ev("localStorage.setItem('jmr_gk','AQ.fakegeminikey');localStorage.setItem('jmr_qk','gsk_fakegroqkey')")
    r=ev("aiAsk('sys','explain x',[],'c1')");print('text request ->',r['p'],r['txt'][:30],'| first call went to:',log[-1]['kind'],'| bearer ok:',log[-1]['auth']=='Bearer gsk_fakegroqkey','| model:',log[-1]['body']['model'])
    n=len(log);r2=ev("aiAsk('sys','explain x',[],'c1')");print('same request cached (no network):',r2.get('cached'),len(log)==n)
    img='data:image/webp;base64,AAAA'
    r=ev("aiAsk('sys','look at figure',['%s'],'c2')"%img);k=log[-1];print('image request ->',k['kind'],'| Vertex-express URL used for AQ. key:',k['url'].startswith('https://aiplatform.googleapis.com/v1/publishers/google/models/'),'key in query:','key=AQ.fakegeminikey' in k['url'].replace('%2E','.'),'| inlineData sent:',bool(k['body']['contents'][0]['parts'][1].get('inlineData')))
    mode['groq']='429';ev("AIV.cool.q=0");r=ev("aiAsk('sys','new question A',[],'c3')");print('groq 429 -> fallback provider:',r.get('p'),'| groq cooldown set:',ev("AIV.cool.q>Date.now()"))
    r=ev("aiAsk('sys','new question B',[],'c4')");print('while cooling down groq skipped:',log[-1]['kind'],r.get('p'))
    mode['groq']='ok';mode['gem']='401';ev("AIV.cool.q=0;localStorage.removeItem('jmr_qk')");r=ev("aiAsk('sys','q C',[],'c5')");print('invalid key ->',r.get('err'))
    mode['gem']='abort';r=ev("aiAsk('sys','q D',[],'c6')");print('offline ->',r.get('err'))
    mode['gem']='ok';ev("localStorage.setItem('jmr_qk','gsk_fakegroqkey')")
    # not during exam
    ev("mtStart('jan22s1','exam')");r=ev("aiAsk('sys','during exam',[],'c7')");print('blocked during exam:',r.get('err'));ev("X=null;S.mtx={};xClose()")
    # UI: explain a wrong question & summary
    aid=ev("S.mt[0].id");ev(f"MTA='{aid}';MTAT='ques';MTQF='wrong';go('mta')")
    nq=ev("mtAnalyze(S.mt[0]).Q.find(x=>x.status=='wrong').n");pg.locator('#m button',has_text='Explain this mistake').first.click();pg.wait_for_timeout(1200)
    t=ev("document.getElementById('m').innerText");print('AI explanation rendered:','AI explanation' in t,'GROQ says' in t or 'GEMINI says' in t,'| request included image:',any(l['body'] and ('image_url' in json.dumps(l['body']) or 'inlineData' in json.dumps(l['body'])) for l in log[-2:]))
    ev("MTAT='ins';R()");pg.locator('#m button',has_text='AI study summary').click();pg.wait_for_timeout(1200);print('summary rendered:',ev("/AI explanation/.test(document.getElementById('m').innerText)"))
    nlog=len(log);pg.locator('#m button',has_text='top 8 mistakes').click();pg.wait_for_timeout(1500);print('batch = ONE request:',len(log)-nlog,'| items in prompt:',json.dumps(log[-1]['body']).count('Q'))
    # failure keeps local analysis
    mode['groq']='abort';mode['gem']='abort';ev("S.mai={}");pg.locator('#m button',has_text='AI study summary').click();pg.wait_for_timeout(800);t=ev("document.getElementById('m').innerText");print('AI failure message shown, analysis intact:','AI unavailable' in t,'Coach insights' in t)
    # settings UI + keys not in S
    ev("EAT='set';go('mt')");print('settings has key fields:',ev("!!document.getElementById('aik_g')&&!!document.getElementById('aik_q')"),'| keys inside S:',ev("JSON.stringify(S).includes('fakegeminikey')||JSON.stringify(S).includes('fakegroqkey')"))
    print('ERRORS',errs[:5]);ctx.close()
