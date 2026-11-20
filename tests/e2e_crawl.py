"""Crawl every screen (desktop + mobile) and click every safe button: no crashes, no console errors,
no error screens, no sideways overflow. Demo mode."""
import asyncio, http.server, threading, functools, re, sys
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8794
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
DANGER = re.compile(r'delete|remove|sign out|log out|revoke|disconnect|unpublish|cancel plan|reset|discard|clear all|erase|restore|leave|close account|archive|deactivate|refund', re.I)
problems = []
SWEEP = '--sweep' in sys.argv

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for vp in ([{'width':1440,'height':900}] if SWEEP else [{'width':1440,'height':900}, {'width':390,'height':844}]):
            mobile = vp['width'] < 500
            ctx = await b.new_context(viewport=vp, is_mobile=mobile, has_touch=mobile, accept_downloads=True)
            await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com|googletagmanager|unsplash|pexels|wa\.me'), lambda r: r.abort())
            pg = await ctx.new_page(); pg.set_default_timeout(6000)
            cur = {'route': ''}
            pg.on('pageerror', lambda e: problems.append((vp['width'], cur['route'], 'PAGEERROR', str(e)[:220])))
            pg.on('console', lambda m: problems.append((vp['width'], cur['route'], 'CONSOLE', m.text[:220])) if m.type == 'error' and 'Failed to load resource' not in m.text and 'ERR_' not in m.text else None)
            pg.on('dialog', lambda d: asyncio.ensure_future(d.dismiss()))
            base = f'http://127.0.0.1:{PORT}/index.html'
            async def go(h, t=900):
                cur['route'] = h; await pg.goto(base + '#' + h); await pg.wait_for_timeout(t)
                body = await pg.inner_text('body')
                if re.search(r'Something went wrong|Application error|Unhandled|is not a function|Cannot read prop', body): problems.append((vp['width'], h, 'ERRORSCREEN', body[:160].replace('\n', ' ')))
                ov = await pg.evaluate('document.documentElement.scrollWidth - innerWidth')
                if ov > 2: problems.append((vp['width'], h, 'OVERFLOW', f'{ov}px'))
                if len(body.strip()) < 40: problems.append((vp['width'], h, 'EMPTY', body[:80]))
            for r in ['', 'templates', 'pricing', 'login', 'signup', 'docs-setup', 'terms', 'privacy', 'help', 'templates-smoke-salt', 'templates-keystone']:
                await go(r)
            await go('login'); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1200)
            sites = await pg.evaluate("() => JSON.parse(localStorage.getItem('ewd:v1')).sites.map(s => [s.slug, s.id, s.status])")
            for r in ['dashboard', 'dashboard-forms', 'dashboard-media', 'dashboard-domains', 'dashboard-billing', 'dashboard-settings', 'dashboard-team', 'new', 'new-smoke-salt', 'admin-templates', 'admin']:
                await go(r)
            tabs = ['overview','orders','kitchen','store','bookings','crm','marketing','events','content','learning','seo','languages','apps','developers']
            for slug, sid, status in ([] if SWEEP else sites):
                for t in tabs: await go(f'dashboard-sites-{sid}-{t}', 700)
                await go(f'editor-{sid}', 1500)
                await go(f's-{slug}', 1200)
                if status == 'published' and 'no published site' in await pg.inner_text('body'): problems.append((vp['width'], f's-{slug}', '404', 'published site not found'))
                # every page of the live site
                paths = await pg.evaluate(f"() => (JSON.parse(localStorage.getItem('ewd:v1')).sites.find(s => s.id === '{sid}').pages || []).map(p => p.path)")
                for path in paths[1:]:
                    await go(f's-{slug}--' + path.strip('/').replace('/', '--'), 700)
                    if status == 'published' and re.search(r'no published site|Page not found', await pg.inner_text('body')): problems.append((vp['width'], f's-{slug}{path}', '404', 'page missing'))
            # ---- button sweep (desktop only): click every safe button on dashboard screens ----
            if SWEEP and not mobile:
                sid = sites[0][1]
                screens = ['dashboard', 'dashboard-forms', 'dashboard-media', 'dashboard-domains', 'dashboard-billing', 'dashboard-settings', 'dashboard-team'] + [f'dashboard-sites-{sid}-{t}' for t in tabs]
                clicked = 0
                for scr in screens:
                    await go(scr, 600); print('sweep', scr, flush=True)
                    n = await pg.locator('main button:visible, main [role=tab]:visible').count()
                    for i in range(min(n, 30)):
                        if i: await go(scr, 350)
                        loc = pg.locator('main button:visible, main [role=tab]:visible').nth(i)
                        try:
                            label = ((await loc.get_attribute('aria-label')) or (await loc.inner_text()) or '').strip()[:40]
                            if not label or DANGER.search(label) or await loc.is_disabled(): continue
                            cur['route'] = f'{scr} → [{label}]'
                            await loc.click(timeout=1500); clicked += 1; await pg.wait_for_timeout(250)
                            body = await pg.inner_text('body')
                            if re.search(r'Something went wrong|Application error', body): problems.append((1440, cur['route'], 'ERRORSCREEN', ''))
                            await pg.keyboard.press('Escape')
                        except Exception as e:
                            pass
                print('buttons clicked', clicked, flush=True)
            await ctx.close()
        await b.close()
    seen = set()
    for pr in problems:
        k = (pr[2], pr[3][:80])
        if k in seen: continue
        seen.add(k); print(*pr)
    print('PROBLEMS', len(seen))
asyncio.run(main())
