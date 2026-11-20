import asyncio, re, http.server, threading, functools
from playwright.async_api import async_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8785),functools.partial(Q,directory=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','dist-preview'))); threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':1440,'height':900}); await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.on('console', lambda m: errs.append(m.text[:200]) if m.type=='error' and 'Failed to load' not in m.text and 'ERR_' not in m.text else None)
        base='http://127.0.0.1:8785/index.html'
        await pg.goto(base+'#login'); await pg.wait_for_timeout(1000); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1800)
        aside=pg.locator('aside').first
        labels=await aside.locator('nav a').all_inner_texts(); print('items:', labels)
        await pg.screenshot(path='/tmp/sidebar_desk.png')
        # click every nav item and verify navigation + active indicator
        for name in ['Media','Forms','Domains','Bookings','E-commerce','Integrations','Team','Analytics','SEO','Billing','Settings','AI Generator','Templates']:
            await pg.goto(base+'#dashboard'); await pg.wait_for_timeout(700)
            await aside.locator(f'nav a:has-text("{name}")').first.click(); await pg.wait_for_timeout(900)
            url=pg.url.split('#')[-1]
            cur = await pg.locator('aside nav a[aria-current=page]').all_inner_texts() if await pg.locator('aside').count() else ['(no sidebar)']
            print(f'{name:13s} -> {url:45s} active={cur}')
        await pg.goto(base+'#dashboard'); await pg.wait_for_timeout(800)
        # search
        await pg.keyboard.press('/'); await pg.wait_for_timeout(200); await pg.keyboard.type('book'); await pg.wait_for_timeout(300)
        print('search book ->', await aside.locator('nav a').all_inner_texts()); await pg.screenshot(path='/tmp/sidebar_search.png')
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900); print('enter ->', pg.url.split('#')[-1])
        await pg.goto(base+'#dashboard'); await pg.wait_for_timeout(800)
        # collapse groups
        await aside.locator('button[aria-expanded]:has-text("Manage")').click(); await pg.wait_for_timeout(400)
        h=await aside.locator("nav ul").nth(1).evaluate("e=>e.getBoundingClientRect().height"); inert=await aside.locator("nav ul").nth(1).evaluate("e=>e.inert"); print("Manage list height after collapse:", h, "inert:", inert)
        await aside.locator('button[aria-expanded]:has-text("Manage")').click(); await pg.wait_for_timeout(400)
        # collapse sidebar
        await pg.click('button[aria-label="Collapse sidebar"]'); await pg.wait_for_timeout(500)
        w=await aside.evaluate('e=>e.getBoundingClientRect().width'); print('collapsed width', w)
        await aside.locator('nav a').nth(2).hover(); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/sidebar_collapsed.png')
        await pg.reload(); await pg.wait_for_timeout(1500); print('persisted width', await pg.locator('aside').first.evaluate('e=>e.getBoundingClientRect().width'))
        await pg.click('button[aria-label="Expand sidebar"]'); await pg.wait_for_timeout(400)
        # profile menu
        await aside.locator('button[aria-haspopup=menu]').click(); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/sidebar_profile.png')
        print('menu:', await pg.locator('[role=menu]').inner_text())
        await pg.keyboard.press('Escape')
        # light mode
        await pg.evaluate("localStorage.setItem('ewd:theme','light')"); await pg.reload(); await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/sidebar_light.png')
        await ctx.close()
        # mobile
        m=await b.new_context(viewport={'width':390,'height':844}); await m.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        mp=await m.new_page(); mp.on('pageerror', lambda e: errs.append('M '+str(e)[:200]))
        await mp.goto(base+'#login'); await mp.wait_for_timeout(1000); await mp.click('text=Explore the demo account'); await mp.wait_for_timeout(1800)
        print('mob overflow', await mp.evaluate('document.documentElement.scrollWidth>innerWidth+1'))
        await mp.click('button[aria-label="Open menu"]'); await mp.wait_for_timeout(500); await mp.screenshot(path='/tmp/sidebar_mob.png')
        await mp.locator('[role=dialog] nav a:has-text("Domains")').click(); await mp.wait_for_timeout(900)
        print('mob nav ->', mp.url.split('#')[-1], 'drawer open:', await mp.locator('[role=dialog]').evaluate('e=>e.className.includes("translate-x-0")'))
        await mp.click('button[aria-label="Open menu"]'); await mp.wait_for_timeout(400); await mp.keyboard.press('Escape'); await mp.wait_for_timeout(400)
        print('esc closes:', not await mp.locator('[role=dialog]').evaluate('e=>e.className.includes("translate-x-0")'))
        await b.close()
    print('errors', errs[:6])
asyncio.run(main()); srv.shutdown()
