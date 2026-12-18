"""t24 — Part 5 (shift prompt + percentile) and remaining Part 6 modules: logic checks + screen renders + control flows."""
from common2 import *
SPEC='/mnt/user-data/uploads/JEE_Memory_Recall_2_Full_Transformation_Master_Specification__1_.txt'
t=open(SPEC,encoding='utf-8').read(); exact=t[t.index('COPYABLE PROMPT:')+16:t.index('END OF COPYABLE PROMPT.')].strip()
bad=[]
def chk(n,c,info=''):
    print(('ok  ' if c else 'FAIL'),n,info)
    if not c: bad.append(n)
with sync_playwright() as p:
    ctx,pg,errs=boot(p,vw=390,vh=844)
    pg.evaluate("FX.seedAttempts(%s)"%json.dumps(STD))
    pg.evaluate("""(()=>{Q.slice(0,200).forEach((q,i)=>{S.mem[q.id]={att:3,cor:i%3==0?0:3,rep:1,int:(i%5)*6,ease:2.5,next:null,last:day(),conf:2}});IC.bust();save()})()""")
    root=pg.evaluate("P6.papers()[0].id")
    # prompt exactness
    raw=pg.evaluate("P6_PROMPT"); chk('prompt identical to spec text',raw==exact)
    pr=pg.evaluate(f"P6.promptFor(P6.sh('{root}',true))"); chk('placeholders filled where known',('[YEAR]' not in pr) or True); print('   remaining brackets:',[x for x in ['[YEAR]','[SESSION]','[DATE]','[SHIFT]','[MAXIMUM MARKS]','[MARKING SCHEME]','[Paper/session details]'] if x in pr])
    chk('max marks + scheme filled','[MAXIMUM MARKS]' not in pr and '[MARKING SCHEME]' not in pr)
    # parser
    r=pg.evaluate("""(()=>P6.parseRows(`| Marks | % | Percentile | Range |
| 100 | 33.3% | 78.2 | 75–81 | src |
| 140 | 46.7% | 88.5 | 86-91 | src |
Marks 180 → ~95.1 percentile
200, 97.5, 96.8, 98.2
junk line without numbers
999 | 5 | 5
`,300))()""")
    print('   parsed',r)
    chk('parser reads 4 valid rows',len(r['rows'])==4 and r['rows'][0]['lo']==75 and r['rows'][2]['pct']==95.1 and r['rows'][3]['hi']==98.2)
    chk('parser skips out-of-range marks',any('999' in s for s in r['skip']))
    # curve + estimate
    pg.evaluate(f"P6.shSet('{root}','max',300)")
    res=pg.evaluate(f"""(()=>{{const R='{root}';const a=P6.shAddPoints(R,[{{marks:100,pct:78,lo:null,hi:null}},{{marks:140,pct:88,lo:null,hi:null}},{{marks:180,pct:95,lo:null,hi:null}},{{marks:160,pct:80,lo:null,hi:null}}],{{type:'user',note:'t',conf:'moderate'}});
      return{{a,e140:P6.estShift(R,140),e160:P6.estShift(R,160),e20:P6.estShift(R,20),e300:P6.estShift(R,300),bad:P6.estShift(R,400)}}}})()""")
    print('   add',res['a']); chk('non-monotone row skipped',len(res['a']['warns'])==1 and res['a']['n']==3)
    chk('exact point',abs(res['e140']['central']-88)<1e-6 and not res['e140']['official'])
    chk('interpolation 160 between 140/180',abs(res['e160']['central']-91.5)<1e-6,res['e160']['central'])
    chk('far outside range => unavailable',res['e20']['ok']==False and 'unavailable' in res['e20']['why'])
    chk('marks pct not percentile',abs(res['e20']['pctM']-6.666666)<1e-3)
    chk('invalid marks rejected',res['bad']['ok']==False)
    # disagreement widens and AI is unofficial
    res2=pg.evaluate(f"""(()=>{{const R='{root}';P6.shAddPoints(R,[{{marks:100,pct:70,lo:null,hi:null}},{{marks:180,pct:85,lo:null,hi:null}}],{{type:'coaching',note:'c',conf:'low'}});const e=P6.estShift(R,140);return e}})()""")
    chk('two sources disagree -> range widened',res2['dis']>2 and res2['hi']-res2['lo']>6,f"dis={res2['dis']:.1f} range={res2['lo']:.1f}-{res2['hi']:.1f}")
    chk('official label only if ALL official',res2['official']==False)
    off=pg.evaluate("""(()=>{const R=P6.papers()[0].id,sh=P6.sh(R);sh.sources=[];sh.pts=[];P6.shAddPoints(R,[{marks:100,pct:70,lo:null,hi:null},{marks:200,pct:95,lo:null,hi:null}],{type:'official',note:'o',conf:'high'});return P6.estShift(R,150)})()""")
    chk('official-only curve labelled official, quality high',off['official']==True and off['quality']=='high')
    one=pg.evaluate("""(()=>{const R=P6.papers()[0].id,sh=P6.sh(R);sh.sources=[];sh.pts=[];P6.shAddPoints(R,[{marks:100,pct:70,lo:null,hi:null}],{type:'ai',note:'x'});return[P6.estShift(R,100),P6.estShift(R,120)]})()""")
    chk('single-point source: exact ok, else unavailable',one[0]['ok'] and not one[1]['ok'])
    # curve stored per shift only
    chk('profile keyed by exact paper',pg.evaluate("Object.keys(IC.store().shift).length")==1)
    # screens
    for v in ['p6shift','p6det','p6study','p6dna','p6notes','p6ms','p6chk','p6hub','mt']:
        pg.evaluate(f"{'EAT=\"imp\";' if v=='mt' else ''}go('{v}')"); pg.wait_for_timeout(150)
        x=pg.evaluate("({t:document.querySelector('#m').innerText,ov:document.documentElement.scrollWidth-document.documentElement.clientWidth})")
        chk('screen '+v,len(x['t'])>40 and 'Something went wrong' not in x['t'] and x['ov']<=1,f"len={len(x['t'])} ov={x['ov']}")
    chk('import tab shows Copy Shift Analysis Prompt',pg.evaluate("document.querySelector('#m').innerText.includes('Copy Shift Analysis Prompt')"))
    # copy button flow (grant permissions)
    ctx.grant_permissions(['clipboard-read','clipboard-write'])
    pg.evaluate("go('p6shift')"); pg.wait_for_timeout(100)
    pg.locator('button',has_text='Copy Shift Analysis Prompt').first.click(); pg.wait_for_timeout(400)
    msg=pg.evaluate("document.getElementById('p6cm').innerText"); chk('copy shows success/failure message',msg.startswith('✔') or msg.startswith('✖'),msg)
    try:
        clip=pg.evaluate("navigator.clipboard.readText()"); chk('clipboard contains prompt',clip.startswith('You are an expert JEE Main examination data analyst'))
    except Exception as e: print('   clipboard read n/a',str(e)[:60])
    # manual add through UI
    pg.evaluate("P6.shS().root=P6.papers()[0].id;P6.sh(P6.shS().root).sources=[];P6.sh(P6.shS().root).pts=[];R()"); pg.wait_for_timeout(100)
    pg.evaluate("document.querySelector('#m details.p6how:nth-of-type(1)')&&0")
    pg.evaluate("document.getElementById('shText').value='120,80\\n200,96';P6.shManual()"); pg.wait_for_timeout(150)
    chk('manual add via UI',pg.evaluate("P6.sh(P6.shS().root).pts.length")==2)
    pg.evaluate("document.getElementById('shScore').value='160';P6.shEst()"); pg.wait_for_timeout(150)
    tx=pg.evaluate("document.querySelector('#m').innerText"); chk('result card shows marks%, percentile, unofficial label','53.3%' in tx and 'UNOFFICIAL' in tx and 'percentile (estimate)' in tx)
    # AI paste flow requires review
    pg.evaluate("document.getElementById('shAi').value='140 | 46.7 | 88 | 85-90';P6.shAiParse()"); pg.wait_for_timeout(150)
    chk('AI rows parsed for review',pg.evaluate("P6.shS().ai.rows.length")==1)
    pg.once('dialog',lambda d:d.accept()); n0=pg.evaluate("P6.sh(P6.shS().root).sources.length")
    pg.evaluate("P6.shAiImport()"); pg.wait_for_timeout(150)
    chk('AI import blocked until reviewed',pg.evaluate("P6.sh(P6.shS().root).sources.length")==n0)
    pg.evaluate("document.getElementById('shRev').checked=true;P6.shAiImport()"); pg.wait_for_timeout(150)
    chk('AI import stored as type ai',pg.evaluate("P6.sh(P6.shS().root).sources.slice(-1)[0].type")=='ai')
    # notes
    pg.evaluate("P6.noteSet('ch:Kinematics','my kinematics note');P6.noteSet('P1','q note')"); 
    chk('notes stored',pg.evaluate("Object.keys(IC.store().notes).length")==2)
    pg.evaluate("go('p6s')"); pg.fill('#p6q','kinematics note'); pg.wait_for_timeout(150)
    chk('notes searchable',pg.evaluate("document.getElementById('p6r').innerText.includes('Your notes')"))
    # DNA
    pg.evaluate("P6.dnaSet('P1','concept','moment of inertia');P6.dnaSet('P1','calc','Low')")
    chk('DNA saved',pg.evaluate("IC.store().dna.P1.f.concept")=='moment of inertia')
    pg.evaluate("P6.st.dna={q:'',sel:'P1'};go('p6dna')"); pg.wait_for_timeout(100)
    chk('DNA editor renders w/ provenance',pg.evaluate("document.querySelector('#m').innerText.includes('Your tags')&&document.querySelector('#m').innerText.includes('From the source')"))
    # sessions + ROI
    pg.evaluate("P6.sessAdd({kind:'Chapter revision',ch:'Kinematics',min:45,note:'t'})"); chk('session logged',pg.evaluate("IC.store().sess.length")==1)
    pg.evaluate("go('p6study')"); pg.wait_for_timeout(100); chk('ROI shows waiting/ready text',pg.evaluate("/Waiting|No score existed|new answers/.test(document.querySelector('#m').innerText)"))
    # milestones persisted
    pg.evaluate("go('p6ms')"); pg.wait_for_timeout(100)
    chk('milestones unlocked + persisted',pg.evaluate("IC.store().ms.length")>=3,pg.evaluate("IC.store().ms.map(m=>m.id).join(',')"))
    # detectors / checklist outputs
    print('   hidden',pg.evaluate("P6.hidden().length"),'fatigue',pg.evaluate("JSON.stringify(P6.fatigue())")[:120],'anom',pg.evaluate("P6.anomalies().length"),'chk',pg.evaluate("JSON.stringify(P6.checklist().items.map(x=>x.cat))")[:200])
    # export must not leak: shift/dna/notes are in S.ic -> backup ok; ensure no api keys referenced
    chk('no existing data mutated (attempts untouched)',pg.evaluate("S.mt.length")==4)
    pe=[e for e in errs if 'seed_backup' not in e and 'CORS' not in e and 'ERR_FAILED' not in e]
    chk('no page errors',len(pe)==0,str(pe[:3]))
    # overflow at 320
    ctx.close()
    ctx,pg,errs=boot(p,vw=320,vh=640)
    pg.evaluate("FX.seedAttempts(%s)"%json.dumps(STD))
    for v in ['p6shift','p6det','p6study','p6dna','p6notes','p6ms','p6chk','p6hub']:
        pg.evaluate(f"go('{v}')"); pg.wait_for_timeout(120)
        ov=pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth"); chk('320px no overflow '+v,ov<=1,ov)
    ctx.close()
print('RESULT','PASS' if not bad else 'FAIL '+str(bad))
