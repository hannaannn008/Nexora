from common import *
with sync_playwright() as p:
    ctx,pg,errs=boot(p)
    pg.evaluate("S.set.n=6;save();start('morning')");pg.wait_for_timeout(300)
    for k in range(6):
        if pg.evaluate("V")!='arena': break
        answer_one(pg,correct=(k%2==0),conf=2); 
        if k==1:
            txt=pg.evaluate("document.querySelector('#m').innerText")
            print('after wrong: chips',('Why did you miss it' in txt),'mnemonic',('My memory hook' in txt))
            pg.get_by_text('Silly Mistake').first.click();pg.wait_for_timeout(80)
            print('category saved:',pg.evaluate("Object.values(S.mv).map(v=>v.cat)"))
            pg.evaluate("(()=>{const t=[...document.querySelectorAll('#m textarea')].pop();t.value='MY HOOK';t.dispatchEvent(new Event('change'))})()")
            id=pg.evaluate("A.l[A.i].id");print('mnemonic stored',pg.evaluate(f"qx('{id}').mn"))
            pg.get_by_text('Helped').first.click();print('hook votes',pg.evaluate(f"qx('{id}').mh"))
        next_q(pg)
    print('view after session',pg.evaluate("V"),'| ses',pg.evaluate("S.ses.length"),'att',pg.evaluate("S.att.length"))
    print('session record',pg.evaluate("JSON.stringify(S.ses[0])"))
    print('vault',pg.evaluate("JSON.stringify(Object.values(S.mv)[0])")[:400])
    print('streak/best',pg.evaluate("JSON.stringify(S.st)"))
    id=pg.evaluate("Object.keys(S.mv)[0]")
    pg.evaluate(f"toggleStar('{id}')");pg.once('dialog',lambda d:d.accept());pg.evaluate(f"toggleVer('{id}')")
    print('qx',pg.evaluate(f"qx('{id}')"))
    pg.evaluate("S.set.vonly=true;save();go('home');S.set.n=6;start('night')");pg.wait_for_timeout(200)
    print('verified-only pool:',pg.evaluate("A?A.l.length:'no session'"),pg.evaluate("A?A.l.every(q=>isVer(q)):null"))
    pg.evaluate("S.set.vonly=false;A=null;go('home')")
    print('queues',pg.evaluate("Object.fromEntries(Object.entries(queues()).map(([k,v])=>[k,v.length]))"))
    pg.evaluate("startList('risk',riskList(S.set.n))");print('risk deck',pg.evaluate("A.l.length"));pg.evaluate("go('home')")
    pg.evaluate("go('vault')");t=pg.evaluate("document.querySelector('#m').innerText");print('vault view:', 'High-Risk' in t, 'Silly' in t)
    print('ERRORS',errs[:6]); ctx.close()
