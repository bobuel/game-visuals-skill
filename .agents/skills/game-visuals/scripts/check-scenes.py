"""Optional browser regression test. Requires Chromium, Python Playwright and Pillow."""
from pathlib import Path
import base64
import http.server
import io
import shutil
import sys
import threading
from functools import partial

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

assets = Path(__file__).resolve().parents[1] / 'assets'


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with http.server.ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(assets / 'wayfarer'))) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f'http://127.0.0.1:{server.server_port}'
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which('chromium'),
                                    args=['--enable-unsafe-swiftshader'])
        errors = []
        suites = sys.argv[1:] or ['classic', 'remake']
        for edition in suites:
            if edition not in ('classic','remake'):
                raise ValueError('Pass classic or remake')
            for scene in ['duel', 'camp', 'lake']:
                page = browser.new_page(viewport={'width': 1280, 'height': 720})
                page.set_default_timeout(120000)
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
                page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin + '/') else route.abort())
                suffix = '&classic' if edition == 'classic' else ''
                page.goto(f'{origin}/?s={scene}&still=1{suffix}')
                if errors:
                    raise RuntimeError(errors)
                page.wait_for_function('window.ready')
                levels = ['base', 'final'] if suffix else ['remake']
                if scene == 'duel' and not suffix:
                    levels.append('parry')
                for level in levels:
                    if level == 'parry':
                        page.set_viewport_size({'width': 960, 'height': 540})
                        page.reload()
                        page.wait_for_function('window.ready')
                        page.evaluate('window.seek(3.26)')
                    result = page.evaluate('(level) => window.capture(level)', 'final' if level in ('remake', 'parry') else level)
                    data = base64.b64decode(result.pop('png').split(',')[1])
                    image = Image.open(io.BytesIO(data)).convert('RGB')
                    expected = Image.open(assets / 'benchmarks' / f'{scene}-{level}.png').convert('RGB')
                    assert image.size == expected.size
                    delta = sum(ImageStat.Stat(ImageChops.difference(image, expected)).mean) / 3
                    print(scene, level, result, 'Mean RGB difference', round(delta, 4), flush=True)
                    if delta > 3 or errors:
                        raise RuntimeError(f'Inspect {scene} {level} for drift or WebGL errors {errors}')
                page.close()
        browser.close()
    server.shutdown()
