from common import *
import subprocess
with sync_playwright() as p:
    ctx,pg,errs=boot(p); ev=pg.evaluate
    # ---- PDF formula sheet (web download path)
    ev("S.set.blind='off';save()")
    for kind,sub in [('weakphy','all'),('chem','all'),('math','all')]:
        ev(f"SH.kind='{kind}';SH.sub='{sub}';SH.all=true;SH.ch='all';go('sheet')")
        ev("sheetBuild()");pg.wait_for_timeout(900)
        print(kind,'pages',len(ev("SH.pages||[]")),'items',len(ev("sheetItems()")))
        with pg.expect_download(timeout=8000) as d: ev("sheetSave()")
        f=f'/tmp/sheet_{kind}.pdf';d.value.save_as(f)
        print('  pdf bytes',os.path.getsize(f) if (os:=__import__('os')) else 0, subprocess.run(['qpdf','--check',f],capture_output=True,text=True).stdout.strip().split('\n')[-1][:60])
        subprocess.run(['pdftoppm','-r','60','-png','-f','1','-l','1',f,f'/tmp/sheet_{kind}'])
    print(subprocess.run(['pdfinfo','/tmp/sheet_chem.pdf'],capture_output=True,text=True).stdout.split('\n')[:12])
    # weak-only with nothing weak
    ev("SH.kind='weakphy';SH.all=false;SH.pages=null;go('sheet')");print('weak-only empty msg ok:',ev("sheetItems().length"))
    # ---- horizontal overflow check on every view & theme at phone + tablet widths
    bad=[]
    for vw,vh in [(360,740),(820,1180)]:
        pg.set_viewport_size({'width':vw,'height':vh})
        for th in ['neural','pink','sketch','racer']:
            ev(f"S.set.theme='{th}';save()")
            for v in ['home','train','more','vault','cards','blitz','oarena','radar','retain','pairs','planner','mocks','audit','syl','ana','bank','settings','backup','sheet','lab','repair']:
                ev(f"go('{v}')");pg.wait_for_timeout(60)
                o=ev("document.documentElement.scrollWidth-document.documentElement.clientWidth")
                if o>1: bad.append((vw,th,v,o))
    print('HORIZONTAL OVERFLOW cases:',bad[:15],len(bad))
    print('ERRORS',errs[:6]);ctx.close()
