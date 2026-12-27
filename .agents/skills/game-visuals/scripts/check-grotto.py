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
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        page.set_default_timeout(180000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(origin + '/grotto.html?still')
        for name in ('grotto', 'grotto-flat'):
            if name.endswith('flat'):
                page.click('#pom')
            data = base64.b64decode(page.evaluate('capture()').split(',')[1])
            image = Image.open(io.BytesIO(data)).convert('RGB')
            expected = Image.open(assets / 'benchmarks' / (name + '.png')).convert('RGB')
            delta = sum(ImageStat.Stat(ImageChops.difference(image, expected)).mean) / 3
            print(name, 'Mean RGB difference', round(delta, 4), flush=True)
            assert delta < 3 and not errors, errors
        page.set_viewport_size({'width': 320, 'height': 480})
        assert page.evaluate('document.querySelector("nav").scrollWidth <= innerWidth')
        for command, action in [
            ('step(1)', 'pursue'), ('step(0)', 'hover'),
            ('document.querySelector("#light").click()', 'search'),
            ('step(1.6)', 'patrol'), ('document.querySelector("#light").click()', 'pursue')
        ]:
            page.evaluate(command)
            actual = page.inner_text('#state')
            print(actual, flush=True)
            assert actual == action, (actual, action)
        assert not errors, errors
        browser.close()
