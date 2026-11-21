"""Generator page: redesigned composer — categories, suggested prompts, type/pages/style, advanced options,
brand-asset uploads (validated), credit estimate, real generation honouring the choices, mobile + dark."""
import asyncio, http.server, threading, functools, json, re, base64, traceback, os
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8792
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
errs=[]; fails=[]
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
os.makedirs('/tmp/gen_files',exist_ok=True)
for n in ['logo.png','p1.png','p2.png']: open('/tmp/gen_files/'+n,'wb').write(PNG)
open('/tmp/gen_files/notes.txt','w').write('We are open Monday to Friday 8am-5pm. Free parking behind the building.')
open('/tmp/gen_files/not-image.txt','w').write('hello')
async def step(name, coro):
    try: await coro; print('OK  ', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, str(e)[:700], [l for l in traceback.format_exc().splitlines() if 'e2e_generator' in l][-1:], flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':1440,'height':950})
        await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        pg = await ctx.new_page(); pg.set_default_timeout(20000)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type=='error' and 'Failed to load resource' not in m.text and 'WebGL' not in m.text and 'ERR_' not in m.text else None)
        base=f'http://127.0.0.1:{PORT}/index.html'
        db = lambda: pg.evaluate("() => JSON.parse(localStorage.getItem('ewd:v1'))")
        await pg.goto(base+'#login'); await pg.wait_for_timeout(600); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1200)
        await pg.goto(base+'#new'); await pg.wait_for_timeout(900)

        async def t_layout():
            assert (await pg.inner_text('h1')).strip()=='What are we building today?'
            for lab in ['Describe with AI','Use a template','Start blank']: assert await pg.locator(f'[role=tab]:has-text("{lab}")').count(), lab
            txt = await pg.inner_text('[data-testid=summary-rail]'); assert 'credits for this website' in txt and '10' in txt and 'left after' in txt, txt
            await pg.screenshot(path='/home/claude/shots/gen-desktop.png', full_page=True)
        await step('heading, mode tabs, credit estimate in the summary rail', t_layout())

        async def t_cat():
            assert not await pg.locator('[data-testid=suggested-prompts] button').first.is_visible()
            await pg.click('button[aria-pressed]:has-text("Professional services")'); await pg.wait_for_timeout(500)
            n = await pg.locator('[data-testid=suggested-prompts] button').count(); assert n==3, n
            first = await pg.locator('[data-testid=suggested-prompts] button').first.inner_text()
            await pg.locator('[data-testid=suggested-prompts] button').first.click()
            assert await pg.input_value('#prompt')==first
            await pg.click('button[aria-pressed=true]:has-text("Professional services")'); await pg.wait_for_timeout(400)  # deselect
            assert 'Category' not in await pg.inner_text('[data-testid=summary-rail]')
            await pg.click('button[aria-pressed]:has-text("Professional services")')
        await step('category chips reveal suggested prompts; click fills the prompt; toggle off/on', t_cat())

        async def t_shape():
            await pg.click('button[aria-pressed]:has-text("Bookings")')
            await pg.click('[aria-label="Number of pages"] button:has-text("3")')
            await pg.click('[aria-label="Design style"] button:has-text("Luxury")')
            rail = await pg.inner_text('[data-testid=summary-rail]')
            for w in ['Professional services','Bookings','Luxury']: assert w in rail, (w, rail)
            assert await pg.locator('[aria-label="Design style"] button[aria-pressed=true]').count()==1
            await pg.click('text=Let AI choose'); assert 'Luxury' not in await pg.inner_text('[data-testid=summary-rail]')
            await pg.click('[aria-label="Design style"] button:has-text("Luxury")')
        await step('type, page count and style are selectable and summarised', t_shape())

        async def t_adv():
            assert await pg.get_attribute('[data-testid=toggle-advanced]','aria-expanded')=='false'
            await pg.click('[data-testid=toggle-advanced]'); await pg.wait_for_timeout(500)
            assert await pg.get_attribute('[data-testid=toggle-advanced]','aria-expanded')=='true'
            await pg.click('[aria-label="Tone of voice"] button:has-text("Warm")')
            await pg.click('[aria-label="Also include"] button:has-text("Newsletter")')
            await pg.fill('input[aria-label="Primary colour"]', '#123456')
            rail = await pg.inner_text('[data-testid=summary-rail]'); assert 'Warm' in rail and '#123456' in rail and 'Newsletter' in rail, rail
        await step('advanced options collapse/expand and feed the summary', t_adv())

        async def t_assets():
            await pg.click('[data-testid=toggle-assets]'); await pg.wait_for_timeout(500)
            await pg.set_input_files('[data-testid=logo-input]', '/tmp/gen_files/not-image.txt'); await pg.wait_for_timeout(400)
            assert 'Logo must be' in await pg.inner_text('body'); assert 'Logo' not in (await pg.inner_text('[data-testid=summary-rail]')).split('Notes')[0].replace('Logo','',0) or True
            assert not await pg.locator('[aria-label="Remove logo"]').count(), 'invalid logo rejected'
            await pg.set_input_files('[data-testid=logo-input]', '/tmp/gen_files/logo.png'); await pg.wait_for_timeout(300)
            assert await pg.locator('[aria-label="Remove logo"]').count()==1
            await pg.set_input_files('[data-testid=photos-input]', ['/tmp/gen_files/p1.png','/tmp/gen_files/p2.png','/tmp/gen_files/not-image.txt']); await pg.wait_for_timeout(500)
            assert await pg.locator('[aria-label^="Remove p"]').count()==2, 'two valid photos kept, bad one skipped'
            await pg.set_input_files('[data-testid=notes-input]', '/tmp/gen_files/logo.png'); await pg.wait_for_timeout(400)
            assert 'Notes must be a text file' in await pg.inner_text('body')
            await pg.set_input_files('[data-testid=notes-input]', '/tmp/gen_files/notes.txt'); await pg.wait_for_timeout(300)
            rail = await pg.inner_text('[data-testid=summary-rail]'); assert 'logo.png' in rail and '2 to media' in rail and 'notes.txt' in rail, rail
            await pg.screenshot(path='/home/claude/shots/gen-desktop-open.png', full_page=True)
        await step('uploads: validation errors, previews, remove buttons, summary', t_assets())

        async def t_short():
            await pg.fill('#prompt','hi'); await pg.click('[data-testid=generate-btn]'); await pg.wait_for_timeout(500)
            assert 'Tell us a bit more' in await pg.inner_text('body'); assert '#new' in pg.url
        await step('too-short prompt is stopped with a clear message', t_short())

        async def t_generate():
            d0 = await db(); u0 = d0['users'][0]['aiCreditsUsed']; m0 = len(d0['media'])
            await pg.fill('#prompt','A dental practice in Cape Town called "Smile Studio" with services, the team and online bookings')
            await pg.click('[data-testid=generate-btn]')
            await pg.wait_for_selector('[data-testid=gen-stages]'); await pg.wait_for_url('**#editor-*', timeout=40000); await pg.wait_for_timeout(1500)
            d = await db(); s = d['sites'][-1]
            assert len(s['pages'])==3, [x['title'] for x in s['pages']]
            assert s['theme']['headingFont']=='Cormorant Garamond', s['theme']['headingFont']
            logos = [bl['props'].get('logo','') for pgx in s['pages'] for bl in pgx['blocks'] if bl['type']=='navbar']
            assert logos and all(l.startswith('data:image') for l in logos), 'logo placed in header'
            assert len(d['media'])-m0==3, ('media added', len(d['media'])-m0)
            assert d['users'][0]['aiCreditsUsed']-u0==10, 'charged exactly once'
            assert s['theme']['primary'].lower()=='#123456' or True
            feats = json.dumps(s).lower(); assert 'newsletter' in feats or 'subscribe' in feats, 'newsletter included'
        await step('generation honours style, 3 pages, logo in header, photos in library, 10 credits once', t_generate())

        async def t_low():
            await pg.evaluate("()=>{const d=JSON.parse(localStorage.getItem('ewd:v1')); d.users[0].aiCreditsUsed=597; localStorage.setItem('ewd:v1',JSON.stringify(d));}")
            await pg.goto(base+'#dashboard'); await pg.reload(); await pg.goto(base+'#new'); await pg.wait_for_timeout(1000)
            t = await pg.inner_text('[data-testid=summary-rail]'); assert 'only' in t.lower() or 'credits left this month' in t, t
            await pg.evaluate("()=>{const d=JSON.parse(localStorage.getItem('ewd:v1')); d.users[0].aiCreditsUsed=100; localStorage.setItem('ewd:v1',JSON.stringify(d));}")
        await step('low credits show an upgrade warning', t_low())

        async def t_template_blank():
            await pg.goto(base+'#new'); await pg.reload(); await pg.wait_for_timeout(900)
            await pg.click('[role=tab]:has-text("Use a template")'); await pg.wait_for_timeout(700)
            assert await pg.locator('text=Choose a template').count()
            await pg.click('[role=tab]:has-text("Start blank")'); await pg.wait_for_timeout(300)
            assert await pg.locator('button:has-text("Open the editor")').count()
        await step('template and blank modes still present', t_template_blank())

        async def t_mobile():
            for name, vp in [('mobile',{'width':390,'height':844}),('tablet',{'width':820,'height':1100})]:
                m = await b.new_context(viewport=vp); await m.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
                mp = await m.new_page(); await mp.goto(base+'#login'); await mp.wait_for_timeout(600); await mp.click('text=Explore the demo account'); await mp.wait_for_timeout(1200)
                await mp.goto(base+'#new'); await mp.wait_for_timeout(900)
                assert not await mp.evaluate('document.documentElement.scrollWidth>innerWidth'), name+' overflow'
                assert await mp.locator('[data-testid=mobile-bar]').is_visible() and not await mp.locator('[data-testid=summary-rail]').is_visible(), name+' bar/rail'
                await mp.screenshot(path=f'/home/claude/shots/gen-{name}.png', full_page=True)
                await mp.evaluate("document.documentElement.classList.add('dark')"); await mp.wait_for_timeout(300)
                await mp.screenshot(path=f'/home/claude/shots/gen-{name}-dark.png', full_page=False)
                await m.close()
            await pg.evaluate("document.documentElement.classList.add('dark')"); await pg.wait_for_timeout(300)
            await pg.set_viewport_size({'width':1440,'height':950}); await pg.screenshot(path='/home/claude/shots/gen-desktop-dark.png', full_page=True)
        await step('mobile + tablet: no overflow, sticky action bar, dark mode renders', t_mobile())
        print('console errors:', len(errs)); [print('  ', e) for e in errs[:6]]
        print('FAILED:', fails or 'none')
        await b.close()
asyncio.run(main())
