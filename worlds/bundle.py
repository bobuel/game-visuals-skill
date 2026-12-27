"""From the repo root, run python worlds/bundle.py after installing esbuild and three."""
import subprocess, pathlib, shutil
path = pathlib.Path
html = path('worlds/index.html').read_text().split('<script type="importmap">')[0]
js = subprocess.check_output([shutil.which('esbuild') or 'node_modules/.bin/esbuild','worlds/main.js','--bundle','--minify','--format=iife'], text=True)
license = path('node_modules/three/LICENSE').read_text()
path('wayfarer.html').write_text(html+'<!--'+license+'-->\n<script>'+js.replace('</script>',r'<\/script>')+'</script></html>')

# Grotto has its own controls and runs independently of the three-world viewer.
assets = path('.agents/skills/game-visuals/assets/wayfarer')
html = (assets / 'grotto.html').read_text().split('<script type="importmap">')[0]
html = html.replace('<a href="./">Wayfarer</a>', '')
js = subprocess.check_output([shutil.which('esbuild') or 'node_modules/.bin/esbuild',
                              str(assets / 'grotto.js'), '--bundle', '--minify', '--format=iife'], text=True)
path('grotto.html').write_text(html + '<!--' + license + '-->\n<script>' +
                               js.replace('</script>', r'<\/script>') + '</script></html>')
