"""Plan & billing: overview, usage, interval switch + prices, comparison, review modal, demo upgrade/downgrade, cancel, return banners, guest flow, responsive."""
import asyncio, http.server, threading, functools, re, traceback
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8795
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
errs=[]; fails=[]
async def step(name, coro):
    try: await coro; print('OK  ', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, str(e)[:500], [l for l in traceback.format_exc().splitlines() if 'e2e_billing' in l][-1:], flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':1440,'height':950})
        await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        pg = await ctx.new_page(); pg.set_default_timeout(15000)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type=='error' and 'Failed to load resource' not in m.text and 'WebGL' not in m.text and 'ERR_' not in m.text else None)
        base=f'http://127.0.0.1:{PORT}/index.html'
        db = lambda: pg.evaluate("() => JSON.parse(localStorage.getItem('ewd:v1'))")
        txt = lambda: pg.inner_text('main')
        norm = lambda s: s.replace(',','').replace(' ','').replace(' ','')
        await pg.goto(base+'#login'); await pg.wait_for_timeout(600); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>{const d=JSON.parse(localStorage.getItem('ewd:v1')); d.users.forEach(p=>{p.plan='free'}); localStorage.setItem('ewd:v1',JSON.stringify(d));}")
        await pg.goto(base+'#dashboard-billing'); await pg.reload(); await pg.wait_for_timeout(1200)

        async def t_overview():
            o = await pg.inner_text('[data-testid=billing-overview]'); assert 'Free' in o and 'AI credits reset' in o, o
            assert await pg.locator('[data-testid=usage-meters] [role=progressbar]').count()>=4
            m = await pg.inner_text('[data-testid=usage-meters]'); assert 'Websites' in m and 'AI credits' in m and 'Media storage' in m and 'Published' in m
            await pg.screenshot(path='/home/claude/shots/billing-top.png', full_page=True)
        await step('overview shows plan, status, usage meters', t_overview())

        async def t_prices():
            t = norm(await txt())
            for x in ['R166','R374','R999','R11990','2monthsfree']: assert x in t, (x, t[:600])
            await pg.click('button:has-text("Monthly")'); await pg.wait_for_timeout(300); t = norm(await txt())
            for x in ['R199','R449','R1199']: assert x in t, x
            assert 'Billedmonthly' in t
            await pg.click('button:has-text("Yearly")'); await pg.wait_for_timeout(300)
            assert 'billedyearly' in norm(await txt()).lower()
            assert 'mostpopular' in norm(await txt()).lower()
        await step('interval switch shows exact prices and savings', t_prices())

        async def t_compare():
            await pg.click('[data-testid=toggle-compare]'); await pg.wait_for_timeout(500)
            t = await pg.inner_text('[data-testid=compare-table]')
            for x in ['Websites','AI credits per month','Media storage','Custom domains','Priority support','10 GB']: assert x in t, x
        await step('comparison table lists limits per plan', t_compare())

        async def t_review():
            await pg.click('[data-testid=plan-pro]'); await pg.wait_for_selector('[data-testid=review-modal]')
            r = norm(await pg.inner_text('[data-testid=review-modal]')); assert 'R4490' in r and 'year' in r and 'save' in r.lower(), r
            assert 'demo' in (await pg.inner_text('[role=dialog].z-\\[100\\]')).lower()
            await pg.screenshot(path='/home/claude/shots/billing-review.png')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            assert (await db())['users'][0]['plan']=='free'
        await step('review modal states price before payment; closing changes nothing', t_review())

        async def t_upgrade():
            await pg.click('[data-testid=plan-pro]'); await pg.wait_for_selector('[data-testid=review-confirm]'); await pg.click('[data-testid=review-confirm]'); await pg.wait_for_timeout(1200)
            assert any(p['plan']=='pro' for p in (await db())['users'])
            o = await pg.inner_text('[data-testid=billing-overview]'); assert 'Pro' in o and 'R449' in o, o
            assert await pg.locator('[data-testid=cancel-open]').is_visible()
            assert await pg.locator('[data-testid=plan-pro]').is_disabled()
        await step('demo upgrade changes plan and shows cancel option', t_upgrade())

        async def t_switch_down():
            await pg.click('[data-testid=plan-starter]'); await pg.wait_for_selector('[data-testid=review-modal]')
            assert '10' in await pg.inner_text('[data-testid=review-modal]')
            await pg.click('[data-testid=review-confirm]'); await pg.wait_for_timeout(1200)
            assert any(p['plan']=='starter' for p in (await db())['users'])
        await step('switching to a lower paid plan works', t_switch_down())

        async def t_cancel():
            await pg.click('[data-testid=cancel-open]'); await pg.wait_for_selector('[data-testid=cancel-modal]')
            c = await pg.inner_text('[data-testid=cancel-modal]'); assert 'Free plan' in c and 'stay on your account' in c
            await pg.click('[data-testid=cancel-confirm]'); await pg.wait_for_timeout(1200)
            assert all(p['plan']=='free' for p in (await db())['users'])
            assert not await pg.locator('[data-testid=cancel-open]').count()
        await step('cancel explains consequences and returns to Free', t_cancel())

        async def t_banners():
            await pg.goto(base+'?status=success#dashboard-billing'); await pg.wait_for_timeout(1200)
            assert 'Payment received' in await txt()
            await pg.goto(base+'?status=cancelled#dashboard-billing'); await pg.wait_for_timeout(1200)
            t = await txt(); assert 'Checkout cancelled' in t and 'Nothing was charged' in t
            await pg.goto(base+'#dashboard-billing'); await pg.wait_for_timeout(600)
        await step('return banners for success and cancelled checkout', t_banners())

        async def t_faq():
            await pg.click('summary:has-text("When am I charged?")'); await pg.wait_for_timeout(200)
            assert 'secure page' in await txt()
        await step('limits, renewals and charges explained', t_faq())

        async def t_resp():
            for w,h,n in [(390,844,'mobile'),(820,1180,'tablet'),(1440,950,'desktop')]:
                await pg.set_viewport_size({'width':w,'height':h}); await pg.wait_for_timeout(400)
                ov = await pg.evaluate("()=>document.documentElement.scrollWidth-document.documentElement.clientWidth"); assert ov<=1, (n,ov)
                await pg.screenshot(path=f'/home/claude/shots/billing-{n}.png', full_page=True)
            await pg.emulate_media(color_scheme='dark'); await pg.evaluate("()=>document.documentElement.classList.add('dark')"); await pg.wait_for_timeout(400)
            await pg.screenshot(path='/home/claude/shots/billing-dark.png', full_page=True)
            await pg.evaluate("()=>document.documentElement.classList.remove('dark')")
        await step('no horizontal overflow on mobile/tablet/desktop; dark screenshot', t_resp())

        async def t_guest():
            await pg.evaluate("()=>{localStorage.clear()}"); await pg.goto(base+'#new'); await pg.wait_for_timeout(1500)
            await pg.goto(base+'#dashboard-billing'); await pg.wait_for_timeout(1500)
            t = await txt(); assert 'Guest' in t or 'Free' in t, t[:200]
            await pg.click('[data-testid=plan-pro]'); await pg.wait_for_timeout(800)
            assert 'account' in (await pg.inner_text('body')).lower()
        await step('guest is asked to create an account before upgrading', t_guest())
        await b.close()
    print('console errors:', errs[:5]); print('FAILS:', fails)
    raise SystemExit(1 if fails or errs else 0)
asyncio.run(main())
