# Generates the Nexora logo (SVG masters) and renders PNG masters with Chromium (playwright).
import sys, os
from playwright.sync_api import sync_playwright

def defs(uid=""):
    return f'''
<defs>
  <radialGradient id="bg{uid}" cx="50%" cy="34%" r="78%"><stop offset="0" stop-color="#26307f"/><stop offset=".45" stop-color="#11174a"/><stop offset="1" stop-color="#05060f"/></radialGradient>
  <linearGradient id="chrome{uid}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#cdd6ff"/><stop offset=".5" stop-color="#6f7ab8"/><stop offset=".56" stop-color="#e9edff"/><stop offset="1" stop-color="#a9b4ee"/></linearGradient>
  <linearGradient id="ring{uid}" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#22e5ff"/><stop offset=".35" stop-color="#8b5cff"/><stop offset=".62" stop-color="#ff9a2e"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>
  <linearGradient id="brain{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34f0ff"/><stop offset=".55" stop-color="#6f7dff"/><stop offset="1" stop-color="#c05cff"/></linearGradient>
  <radialGradient id="halo{uid}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#5b6cff" stop-opacity=".55"/><stop offset="1" stop-color="#5b6cff" stop-opacity="0"/></radialGradient>
  <filter id="glow{uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="glowS{uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>
  <clipPath id="shape{uid}"><rect width="512" height="512" rx="112"/></clipPath>
  <clipPath id="front{uid}"><rect x="0" y="256" width="512" height="200"/></clipPath>
  <clipPath id="back{uid}"><rect x="0" y="0" width="512" height="256"/></clipPath>
</defs>'''

HEMI = "M256 112C240 98 214 98 200 112C182 102 156 112 152 134C132 140 122 164 134 182C120 200 128 226 148 234C152 256 178 268 200 260C214 272 240 270 256 256Z"
FOLDS = ["M200 112C196 134 214 144 208 166", "M152 134C172 140 178 158 164 172", "M134 182C156 182 170 196 164 216",
         "M148 234C170 230 190 238 196 260", "M208 166C226 172 240 188 232 206C228 226 244 238 256 240", "M176 150C186 158 190 170 184 184"]
NODES = [(208,166),(164,172),(164,216),(196,260),(232,206),(184,184),(200,112)]

def brain(uid):
    h = f'<path d="{HEMI}" fill="#0b1240" fill-opacity=".72" stroke="url(#brain{uid})" stroke-width="7" stroke-linejoin="round"/>'
    f = "".join(f'<path d="{d}" fill="none" stroke="url(#brain{uid})" stroke-width="4.2" stroke-linecap="round"/>' for d in FOLDS)
    n = "".join(f'<circle cx="{x}" cy="{y}" r="5.5" fill="#eaffff"/>' for x, y in NODES)
    one = h + f + n
    glowL = f'<g filter="url(#glow{uid})" opacity=".8">{one}</g>'
    mir = 'transform="translate(512,0) scale(-1,1)"'
    return (f'<g transform="translate(0,-6)">{glowL}<g {mir}>{glowL}</g>{one}<g {mir}>{one}</g>'
            f'<line x1="256" y1="112" x2="256" y2="256" stroke="#9fe8ff" stroke-width="3" opacity=".7"/></g>')

def wordmark(uid):
    J = "M0 0H64V56Q64 84 32 84H0V64H28Q44 64 44 52V20H0Z"
    E = "M0 0H62V20H20V32H56V50H20V64H62V84H0Z"
    letters = f'<path d="{J}"/><path transform="translate(78,0)" d="{E}"/><path transform="translate(156,0)" d="{E}"/>'
    g = f'<g transform="translate(146,298) skewX(-12)">'
    return (f'{g}<g fill="#6aa7ff" filter="url(#glowS{uid})" opacity=".9" transform="translate(0,2)">{letters}</g>'
            f'<g fill="url(#chrome{uid})" stroke="#2b3585" stroke-width="1.6" stroke-linejoin="round">{letters}</g></g>')

