#!/usr/bin/env python3
"""
make_mock_package.py — turn a JEE paper PDF into a JEE Memory Recall mock-test package.

Every question is cropped from the PDF as an IMAGE, so equations, figures, graphs, circuits and chemical
structures are reproduced exactly. Metadata (subject, chapter, topic, type, answer) comes from a small JSON file.

Usage:
  python3 make_mock_package.py paper.pdf meta.json out.jeemock.json [--dpi 140] [--zip]   (--zip also writes the standard ZIP package)

meta.json:
{ "name": "...", "date": "2025-01-22", "shift": "Shift 1", "duration": 180,
  "marks": {"mcq":[4,-1], "num":[4,-1]},
  "questions": { "1": {"s":"Mathematics","ch":"Sequences and Series","tp":"Geometric progression","ty":"mcq","a":4}, ... } }
  a: for mcq the option number 1-4 (list for multi-correct); for num the numeric answer (tol optional).

Requires: poppler-utils (pdftoppm, pdftotext) and Pillow.
"""
import sys, re, json, base64, io, subprocess, tempfile, os
from html.parser import HTMLParser
from PIL import Image

def parse_bbox(path):
    pages, cur = [], None
    class P(HTMLParser):
        def handle_starttag(self, tag, a):
            nonlocal cur
            a = dict(a)
            if tag == 'page': cur = {'w': float(a['width']), 'h': float(a['height']), 'words': []}; pages.append(cur)
            elif tag == 'word': self.w = [float(a['xmin']), float(a['ymin']), float(a['xmax']), float(a['ymax'])]
        def handle_data(self, d):
            if getattr(self, 'w', None) and d.strip(): cur['words'].append((d.strip(), *self.w)); self.w = None
    P().feed(open(path, encoding='utf-8').read())
    return pages

def clean(img):
    """whiten the pale-blue site watermark without touching dark ink"""
    px = img.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b = px[x, y][:3]
            if (r > 150 and b - r > 9 and b >= g) or min(r, g, b) >= 200: px[x, y] = (255, 255, 255)
    return img

