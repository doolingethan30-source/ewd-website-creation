"""Real customer journeys end to end (demo mode): signup → template → edit → publish → live form → inbox;
connect PayFast; sample-content warning; visitor booking; settings, team, billing, media."""
import asyncio, http.server, threading, functools, re, traceback, base64
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8796
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
errs=[]; fails=[]
async def step(name, coro, pg=None):
    try:
        await coro; print('OK  ', name, flush=True)
    except Exception as e:
        fails.append(name); print('FAIL', name, str(e).split('\n')[0][:300], [l for l in traceback.format_exc().splitlines() if 'e2e_journeys' in l][-1:], flush=True)
        if pg: await pg.screenshot(path=f'/home/claude/shots/j-fail-{len(fails)}.png')

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':1440,'height':900}, accept_downloads=True)
        await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com|googletagmanager|unsplash|pexels|wa\.me'), lambda r: r.abort())
        pg = await ctx.new_page(); pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type=='error' and 'Failed to load resource' not in m.text and 'ERR_' not in m.text else None)
        base=f'http://127.0.0.1:{PORT}/index.html'
        async def go(h, t=900): await pg.goto(base+'#'+h); await pg.wait_for_timeout(t)
        db = lambda: pg.evaluate("() => JSON.parse(localStorage.getItem('ewd:v1'))")
        st = {}

        async def new_customer():
            await go('signup'); await pg.fill('#name','Thandi Test'); await pg.fill('#email','thandi@test.co.za'); await pg.fill('#pw','supersecret1')
            await pg.click('form button[type=submit]'); await pg.wait_for_timeout(1500)
            assert (await pg.evaluate('location.hash')) == '#dashboard'
            await go('new-iron-district', 1500); await pg.fill('#tpl-name','Forge Gym Kimberley'); await pg.click('[data-testid=use-template]'); await pg.wait_for_timeout(2500)
            h = await pg.evaluate('location.hash'); assert h.startswith('#editor-'), h
            st['sid'] = h[8:]
            # edit the hero headline inline
            el = pg.locator('[data-edit="title"]').first
            await el.click(); await pg.keyboard.press('Control+A'); await pg.keyboard.type('Train hard in Kimberley'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(600)
            # add a section, then undo it
            d0 = await db(); n0 = len([s for s in d0['sites'] if s['id']==st['sid']][0]['pages'][0]['blocks'])
            await pg.click('button:has-text("FAQ")'); await pg.wait_for_timeout(900)
            await pg.keyboard.press('Control+z'); await pg.wait_for_timeout(1500)
            d = await db(); s = [s for s in d['sites'] if s['id']==st['sid']][0]; st['slug'] = s['slug']
            heads = [b['props'].get('title') for b in s['pages'][0]['blocks'] if b['type']=='hero']
            assert 'Train hard in Kimberley' in heads, heads
            assert len(s['pages'][0]['blocks']) == n0, ('undo should remove the added section', n0, len(s['pages'][0]['blocks']))
            # publish
            await pg.get_by_role('button', name='Publish', exact=True).first.click(); await pg.wait_for_timeout(700)
            await pg.locator('[role=dialog] button:has-text("Publish")').last.click(); await pg.wait_for_timeout(1800)
            assert await pg.locator('text=Your site is live').count(), 'publish dialog should confirm'
        await step('new customer: signup → template → inline edit → add + undo → publish', new_customer(), pg)

        async def live_form():
            d = await db(); s = [s for s in d['sites'] if s['id']==st['sid']][0]
            path = next(p['path'] for p in s['pages'] if any(b['type']=='contact' for b in p['blocks']))
            await go(f"s-{st['slug']}" + ('' if path=='/' else '--' + path.strip('/').replace('/','--')), 1500)
            assert 'Train hard in Kimberley' in await pg.inner_text('body') or path != '/'
            form = pg.locator('form').filter(has=pg.locator('button[type=submit]')).last
            for inp in await form.locator('input:not([type=hidden]):not([type=checkbox]):not([name=_hp]), textarea').all():
                t = await inp.get_attribute('type')
                await inp.fill('lead@example.com' if t=='email' else '0821234567' if t=='tel' else 'I would like to join, please call me back.')
            await form.locator('button[type=submit]').click(); await pg.wait_for_timeout(1200)
            body = await pg.inner_text('body')
            assert re.search(r'thank|sent|received|we’ll be in touch', body, re.I), body[-300:]
            await go('dashboard-forms', 1200)
            assert 'lead@example.com' in await pg.inner_text('main'), 'submission should appear in the Forms inbox'
            # and in the site CRM
            await go(f"dashboard-sites-{st['sid']}-crm", 1200)
            assert 'lead@example.com' in await pg.inner_text('main'), 'lead should be captured in the CRM'
        await step('live site contact form → Forms inbox + CRM', live_form(), pg)

        async def account_pages():
            await go('dashboard-settings', 1000)
            name = pg.locator('main input').first; print('    name field value:', await name.input_value()); await name.fill('Thandi Mokoena')
            await pg.locator('main button:has-text("Save changes")').first.click(); await pg.wait_for_timeout(800)
            d = await db(); assert any(u.get('fullName')=='Thandi Mokoena' for u in d['users']), [(u.get('fullName'),u.get('email')) for u in d['users']][:3]
            await go('dashboard-billing', 1000)
            body = await pg.inner_text('main')
            for x in ['Free','Starter','Pro','Business','R166','R374','R999','R11 990']: assert x.replace(' ','') in body.replace(' ','').replace('\u00a0','').replace(',',''), x
            await pg.click('button:has-text("Monthly")'); await pg.wait_for_timeout(300); body = (await pg.inner_text('main')).replace(',','').replace(' ','').replace('\u00a0','')
            for x in ['R199','R449','R1199']: assert x in body, x
            await go('dashboard-media', 900)
            png = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
            await pg.locator('input[type=file]').first.set_input_files({'name':'logo.png','mimeType':'image/png','buffer':png}); await pg.wait_for_timeout(1500)
            d = await db(); assert any('logo' in (m.get('name') or '') for m in d.get('media', [])), 'uploaded image should be in the media library'
        await step('account: settings save, billing plans, media upload', account_pages(), pg)

        async def site_limit():
            # Free plan, already 1 site: generating another must stop BEFORE any AI work and offer a way forward
            await go('new', 1200)
            await pg.fill('#prompt', 'A guesthouse website in Kimberley with four rooms and online booking')
            await pg.click('button:has-text("Generate website")'); await pg.wait_for_timeout(1200)
            gate = pg.locator('[data-testid=site-limit]'); assert await gate.count(), 'limit screen should appear before generating'
            t = await gate.inner_text(); assert 'no credits were used' in t and 'Forge Gym Kimberley' in t, t
            d = await db(); used = [u for u in d['users'] if u['email']=='thandi@test.co.za'][0]['aiCreditsUsed']
            await gate.locator('button:has-text("Replace")').click(); await pg.wait_for_timeout(500)
            await pg.locator('[role=dialog] button:has-text("Delete and continue")').click()
            for _ in range(40):
                await pg.wait_for_timeout(1000)
                if (await pg.evaluate('location.hash')).startswith('#editor-'): break
            assert (await pg.evaluate('location.hash')).startswith('#editor-'), 'generation should finish after replacing'
            d = await db(); mine = [x for x in d['sites'] if x['ownerId']==[u for u in d['users'] if u['email']=='thandi@test.co.za'][0]['id']]
            assert len(mine) == 1 and mine[0]['name'] != 'Forge Gym Kimberley', [x['name'] for x in mine]
        await step('free plan: site limit caught before generating, replace → new site', site_limit(), pg)

        # second, separate browser session for the demo account
        ctx = await b.new_context(viewport={'width':1440,'height':900}, accept_downloads=True)
        await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com|googletagmanager|unsplash|pexels|wa\.me'), lambda r: r.abort())
        pg = await ctx.new_page(); pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type=='error' and 'Failed to load resource' not in m.text and 'ERR_' not in m.text else None)

        async def payments_card():
            await go('login'); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1200)
            ids = await pg.evaluate("() => Object.fromEntries(JSON.parse(localStorage.getItem('ewd:v1')).sites.map(s => [s.slug, s.id]))")
            st['ids'] = ids; shop = ids['kopje-goods']
            await go(f'dashboard-sites-{shop}-store', 1200); await pg.locator('main button', has_text=re.compile(r'^Settings$')).first.click(); await pg.wait_for_timeout(700)
            card = pg.locator('[data-testid=payments-card]'); assert await card.count(), 'payments card should be in store settings'
            assert 'Not connected' in await card.inner_text()
            await card.locator('input').nth(0).fill('abc'); await card.locator('input').nth(1).fill('46f0cd694581a'); await card.locator('button[type=submit]').click(); await pg.wait_for_timeout(600)
            assert 'Not connected' in await card.inner_text(), 'invalid merchant id must be rejected'
            await card.locator('input').nth(0).fill('10000100'); await card.locator('button[type=submit]').click(); await pg.wait_for_timeout(800)
            t = await card.inner_text(); assert 'Connected' in t and '10000100' in t and '46f0cd694581a' not in t, t
        await step('store settings: connect own PayFast (validation, masked key)', payments_card(), pg)

        async def sample_warning():
            await go('new-meridian', 1500); await pg.fill('#tpl-name','Acme Advisory'); await pg.click('[data-testid=use-template]'); await pg.wait_for_timeout(2500)
            await pg.get_by_role('button', name='Publish', exact=True).first.click(); await pg.wait_for_timeout(1200)
            note = pg.locator('[data-testid=sample-note]')
            assert await note.count(), 'publish dialog should warn about sample reviews/figures/logos'
            print('   ', (await note.inner_text())[:160])
            await pg.keyboard.press('Escape')
        await step('publish dialog warns about untouched sample content', sample_warning(), pg)

        async def booking():
            d = await db()
            site = next((s for s in d['sites'] if s['status']=='published' and any(b['type']=='booking' for p in s['pages'] for b in p['blocks'])), None)
            assert site, ('a demo site with bookings', [(s['slug'], s['status']) for s in d['sites']])
            path = next(p['path'] for p in site['pages'] if any(b['type']=='booking' for b in p['blocks']))
            await go(f"s-{site['slug']}" + ('' if path=='/' else '--' + path.strip('/').replace('/','--')), 1500)
            bk = pg.locator('.ewd-book').first
            svcs = bk.locator('.ewd-svc')
            for i in range(await svcs.count()):
                if '/ night' not in await svcs.nth(i).inner_text(): await svcs.nth(i).click(); break
            await pg.wait_for_timeout(500)
            days = bk.locator('.ewd-days button')
            for i in range(await days.count()):
                await days.nth(i).click(); await pg.wait_for_timeout(450)
                if await bk.locator('.ewd-slots button').count(): break
            await bk.locator('.ewd-slots button').first.click(); await pg.wait_for_timeout(300)
            await pg.screenshot(path='/home/claude/shots/j-booking.png')
            for inp in await bk.locator('.ewd-form input:visible').all():
                t = await inp.get_attribute('type')
                await inp.fill('book@example.com' if t=='email' else '0821234567' if t=='tel' else 'Booker Person')
            await bk.locator('button.ewd-btn-primary').click(); await pg.wait_for_timeout(1200)
            if await pg.locator('text=Simulate').count(): await pg.locator('text=Simulate').first.click(); await pg.wait_for_timeout(1000)
            assert await pg.locator("text=You’re booked!").count() or await pg.locator('text=Request received').count(), 'visitor should see a booking confirmation'
            d = await db(); assert any(r['kind']=='booking' and r['data'].get('email')=='book@example.com' for r in d['records']), 'booking should be stored'
            await go(f"dashboard-sites-{site['id']}-bookings", 1200)
            assert 'Booker Person' in await pg.inner_text('main')
        await step('visitor books an appointment → appears in Bookings', booking(), pg)

        async def team_invite():
            await go('dashboard-team', 1000)
            await pg.locator('main input[type=email]').first.fill('staff@example.com')
            await pg.locator('main button:has-text("Invite")').first.click(); await pg.wait_for_timeout(900)
            assert 'staff@example.com' in await pg.inner_text('main')
        await step('team: invite a member', team_invite(), pg)

        await b.close()
    print('console errors:', len(errs)); [print('  ', e) for e in errs[:8]]
    print('FAILED:', fails or 'none')
asyncio.run(main())
