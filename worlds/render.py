"""Run from repository root with Python Playwright and Chromium installed."""
import sys,threading,http.server,base64,json,shutil
from playwright.sync_api import sync_playwright
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=s.serve_forever,daemon=True).start()
classic = '--classic' in sys.argv
names = [n for n in sys.argv[1:] if n != '--classic']
suffix = '&classic' if classic else ''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
 for name in names or ['lake','camp','duel']:
  t=b.new_page(viewport={'width':1280,'height':720})
  t.on('pageerror',lambda e:print(e,flush=True))
  t.on('console',lambda m: print(m.text[:900],flush=True) if m.type=='error' else None)
  t.goto(f'http://127.0.0.1:{s.server_port}/worlds/?s={name}&still=1{suffix}')
  t.wait_for_function('window.ready',timeout=60000)
  for level in (['base','final'] if classic else ['remake']):
   v=t.evaluate('(l)=>window.capture(l)','final' if level == 'remake' else level)
   path=f'worlds/renders/{name}-{level}'
   open(path+'.png','wb').write(base64.b64decode(v.pop('png').split(',')[1]))
   print(path,v,flush=True)
   json.dump(v,open(path+'.json','w'),indent=2)
  t.close()
 b.close()
