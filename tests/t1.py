import json,shutil,os
from playwright.sync_api import sync_playwright
UD='/tmp/pwprofile'; shutil.rmtree(UD,ignore_errors=True)
OLD='file:///home/claude/v2/jee-memory-recall/www/index.html'; NEW='file:///home/claude/work/src/nexora-jee/www/index.html'
errs=[]
with sync_playwright() as p:
    ctx=p.chromium.launch_persistent_context(UD,viewport={'width':390,'height':844},accept_downloads=True)
    pg=ctx.new_page(); pg.goto(OLD); pg.wait_for_timeout(1200)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    # make 40 imported questions + play a session in the OLD app
    pg.evaluate("""()=>{for(let i=0;i<40;i++)S.uq.push({id:'UX'+i,s:['Physics','Chemistry','Mathematics'][i%3],ch:'Imp Ch '+(i%5),tp:'T'+i,cat:'concept',ty:'mcq',q:'Imported question '+i+'?',o:['a','b','c','d'],a:i%4,sum:'s',why:'w',der:'d',hook:'h',rel:'r',exc:'e',trap:'t',unv:1});rq();uqDirty=true;save();}""")
    pg.evaluate("start('morning')"); pg.wait_for_timeout(300)
    n=0
    for k in range(40):
        if pg.locator('#m .opt').count()==0: break
        try:
            pg.locator('#m .opt').first.click(timeout=1500)
            pg.locator('.conf .opt').nth(2 if k%2 else 1).click(timeout=1500)
            pg.get_by_text('Check answer').first.click(timeout=1500)
            pg.wait_for_timeout(100)
            btn=pg.locator('#m .btn').filter(has_text='Next').or_(pg.locator('#m .btn').filter(has_text='Finish')).first
            btn.click(timeout=1500); n+=1
        except Exception as e:
            print('old loop break',k,str(e)[:80]); break
    pg.wait_for_timeout(800)
    old=pg.evaluate("({att:S.att.length,ses:S.ses.length,mem:Object.keys(S.mem).length,uq:S.uq.length,theme:S.set.theme,date:S.set.date})")
    print('OLD app state',old,'answered',n)
    pg.evaluate("S.set.theme='knight';S.set.date='2027-02-03';save();flush&&flush()"); pg.wait_for_timeout(800)
    snapshot=pg.evaluate("JSON.stringify({att:S.att.length,mem:S.mem,ses:S.ses,uq:S.uq.length})")
    pg.close()
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(NEW); pg.wait_for_timeout(1500)
    pg.evaluate("document.getElementById('intro')&&document.getElementById('intro').remove()")
    new=pg.evaluate("({v:S.v,att:S.att.length,ses:S.ses.length,mem:Object.keys(S.mem).length,uq:S.uq.length,theme:S.set.theme,date:S.set.date,mv:Object.keys(S.mv).length,cards:S.cards.length,Q:Q.length,streak:streak()})")
    print('NEW app state',new)
    o=json.loads(snapshot)
    ok=(new['att']==o['att'] and new['uq']==o['uq'] and new['ses']==len(o['ses']) and new['mem']==len(o['mem']) and new['date']=='2027-02-03' and new['theme']=='neural')
    print('MIGRATION PRESERVED:',ok)
    # mem equality for a few records
    same=pg.evaluate("(o)=>Object.entries(o).every(([k,v])=>S.mem[k]&&S.mem[k].att==v.att&&S.mem[k].cor==v.cor&&S.mem[k].next==v.next&&S.mem[k].int==v.int)",o['mem'])
    print('MEM RECORDS IDENTICAL:',same)
    print('ERRORS',errs[:5])
    ctx.close()