def ring(uid, rx=218, ry=76):
    e = f'<ellipse cx="256" cy="256" rx="{rx}" ry="{ry}" fill="none" stroke="url(#ring{uid})" stroke-width="10" stroke-linecap="round"/>'
    glow = f'<ellipse cx="256" cy="256" rx="{rx}" ry="{ry}" fill="none" stroke="url(#ring{uid})" stroke-width="16" opacity=".55" filter="url(#glow{uid})"/>'
    thin = f'<ellipse cx="256" cy="256" rx="{rx-14}" ry="{ry-9}" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="1.6"/>'
    return (f'<g transform="rotate(-17 256 256)"><g clip-path="url(#back{uid})" opacity=".72">{glow}{e}</g></g>',
            f'<g transform="rotate(-17 256 256)"><g clip-path="url(#front{uid})">{glow}{e}{thin}</g></g>')

def star(x, y, r, fill="#ffe08a"):
    return f'<path transform="translate({x},{y})" d="M0 {-r}C{r*.12} {-r*.12} {r*.12} {-r*.12} {r} 0C{r*.12} {r*.12} {r*.12} {r*.12} 0 {r}C{-r*.12} {r*.12} {-r*.12} {r*.12} {-r} 0C{-r*.12} {-r*.12} {-r*.12} {-r*.12} 0 {-r}Z" fill="{fill}"/>'

def facets():
    P = ["M0 0L170 120L90 300Z", "M512 0L360 90L430 280Z", "M0 512L150 380L250 512Z", "M512 512L380 400L300 512Z", "M170 120L360 90L256 200Z", "M90 300L150 380L256 330Z", "M430 280L380 400L256 330Z"]
    return "".join(f'<path d="{p}" fill="#7f8cff" fill-opacity="{.05+.02*(i%3)}" stroke="#8fa0ff" stroke-opacity=".16" stroke-width="1.2"/>' for i, p in enumerate(P))

def svg(kind="full", uid=""):
    back, front = ring(uid)
    bg = ""
    if kind in ("full", "square"):
        rx = 112 if kind == "full" else 0
        clip = f'clip-path="url(#shape{uid})"' if kind == "full" else ""
        bg = f'<g {clip}><rect width="512" height="512" fill="url(#bg{uid})"/>{facets()}</g><circle cx="256" cy="230" r="230" fill="url(#halo{uid})"/>' + (f'<rect x="3" y="3" width="506" height="506" rx="110" fill="none" stroke="#8fa0ff" stroke-opacity=".35" stroke-width="3"/>' if kind == "full" else "")
    body = f'{bg}{back}{brain(uid)}{wordmark(uid)}{front}{star(422,128,26)}{star(96,396,18,"#aef3ff")}{star(404,408,10)}{star(120,120,9,"#ffffff")}'
    if kind == "bare":  # transparent, for adaptive icon foreground / in-app header
        body = f'<circle cx="256" cy="240" r="215" fill="url(#halo{uid})"/>' + body
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">{defs(uid)}{body}</svg>'

def render(svgtxt, out, size, transparent):
    html = f'<html><body style="margin:0;background:transparent">{svgtxt.replace("width=\"512\" height=\"512\"", f"width=\"{size}\" height=\"{size}\"",1)}</body></html>'
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={"width": size, "height": size})
        pg.set_content(html); pg.screenshot(path=out, omit_background=True, clip={"x":0,"y":0,"width":size,"height":size}); b.close()

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    full, bare, sq = svg("full", "a"), svg("bare", "b"), svg("square", "c")
    open(f"{here}/nexora_icon.svg", "w").write(full); open(f"{here}/nexora_mark.svg", "w").write(bare)
    render(full, f"{here}/nexora_icon_1024.png", 1024, False)
    render(bare, f"{here}/nexora_mark_1024.png", 1024, True)
    open(f"{here}/nexora_square.svg", "w").write(sq); render(sq, f"{here}/nexora_square_1024.png", 1024, False)
    print("ok")