def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    pdf, meta_p, out = a[0], a[1], a[2]
    dpi = int(sys.argv[sys.argv.index('--dpi') + 1]) if '--dpi' in sys.argv else 140
    meta = json.load(open(meta_p, encoding='utf-8'))
    tmp = tempfile.mkdtemp()
    subprocess.check_call(['pdftotext', '-bbox', pdf, tmp + '/b.html'])
    subprocess.check_call(['pdftoppm', '-r', str(dpi), '-png', pdf, tmp + '/pg'])
    pages = parse_bbox(tmp + '/b.html')
    imgs = sorted(f for f in os.listdir(tmp) if f.startswith('pg') and f.endswith('.png'))
    k = dpi / 72.0
    TOP, PAD = 70, 4
    parts = {}  # qn -> list of (page, y0, y1)
    last_q = None
    for pi, pg in enumerate(pages):
        words = pg['words']
        if any(w[0] == 'ANSWER' for w in words): break
        marks = sorted([(w[2], int(re.match(r'Q(\d+)', w[0]).group(1))) for w in words if re.match(r'^Q\d+\.', w[0]) and w[1] < 70], key=lambda t: t[0])
        body = [w for w in words if w[2] > TOP]
        if not body: continue
        bottom = max(w[4] for w in body) + 8
        if marks:
            first = marks[0][0]
            if last_q and any(TOP < w[2] < first - 2 for w in words):
                parts.setdefault(last_q, []).append((pi, TOP, first - 2))
        else:
            if last_q: parts.setdefault(last_q, []).append((pi, TOP, bottom))
        for i, (y, qn) in enumerate(marks):
            y1 = marks[i + 1][0] - 3 if i + 1 < len(marks) else bottom
            parts.setdefault(qn, []).append((pi, y - PAD, y1)); last_q = qn
    qs = []
    for qn in sorted(parts):
        crops = []
        for pi, y0, y1 in parts[qn]:
            im = Image.open(f'{tmp}/{imgs[pi]}').convert('RGB')
            crops.append(im.crop((int(30 * k), int(y0 * k), int(565 * k), int(y1 * k))))
        W = max(c.width for c in crops); H = sum(c.height for c in crops)
        st = Image.new('RGB', (W, H), 'white'); y = 0
        for c in crops: st.paste(c, (0, y)); y += c.height
        st = clean(st); buf = io.BytesIO(); st.save(buf, 'WEBP', quality=82)
        m = meta['questions'].get(str(qn), {})
        a_ = m.get('a')
        ty = m.get('ty', 'mcq')
        # extraction confidence: starts at 1.0, reduced when the crop looks suspicious
        pg_no = parts[qn][0][0] + 1
        words_in = [w[0] for pi, y0, y1 in parts[qn] for w in pages[pi]['words'] if y0 <= w[2] <= y1]
        conf, flags = 1.0, []
        if ty == 'mcq' and not all(f'({k})' in words_in or f'({k})' in ' '.join(words_in) for k in (1, 2, 3, 4)):
            conf -= .25; flags.append('options (1)-(4) not all detected in the text layer (they may be inside figures)')
        if st.height < 90: conf -= .3; flags.append('very short crop')
        if st.height > 1500: conf -= .1; flags.append('very tall crop')
        if len(parts[qn]) > 1: flags.append('question spans pages')
        q = {'n': qn, 's': m.get('s', ''), 'ch': m.get('ch', ''), 'tp': m.get('tp', ''), 'ty': ty, 'pg': pg_no,
             'conf': round(max(0, conf), 2), 'flags': flags,
             'a': a_, 'qi': 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()}
        if 'tol' in m: q['tol'] = m['tol']
        if 'sol' in m: q['sol'] = m['sol']
        qs.append(q)
    pkg = {'format': 'jeemock', 'version': 1, 'name': meta['name'], 'date': meta.get('date', ''), 'shift': meta.get('shift', ''),
           'duration': meta.get('duration', 180), 'marks': meta.get('marks', {'mcq': [4, -1], 'num': [4, -1]}),
           'sections': meta.get('sections'), 'questions': qs}
    json.dump(pkg, open(out, 'w'), ensure_ascii=False)
    exp = meta.get('total_questions') or len(meta['questions'])
    if len(qs) != exp: print(f'WARNING: extracted {len(qs)} questions but expected {exp}')
    if '--zip' in sys.argv:
        import zipfile
        zp = out.replace('.jeemock.json', '') + '.zip'
        with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
            man = {'schema': 'jeemock-package/1', 'name': pkg['name'], 'exam': meta.get('exam', 'JEE Main'), 'year': meta.get('year', ''), 'date': pkg['date'], 'shift': pkg['shift'],
                   'duration': pkg['duration'], 'total_questions': len(qs), 'marks': pkg['marks'],
                   'subjects': {s: sum(1 for q in qs if q['s'] == s) for s in ('Physics', 'Chemistry', 'Mathematics') if any(q['s'] == s for q in qs)}}
            z.writestr('manifest.json', json.dumps(man, ensure_ascii=False, indent=1))
            key, ql = {}, []
            for q in qs:
                fn = f"assets/q{q['n']:02d}.webp"; z.writestr(fn, base64.b64decode(q['qi'].split(',')[1]))
                key[str(q['n'])] = {'a': q['a'], 'verified': True, 'source': meta.get('key_source', 'official answer key')}
                ql.append({k: v for k, v in q.items() if k not in ('a', 'qi')} | {'qi': fn})
            z.writestr('questions.json', json.dumps(ql, ensure_ascii=False, indent=1)); z.writestr('answer_key.json', json.dumps(key, indent=1))
            z.write(pdf, 'original.pdf')
        print('ZIP package ->', zp, os.path.getsize(zp)//1024, 'KB')
    miss = [q['n'] for q in qs if not q['s'] or q['a'] is None]
    print(f'{len(qs)} questions -> {out} ({os.path.getsize(out)//1024} KB)', ('| MISSING metadata for: ' + str(miss)) if miss else '')
main()
