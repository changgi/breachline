import sys, pathlib, time
sys.path.insert(0,'scripts')
import sandbox_browser as sb
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=sb.launch(p,attempts=5)
    pg=b.new_context(viewport={'width':1400,'height':900}).new_page()
    sb.goto(pg,'https://changgi.github.io/breachline/?lang=en',attempts=4)
    pg.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'",timeout=30000)
    print(pg.evaluate("document.querySelector('.specimen__unit').outerHTML"))
    print(pg.evaluate("document.querySelector('#input-status').textContent"))
    print(pg.evaluate("document.querySelector('#score-note').textContent"))
    print(pg.evaluate("JSON.stringify(Object.keys(window.__d||{}))"))
    b.close()
