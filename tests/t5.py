from common import *
import subprocess,os,base64
with sync_playwright() as p:
    ctx,pg,errs=boot(p)
    ev=pg.evaluate; ev("S.set.blind='off';save()")
    # ---- question editor with image, all formats
    ev("go('bank')");ev("qNew()");pg.wait_for_timeout(100)
    ev("document.getElementById('qe_c').value='Rotational Motion';document.getElementById('qe_q').value='Image based: moment of inertia of the shown body?';document.getElementById('qe_o').value='MR²\\n½MR²\\n⅖MR²\\n⅔MR²';document.getElementById('qe_a').value='3';document.getElementById('qe_g').value='mi, shapes';document.getElementById('qe_m').value='Solid sphere = 2 fifths'")
    pg.locator('input[type=file]').first.set_input_files('/tmp/test.png');pg.wait_for_timeout(500)
    print('editor kept typed text after image:',ev("document.getElementById('qe_q').value.length>5"))
    ev("qeSave()");pg.wait_for_timeout(200)
    u=ev("S.uq[S.uq.length-1]");print('saved q: ty',u['ty'],'a',u['a'],'img',bool(u.get('img')),'unv',u.get('unv'),'tags',ev(f"qx('{u['id']}').tags"),'mn',ev(f"qx('{u['id']}').mn"))
    # AR + num + multi + rec formats
    for ty,qq,oo,aa in [('ar','Assertion (A): x. Reason (R): y.','', '1'),('num','Value of g (m/s²)?','','9.8'),('multi','Select scalars','Mass\\nVelocity\\nEnergy','1,3'),('rec','Name the unit of force','','newton'),('match','Match A-1','A-1, B-2\\nA-2, B-1','1'),('rxn','Product of ethene + Br₂?','1,2-dibromoethane\\nethanol','1')]:
        ev("qNew()");ev(f"document.getElementById('qe_y').value='{ty}';qeRead();R()")
        ev(f"document.getElementById('qe_c').value='Kinematics';document.getElementById('qe_q').value='{qq}';document.getElementById('qe_a').value='{aa}'"+(f";document.getElementById('qe_o').value='{oo}'" if oo else ""))
        ev("qeSave()");pg.wait_for_timeout(120)
    print('formats saved:',ev("S.uq.map(q=>q.ty+'/'+(q.fmt||'-'))"))
    # validation: bad answer index rejected
    ev("qNew();document.getElementById('qe_c').value='K';document.getElementById('qe_q').value='bad';document.getElementById('qe_o').value='a\\nb';document.getElementById('qe_a').value='9'")
    pg.once('dialog',lambda d:(print('validation alert:',d.message[:60]),d.accept()));ev("qeSave()");ev("QE=null;go('bank')")
    # ---- CSV import preview, dup detection, commit, no overwrite
    csv='s,ch,tp,cat,ty,q,o1,o2,o3,o4,a,sum,tags\nPhysics,Kinematics,suvat,equation,mcq,CSV question one?,aa,bb,cc,dd,B,sm,"t1;t2"\nPhysics,Kinematics,suvat,equation,mcq,CSV question one?,aa,bb,cc,dd,B,sm,t1\nMathematics,Algebra,x,concept,multi,CSV multi?,p,q,r,,"A,C",sm,\nChemistry,Org,x,reagent,mcq,Broken answer?,a,b,,,Z,sm,\n'
    before=ev("S.uq.length")
    ev("go('bank')");ev(f"document.getElementById('ij').value={json.dumps(csv)};impPreview()");pg.wait_for_timeout(100)
    r=ev("({fmt:IMP.res.fmt,good:IMP.res.good.length,dup:IMP.res.dup.length,bad:IMP.res.bad})");print('CSV preview',r)
    ev("qImpCommit()");after=ev("S.uq.length");print('imported',after-before,'unverified:',ev("S.uq.slice(-2).every(q=>q.unv&&!qx(q.id).vf)"),'tags from csv:',ev("qx(S.uq[S.uq.length-2].id).tags"))
    # re-import same -> all dup
    ev(f"go('bank');document.getElementById('ij').value={json.dumps(csv)};impPreview()");r=ev("({good:IMP.res.good.length,dup:IMP.res.dup.length})");print('re-import duplicates skipped:',r)
    # JSON import with explicit existing id must not overwrite
    ev("IMP.res=null;IMP.txt='';go('bank')")
    ev("document.getElementById('ij').value=JSON.stringify([{id:S.uq[0].id,s:'Physics',ch:'X',q:'new text different',ty:'mcq',o:['a','b'],a:0}]);impPreview()");print('id clash rejected as dup:',ev("IMP.res.dup.length"))
    # cards import
    ev("IMP.kind='c';IMP.res=null;IMP.txt='';R()");ev("document.getElementById('ij').value='lib,s,ch,q,a,ex,df,tags,mn\\nphy,Physics,Kinematics,New card Q?,New card A,ex,m,tag1;tag2,mn1\\nphy,Physics,Kinematics,Third equation of motion,dup,,m,,'; impPreview()")
    print('cards preview',ev("({good:IMP.res.good.length,dup:IMP.res.dup.length})"));ev("qImpCommit()");print('card tags',ev("S.cards[S.cards.length-1].tags"))
    # filters
    ev("IMP={kind:'q',txt:'',res:null};go('bank')")
    for f in ['all','star','diff','risk','vf','uv','miss','new']:
        ev(f"BF='{f}';R()")
    print('bank filters render OK; recently added count',ev("BF='new';Q.filter(bfOK).length"))
    ev("BF='all'")
    # delete user question keeps image? edit existing
    id=ev("S.uq[S.uq.length-1].id");ev(f"qEdit('{id}')");print('edit loads',ev("QE.id==S.uq[S.uq.length-1].id"));ev("QE=null;go('bank')")
    # image-based question renders in arena & lazy hydrates
    uid=ev("S.uq.find(q=>q.img).id");ev(f"startList('t',[QM.get('{uid}')])");pg.wait_for_timeout(400)
    print('image shown in arena:',ev("(()=>{const i=document.querySelector('#m img.qimg');return !!i&&i.src.startsWith('data:image')})()"))
    print('ERRORS',errs[:6]);ctx.close()
