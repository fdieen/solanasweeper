"""Compose a cinecode film.html for one SolanaSweeper Short: template engine + brand kit + the short's spec."""
import sys, re, pathlib
spec_path, film_dir = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
here = pathlib.Path(__file__).resolve().parent
film = film_dir / 'film.html'
tpl = (pathlib.Path(sys.argv[3]) / 'templates/quick/film.html').read_text()
brand = (here / 'brand.js').read_text()
spec = spec_path.read_text()
meta = dict(re.findall(r'^// META (\w+): (.*)$', spec, re.M))

start = tpl.index('const CUES = {'); end = tpl.index('// ============================== HELPERS (picture)')
s = tpl[:start] + brand + '\n' + spec + '\n' + tpl[end:]
s = s.replace("const TITLE = 'Untitled';", f"const TITLE = {meta['TITLE']};")
s = s.replace("const PURPOSE = 'cinematic';", "const PURPOSE = 'ad';")
s = s.replace("const DURATION = 8;", f"const DURATION = {meta['DURATION']};")
s = s.replace("const BPM = 96;", f"const BPM = {meta['BPM']};")
s = s.replace("const LOOKS = {", """const LOOKS = {
  'sweeper': { grade: 'contrast(1.03) saturate(1.08)', bloom: 0.3, texture: null, vignette: 0.25, grain: 0.025, grainHold: 1, hold: 24, line: 0, steps: 0,
    palette: { bg: '#07090C', ink: '#F2F4F7', accent: '#14F195', dim: '#2A2F3A' } },""")
s = s.replace("get('look') || 'cinematic-realistic'", "get('look') || 'sweeper'")
s = s.replace("lang: 'tr',", "lang: 'en',")
s = s.replace("roles: { display: null, text: null, mono: null },", """roles: {
    display: { family: 'Space Grotesk', files: { 500: 'fonts/space-grotesk-latin-500-normal.woff2', 700: 'fonts/space-grotesk-latin-700-normal.woff2' } },
    text: { family: 'Space Grotesk', files: { 500: 'fonts/space-grotesk-latin-500-normal.woff2', 700: 'fonts/space-grotesk-latin-700-normal.woff2' } },
    mono: { family: 'JetBrains Mono', files: { 400: 'fonts/jetbrains-mono-latin-400-normal.woff2', 700: 'fonts/jetbrains-mono-latin-700-normal.woff2' } } },""")
s = s.replace("check: { strings: { display: [TITLE] }, sizes: { text: 0.04 } },", "check: { strings: { display: ['SolanaSweeper'] }, sizes: { text: 0.03 } },")
film.write_text(s)
print('wrote', film)
