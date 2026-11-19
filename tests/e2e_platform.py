"""Phase 1 platform features: apps, modules, SEO + redirects, pop-ups, reviews, modifiers + kitchen,
developer API + webhooks, multilingual, waitlists, analytics export and backups (demo mode)."""
import asyncio, http.server, threading, functools, json, re, traceback
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8781
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
errs=[]; fails=[]
async def step(name, coro):
    try:
        await coro; print('OK  ', name, flush=True)
    except Exception as e:
        fails.append(name); print('FAIL', name, str(e).split('\n')[0][:300], [l for l in traceback.format_exc().splitlines() if 'e2e_platform' in l][-1:], flush=True)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':1440,'height':900}, accept_downloads=True)
        await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com|googletagmanager|wa\.me'), lambda r: r.abort())
        pg = await ctx.new_page(); pg.set_default_timeout(9000)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type=='error' and 'Failed to load resource' not in m.text and 'ERR_' not in m.text else None)
        base=f'http://127.0.0.1:{PORT}/index.html'
        async def go(h, t=900): await pg.goto(base+'#'+h); await pg.wait_for_timeout(t)
        db = lambda: pg.evaluate("() => JSON.parse(localStorage.getItem('ewd:v1'))")
        await go('login'); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1200)
        ids = await pg.evaluate("() => Object.fromEntries(JSON.parse(localStorage.getItem('ewd:v1')).sites.map(s => [s.slug, s.id]))")
        shop = ids['kopje-goods']
        hub = lambda t='': go(f'dashboard-sites-{shop}' + (f'-{t}' if t else ''), 1200)
        async def publish():
            if await pg.locator('button:has-text("Publish changes")').count():
                await pg.click('button:has-text("Publish changes")'); await pg.wait_for_timeout(1500)
            else:
                d = await db(); s = [x for x in d['sites'] if x['id']==shop][0]
                assert s['status']=='published'

        async def modules_and_apps():
            await hub('apps')
            assert await pg.locator('[data-testid=app-grid] [data-app]').count() >= 15
            await pg.click('[data-app=whatsapp]'); await pg.fill('[data-testid=app-field-phone]', '27821234567'); await pg.fill('[data-testid=app-field-message]', 'Hi Kopje!')
            await pg.click('[data-testid=install-app]'); await pg.wait_for_timeout(700)
            await pg.click('[data-app=ga4]'); await pg.fill('[data-testid=app-field-measurementId]', 'bad-id'); await pg.click('[data-testid=install-app]'); await pg.wait_for_timeout(400)
            assert await pg.locator("text=doesn’t look right").count() > 0, 'invalid GA id should be rejected'
            await pg.fill('[data-testid=app-field-measurementId]', 'G-ABC123XYZ'); await pg.click('[data-testid=install-app]'); await pg.wait_for_timeout(700)
            await pg.click('button:has-text("Features & modules")'); await pg.wait_for_timeout(400)
            for m in ['restaurant', 'developers', 'multilingual']:
                await pg.click(f'[data-module={m}] button[role=switch]'); await pg.wait_for_timeout(500)
            d = await db(); bz = [x for x in d['sites'] if x['id']==shop][0]['business']
            assert bz['apps']['whatsapp']['config']['phone']=='27821234567' and bz['apps']['ga4']['enabled'], bz['apps']
            assert bz['modules']['restaurant'] and bz['modules']['developers'] and bz['modules']['multilingual'], bz['modules']
            assert await pg.locator('[role=tab]:has-text("Kitchen")').count() and await pg.locator('[role=tab]:has-text("Languages")').count() and await pg.locator('[role=tab]:has-text("Developers")').count()
        await step('apps marketplace install + validation + modules toggle tabs', modules_and_apps())

        async def seo():
            await hub('seo')
            score = int(await pg.inner_text('[data-testid=seo-score] .t-num'))
            assert 0 <= score <= 100 and await pg.locator('[data-testid=seo-issues] li').count() > 0
            await pg.click('button:has-text("Redirects")')
            await pg.fill('[data-testid=redirect-from]', '/'); await pg.fill('[data-testid=redirect-to]', '/shop'); await pg.click('button[type=submit]:has-text("Add")'); await pg.wait_for_timeout(300)
            assert await pg.locator("text=can’t redirect your home page").count() > 0
            await pg.fill('[data-testid=redirect-from]', '/old-store'); await pg.fill('[data-testid=redirect-to]', '/shop'); await pg.click('button[type=submit]:has-text("Add")')
            await pg.fill('[data-testid=redirect-from]', '/legacy/*'); await pg.fill('[data-testid=redirect-to]', '/'); await pg.click('button[type=submit]:has-text("Add")')
            await pg.click('[data-testid=save-redirects]'); await pg.wait_for_timeout(700)
            await pg.click('button:has-text("Site settings")'); await pg.fill('input[placeholder^="%s"]', '%s · Kopje Goods'); await pg.click('button:has-text("Save settings")'); await pg.wait_for_timeout(700)
            await publish()
            await go('s-kopje-goods--old-store', 1500)
            assert 's-kopje-goods--shop' in pg.url, pg.url
            await go('s-kopje-goods--legacy--anything', 1500)
            assert pg.url.endswith('#s-kopje-goods'), pg.url
            await go('s-kopje-goods--shop', 1200)
            assert '· Kopje Goods' in await pg.title(), await pg.title()
            assert await pg.locator('[data-testid=whatsapp-button]').count() == 1
            assert 'wa.me/27821234567' in await pg.get_attribute('[data-testid=whatsapp-button]', 'href')
            assert await pg.evaluate("() => !!document.getElementById('ewd-app-gtag') && Array.isArray(window.dataLayer)")
        await step('SEO audit, redirects (exact + wildcard), title template, apps live', seo())

        async def popups():
            await hub('marketing'); await pg.click('button:has-text("Pop-ups")')
            await pg.click('[data-testid=new-popup]')
            await pg.fill('[data-testid=popup-heading]', 'Join the Kopje list')
            await pg.select_option('[data-testid=popup-trigger]', 'load')
            await pg.click('.fixed button[role=switch] >> nth=0')
            await pg.click('[data-testid=save-popup]'); await pg.wait_for_timeout(700)
            await publish()
            await pg.evaluate("() => { sessionStorage.clear(); Object.keys(localStorage).filter(k => k.startsWith('ewd:pop:')).forEach(k => localStorage.removeItem(k)); }")
            await go('s-kopje-goods', 2200)
            assert await pg.locator('[data-testid=site-popup]').count() == 1, 'popup should show'
            assert await pg.locator('[data-testid=site-popup] >> text=Join the Kopje list').count()
            await pg.fill('[data-testid=site-popup] input[type=email]', 'popup.fan@example.com'); await pg.click('[data-testid=site-popup] button:has-text("Subscribe")'); await pg.wait_for_timeout(900)
            assert await pg.locator('[data-testid=site-popup] .ewd-success').count()
            await go('s-kopje-goods--shop', 2000)
            assert await pg.locator('[data-testid=site-popup]').count() == 0, 'once per visit'
            d = await db(); c = [r for r in d['records'] if r['kind']=='contact' and r['data']['email']=='popup.fan@example.com']
            assert c and 'popup' in c[0]['data']['tags'] and c[0]['data']['marketingOptIn'], c
        await step('pop-up: trigger, live display, newsletter → CRM, frequency', popups())

        async def modifiers_kitchen():
            # add an add-on group to the first product without variants via the product editor
            await hub('store'); await pg.wait_for_timeout(500)
            d = await db(); prods = [x for x in d['sites'] if x['id']==shop][0]['collections']['products']
            target = [p for p in prods if not p.get('variants') and p.get('type','physical')=='physical'][0]
            await pg.click(f'tr:has-text("{target["name"]}")'); await pg.wait_for_timeout(400)
            ed = pg.locator('[data-testid=modifiers-editor]')
            await ed.locator('button:has-text("Add group")').click()
            await ed.locator('input[aria-label="Option name"] >> nth=0').fill('Gift wrap')
            await ed.locator('input[aria-label^="Extra price"] >> nth=0').fill('25')
            await ed.locator('button:has-text("Add option")').click()
            await ed.locator('input[aria-label="Option name"] >> nth=1').fill('No wrap')
            await pg.click('.fixed button:has-text("Save")'); await pg.wait_for_timeout(800)
            await pg.click('button:has-text("Settings")'); await pg.wait_for_timeout(300)
            st = pg.locator('[data-testid=restaurant-settings]')
            await st.locator('button[role=switch] >> nth=0').click()
            await pg.click('button:has-text("Save store settings")'); await pg.wait_for_timeout(700)
            await publish()
            await go('s-kopje-goods--shop', 1500)
            card = pg.locator(f'.ewd-product:has-text("{target["name"]}")').first
            await card.locator('button.ewd-btn').click(); await pg.wait_for_timeout(300)
            assert await card.locator('[data-testid=modifiers]').count()
            await card.locator('label:has-text("Gift wrap") input').check()
            btn = await card.locator('button.ewd-btn').inner_text()
            assert 'Add ·' in btn, btn
            await card.locator('button.ewd-btn').click(); await pg.wait_for_timeout(400)
            assert await pg.locator('.ewd-drawer >> text=Gift wrap').count()
            await pg.click('.ewd-drawer button:has-text("Checkout")')
            await pg.fill('.ewd-drawer input[autocomplete=name]', 'Kitchen Tester'); await pg.fill('.ewd-drawer input[type=email]', 'kitchen@example.com')
            if await pg.locator('.ewd-drawer input[type=radio]').count():
                await pg.click('.ewd-drawer label:has-text("Collect") input')
            await pg.wait_for_timeout(700)
            await pg.click('.ewd-drawer button:has-text("Pay")'); await pg.wait_for_timeout(900)
            await pg.click('text=Simulate payment'); await pg.wait_for_timeout(1200)
            d = await db(); o = sorted([r for r in d['records'] if r['kind']=='order' and r['data']['email']=='kitchen@example.com'], key=lambda r: r['createdAt'])[-1]
            item = o['data']['items'][0]
            assert item['modifiers'][0]['option']=='Gift wrap' and abs(item['price'] - (target['price']+25)) < 0.01, item
            assert o['data']['kitchen']=='new', o['data'].get('kitchen')
            await hub('kitchen')
            board = pg.locator('[data-testid=kitchen-board]')
            assert await board.locator(f'article:has-text("#{o["data"]["number"]}")').count()
            await board.locator(f'article:has-text("#{o["data"]["number"]}") button:has-text("Start preparing")').click(); await pg.wait_for_timeout(700)
            await board.locator(f'article:has-text("#{o["data"]["number"]}") button:has-text("Mark ready")').click(); await pg.wait_for_timeout(700)
            d = await db(); o2 = [r for r in d['records'] if r['id']==o['id']][0]
            assert o2['data']['kitchen']=='ready'
            assert any(r['kind']=='outbox' and r['data']['to']=='kitchen@example.com' and 'ready' in r['data']['subject'] for r in d['records'])
        await step('menu add-ons priced on server + kitchen board flow + ready notification', modifiers_kitchen())

        async def reviews():
            await go('s-kopje-goods--shop', 1500)
            await pg.click('.ewd-product >> nth=0 >> [data-testid=product-rating]')
            dlg = pg.locator('.ewd-drawer [role=dialog]')
            await dlg.locator('button[aria-label="4 stars"]').click()
            await dlg.locator('label:has-text("Name") input').fill('Thandi M')
            await dlg.locator('input[type=email]').fill('thandi@example.com')
            await dlg.locator('textarea').fill('Lovely quality and quick delivery to Kimberley.')
            await dlg.locator('button:has-text("Submit review")').click(); await pg.wait_for_timeout(900)
            assert await dlg.locator('text=once it’s approved').count()
            await hub('store'); await pg.click('button:has-text("Reviews")'); await pg.wait_for_timeout(500)
            lst = pg.locator('[data-testid=reviews-list]')
            assert await lst.locator('text=Lovely quality').count()
            await lst.locator('button:has-text("Approve")').first.click(); await pg.wait_for_timeout(900)
            await go('s-kopje-goods--shop', 1500)
            txt = await pg.inner_text('.ewd-product >> nth=0 >> [data-testid=product-rating]')
            assert '4.0' in txt and '1 review' in txt, txt
        await step('product review → moderation → live rating (no republish needed)', reviews())

        async def developers():
            await hub('developers'); await pg.wait_for_timeout(600)
            await pg.click('[data-testid=new-api-key]'); await pg.click('[data-testid=create-key]'); await pg.wait_for_timeout(700)
            key = await pg.inner_text('[data-testid=api-key-value]')
            assert re.match(r'^ewd_live_[a-z0-9]{10}_[A-Za-z0-9]{32}$', key), key
            d = await db(); k = [r for r in d['records'] if r['kind']=='apikey'][0]
            assert key not in json.dumps(d) and len(k['data']['hash'])==64, 'only the hash may be stored'
            await pg.click('.fixed button:has-text("Done")')
            await pg.click('button:has-text("API explorer")')
            await pg.fill('[data-testid=explorer-key]', key); await pg.fill('[data-testid=explorer-path]', '/products?limit=2'); await pg.click('[data-testid=explorer-send]'); await pg.wait_for_timeout(700)
            out = await pg.inner_text('[data-testid=explorer-result]')
            assert out.strip().startswith('200') and '"total"' in out and '"limit": 2' in out, out[:200]
            await pg.fill('[data-testid=explorer-path]', '/orders'); await pg.click('[data-testid=explorer-send]'); await pg.wait_for_timeout(600)
            assert (await pg.inner_text('[data-testid=explorer-result]')).strip().startswith('403'), 'scope enforcement'
            await pg.fill('[data-testid=explorer-key]', key[:-1] + ('A' if key[-1] != 'A' else 'B')); await pg.fill('[data-testid=explorer-path]', '/products'); await pg.click('[data-testid=explorer-send]'); await pg.wait_for_timeout(600)
            assert (await pg.inner_text('[data-testid=explorer-result]')).strip().startswith('401'), 'bad key rejected'
            await pg.click('button:has-text("Webhooks")')
            await pg.click('[data-testid=new-webhook]'); await pg.fill('[data-testid=webhook-url]', 'http://localhost:9999/hook'); await pg.click('[data-testid=save-webhook]'); await pg.wait_for_timeout(500)
            assert await pg.locator('text=public https').count(), 'private URL rejected'
            await pg.fill('[data-testid=webhook-url]', 'https://example.com/ewd-hook'); await pg.click('[data-testid=save-webhook]'); await pg.wait_for_timeout(700)
            sec = await pg.inner_text('[data-testid=webhook-secret]'); assert sec.startswith('whsec_') and len(sec) > 30
            await pg.click('.fixed button:has-text("Done")'); await pg.wait_for_timeout(300)
            await pg.click('button:has-text("Test")'); await pg.wait_for_timeout(800)
            await pg.click('button:has-text("Delivery log")'); await pg.wait_for_timeout(500)
            assert await pg.locator('text=Demo — not sent').count() >= 1
        await step('developer platform: hashed API key, explorer, scopes, 401, webhooks + delivery log', developers())

        async def languages():
            await hub('languages'); await pg.wait_for_timeout(500)
            await pg.select_option('[data-testid=add-language]', 'af'); await pg.click('[data-testid=add-language-btn]'); await pg.wait_for_timeout(700)
            d = await db(); s = [x for x in d['sites'] if x['id']==shop][0]
            home = [p for p in s['pages'] if p['path']=='/'][0]
            hero = [bl for bl in home['blocks'] if bl['type']=='hero'][0]
            key = f"b:{hero['id']}:title"
            await pg.fill(f'[data-tkey="{key}"] input, [data-tkey="{key}"] textarea', 'Alledaagse goedere, vandag')
            await pg.click('[data-testid=ai-translate]'); await pg.wait_for_timeout(600)  # demo: honest error, no fake translation
            assert await pg.locator('text=isn’t connected in this demo').count()
            await pg.click('[data-testid=save-translations]'); await pg.wait_for_timeout(700)
            await publish()
            await go('s-kopje-goods--af', 1500)
            h1 = await pg.inner_text('.ewd-site h1')
            assert 'Alledaagse goedere' in h1, h1
            assert await pg.evaluate("() => document.documentElement.lang") == 'af'
            assert await pg.locator('.ewd-lang select').count()
            await pg.screenshot(path='/home/claude/shots/plat-af.png')
            await pg.select_option('.ewd-lang select', 'en'); await pg.wait_for_timeout(900)
            assert pg.url.endswith('#s-kopje-goods'), pg.url
            assert 'Alledaagse' not in await pg.inner_text('.ewd-site h1')
        await step('multilingual: add language, translate, /af URL, switcher, honest AI message', languages())

        async def waitlist_csv_backup():
            # sold-out event with waitlist
            church = ids['the-word-church']
            await pg.goto(f'http://127.0.0.1:{PORT}/__blank__'); await pg.wait_for_timeout(200)  # same origin, app not running
            await pg.evaluate("""(id) => { const db = JSON.parse(localStorage.getItem('ewd:v1'));
              for (const s of [db.sites.find(x => x.id === id), Object.values(db.published).find(x => x.id === id)]) s.business.events.forEach(ev => { ev.waitlist = true; ev.tickets = ev.tickets.map(t => ({ ...t, quantity: 0 })); });
              localStorage.setItem('ewd:v1', JSON.stringify(db)); }""", church)
            await pg.goto(base); await pg.wait_for_timeout(600)
            evs = await pg.evaluate("(id) => JSON.parse(localStorage.getItem('ewd:v1')).sites.find(x => x.id === id).pages.map(p => [p.path, p.blocks.map(b=>b.type)])", church)
            path = next((p for p, bl in evs if 'events' in bl), '/')
            await go('s-the-word-church' + ('' if path == '/' else '--' + path.strip('/').replace('/', '--')), 1500)
            ev = pg.locator('.ewd-event').first
            await ev.locator('button.ewd-btn').click()
            await ev.locator('label:has-text("Name") input').fill('Wait Lister'); await ev.locator('input[type=email]').fill('wait@example.com')
            await ev.locator('button.ewd-btn-primary').click(); await pg.wait_for_timeout(700)
            await pg.screenshot(path='/home/claude/shots/plat-wait.png'); print('   notice:', await ev.locator('.ewd-notice').all_inner_texts())
            await ev.locator('button:has-text("Join the waitlist")').click(); await pg.wait_for_timeout(800)
            assert await ev.locator("text=on the waitlist").count()
            d = await db(); assert any(r['kind']=='waitlist' and r['data']['email']=='wait@example.com' for r in d['records'])
            # analytics export + backup download
            await hub()
            assert await pg.locator('[data-testid=insights] li').count() >= 1
            async with pg.expect_download() as dl: await pg.click('[data-testid=export-report]')
            f = await (await dl.value).path(); csv = open(f, encoding='utf-8-sig').read()
            assert csv.startswith('Date,Page views,Visitors') and csv.count('\n') >= 29, csv[:120]
            async with pg.expect_download() as dl: await pg.click('[data-testid=download-backup]')
            bpath = await (await dl.value).path(); bk = json.load(open(bpath))
            assert bk['format']=='ewd-site-backup' and bk['site']['id']==shop
            n0 = len((await db())['sites'])
            await pg.set_input_files('[data-testid=restore-backup]', bpath); await pg.wait_for_timeout(1500)
            d = await db(); assert len(d['sites']) == n0 + 1 and any(s['name'].endswith('(restored)') and s['status']=='draft' for s in d['sites'])
        await step('event waitlist, analytics CSV export, backup download + restore', waitlist_csv_backup())

        async def isolation():
            # published snapshot must never contain webhook URLs/secrets or API key hashes
            d = await db(); pub = json.dumps(d['published'])
            assert 'whsec_' not in pub and 'example.com/ewd-hook' not in pub and '"hash"' not in pub
        await step('secrets never in the public snapshot', isolation())

        real = [e for e in errs if 'fonts.g' not in e and 'googletagmanager' not in e]
        print('console errors:', len(real)); [print('  ', e) for e in real[:10]]
        print('FAILED:', fails if fails else 'none')
        await b.close()
asyncio.run(main())
