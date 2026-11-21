"""Navigation: every sidebar item routes + marks active, search, group collapse, desktop collapse persists, tooltips, top bar help/theme, profile menu, mobile drawer."""
import asyncio, http.server, threading, functools, re, traceback
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8799
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
errs=[]; fails=[]
async def step(name, coro):
    try: await coro; print('OK  ', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, str(e)[:400], [l for l in traceback.format_exc().splitlines() if 'e2e_nav' in l][-1:], flush=True)
async def login(pg, base):
    await pg.goto(base+'#login'); await pg.wait_for_timeout(800); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1500)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':1440,'height':900}); await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        pg = await ctx.new_page(); pg.set_default_timeout(12000)
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type=='error' and 'Failed to load' not in m.text and 'ERR_' not in m.text and 'WebGL' not in m.text else None)
        base=f'http://127.0.0.1:{PORT}/index.html'; await login(pg, base)
        aside = pg.locator('aside').first
        EXPECT = {'Websites':'dashboard','AI Generator':'new','Templates':'templates','Media':'dashboard-media','Forms':'dashboard-forms','Domains':'dashboard-domains','Bookings':'-bookings','E-commerce':'-store','Integrations':'-apps','Team':'dashboard-team','Analytics':'dashboard-sites-','SEO':'-seo','Billing':'dashboard-billing','Settings':'dashboard-settings','Help centre':'help'}
        async def t_items():
            for name, frag in EXPECT.items():
                await pg.goto(base+'#dashboard'); await pg.wait_for_timeout(500)
                await aside.locator(f'nav a:has-text("{name}")').first.click(); await pg.wait_for_timeout(700)
                h = await pg.evaluate('location.hash'); assert frag in h or h=='#'+frag, (name, h)
                if name in ('AI Generator','Templates','Help centre'): continue
                cur = await pg.locator('aside nav a[aria-current=page]').all_inner_texts(); assert cur==[name], (name, cur)
        await step('every sidebar item routes correctly and is marked active', t_items())
        async def t_inview():
            await pg.goto(base+'#dashboard-billing'); await pg.wait_for_timeout(900)
            r = await pg.locator('aside nav a[aria-current=page]').evaluate("e=>{const a=e.getBoundingClientRect(),n=e.closest('nav').getBoundingClientRect();return a.top>=n.top-1&&a.bottom<=n.bottom+1}")
            assert r, 'active item not scrolled into view'
        await step('active item is scrolled into view in the sidebar', t_inview())
        async def t_search():
            await pg.goto(base+'#dashboard'); await pg.wait_for_timeout(500); await pg.keyboard.press('/'); await pg.wait_for_timeout(200); await pg.keyboard.type('book'); await pg.wait_for_timeout(300)
            assert await aside.locator('nav a').all_inner_texts()==['Bookings']
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
            assert await aside.locator('nav a').count()>10
            await pg.keyboard.press('Control+k'); await pg.wait_for_timeout(200); assert await pg.evaluate("document.activeElement.getAttribute('aria-label')")=='Search navigation'
            await pg.keyboard.press('Escape')
        await step('search filters, Escape clears, "/" and Ctrl+K focus it', t_search())
        async def t_groups():
            await aside.locator('button[aria-expanded]:has-text("Manage")').click(); await pg.wait_for_timeout(400)
            assert await aside.locator('nav ul').nth(1).evaluate('e=>e.inert')
            await aside.locator('button[aria-expanded]:has-text("Manage")').click(); await pg.wait_for_timeout(400)
            assert not await aside.locator('nav ul').nth(1).evaluate('e=>e.inert')
        await step('section groups collapse and expand', t_groups())
        async def t_collapse():
            await pg.click('button[aria-label="Collapse sidebar"]'); await pg.wait_for_timeout(500)
            assert round(await aside.evaluate('e=>e.getBoundingClientRect().width'))==64
            await aside.locator('nav a').nth(2).hover(); await pg.wait_for_timeout(250); assert await pg.locator('[role=tooltip]').inner_text()=='Templates'
            await pg.reload(); await pg.wait_for_timeout(1400); assert round(await pg.locator('aside').first.evaluate('e=>e.getBoundingClientRect().width'))==64
            await aside.locator('nav a').nth(3).click(); await pg.wait_for_timeout(700); assert 'dashboard-media' in await pg.evaluate('location.hash')
            await pg.click('button[aria-label="Expand sidebar"]'); await pg.wait_for_timeout(500); assert round(await aside.evaluate('e=>e.getBoundingClientRect().width'))==248
        await step('desktop collapse: icon rail, tooltips, persists, still navigates, expands', t_collapse())
        async def t_topbar():
            await pg.goto(base+'#dashboard-billing'); await pg.wait_for_timeout(800)
            await pg.click('header a[aria-label="Help centre"]'); await pg.wait_for_timeout(700); assert 'help' in await pg.evaluate('location.hash')
            await pg.goto(base+'#dashboard-billing'); await pg.wait_for_timeout(800)
            d0 = await pg.evaluate("document.documentElement.classList.contains('dark')"); await pg.click('header button[aria-label="Toggle dark mode"]'); await pg.wait_for_timeout(200)
            assert d0 != await pg.evaluate("document.documentElement.classList.contains('dark')")
            await pg.click('header button[aria-label="Toggle dark mode"]')
            assert 'Plan & billing' in await pg.inner_text('header nav[aria-label=Breadcrumb]')
        await step('top bar: breadcrumb, help link, theme toggle', t_topbar())
        async def t_profile():
            await aside.locator('button[aria-haspopup=menu]').click(); await pg.wait_for_timeout(250)
            t = await pg.locator('[role=menu]').inner_text(); assert all(x in t for x in ['Settings','Billing','Sign out'])
            await pg.locator('[role=menu] >> text=Settings').click(); await pg.wait_for_timeout(700); assert 'dashboard-settings' in await pg.evaluate('location.hash')
            await aside.locator('button[aria-haspopup=menu]').click(); await pg.click('[role=menu] >> text=Sign out'); await pg.wait_for_timeout(1200)
            assert await pg.evaluate('location.hash') in ('','#','#/')
        await step('profile menu links work and sign out returns home', t_profile())
        await ctx.close()
        m = await b.new_context(viewport={'width':390,'height':844}); await m.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort()); mp = await m.new_page(); mp.set_default_timeout(12000)
        mp.on('pageerror', lambda e: errs.append('M '+str(e)[:300]))
        await login(mp, base)
        async def t_mobile():
            assert not await mp.evaluate('document.documentElement.scrollWidth>innerWidth+1')
            assert not await mp.locator('aside[role=dialog]').evaluate('e=>e.className.includes("translate-x-0")')
            await mp.click('button[aria-label="Open menu"]'); await mp.wait_for_timeout(500); assert await mp.locator('aside[role=dialog]').evaluate('e=>e.className.includes("translate-x-0")')
            await mp.locator('aside[role=dialog] nav a:has-text("Domains")').click(); await mp.wait_for_timeout(800)
            assert 'dashboard-domains' in await mp.evaluate('location.hash'); assert not await mp.locator('aside[role=dialog]').evaluate('e=>e.className.includes("translate-x-0")')
            await mp.click('button[aria-label="Open menu"]'); await mp.wait_for_timeout(400); await mp.keyboard.press('Escape'); await mp.wait_for_timeout(400)
            assert not await mp.locator('aside[role=dialog]').evaluate('e=>e.className.includes("translate-x-0")')
            await mp.click('button[aria-label="Open menu"]'); await mp.wait_for_timeout(400); await mp.click('button[aria-label="Close menu"]'); await mp.wait_for_timeout(400)
            assert not await mp.locator('aside[role=dialog]').evaluate('e=>e.className.includes("translate-x-0")')
        await step('mobile drawer: opens, navigates and closes, Escape and Close work, no overflow', t_mobile())
        await b.close()
    print('console errors:', errs[:5]); print('FAILS:', fails); raise SystemExit(1 if fails or errs else 0)
asyncio.run(main())
