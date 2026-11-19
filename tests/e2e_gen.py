"""AI generation engine v2 in demo mode: real stages, creative brief, quality report incl. rendered
responsive check, honesty, variety across prompts, resume after interruption."""
import asyncio, http.server, threading, functools, json, re, traceback
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8783
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
errs=[]; fails=[]
async def step(name, coro):
    try: await coro; print('OK  ', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, str(e).split('\n')[0][:300], [l for l in traceback.format_exc().splitlines() if 'e2e_gen' in l][-1:], flush=True)
PROMPTS = [
  ('A boutique guest house in Stellenbosch called "The Vine House" with a luxury feel and online booking', 'hotel'),
  ('A CrossFit gym in Pretoria called Forge with class bookings and memberships', 'gym'),
  ('An online store called "Wick & Ember" selling handmade soy candles', 'store'),
  ('A church in Bloemfontein called Grace Fellowship with events and sermons', 'church'),
]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':1440,'height':900})
        await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        pg = await ctx.new_page(); pg.set_default_timeout(20000)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type=='error' and 'Failed to load resource' not in m.text and 'WebGL' not in m.text else None)
        base=f'http://127.0.0.1:{PORT}/index.html'
        db = lambda: pg.evaluate("() => JSON.parse(localStorage.getItem('ewd:v1'))")
        await pg.goto(base+'#login'); await pg.wait_for_timeout(600); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1200)
        designs = {}
        async def gen(prompt, industry, shot):
            await pg.goto(base+'#new'); await pg.wait_for_timeout(700)
            await pg.fill('#prompt', prompt)
            await pg.click('button:has-text("Generate website")')
            await pg.wait_for_selector('[data-testid=gen-stages]'); await pg.wait_for_selector('[data-testid=creative-brief] >> text=Creative brief', timeout=8000)
            if shot: await pg.screenshot(path='/home/claude/shots/gen-stages.png')
            await pg.wait_for_url('**#editor-*', timeout=30000); await pg.wait_for_timeout(1500)
            d = await db(); s = d['sites'][-1]
            assert s['templateId'] and len(s['pages']) >= 4, s['name']
            designs[industry] = (s['theme']['headingFont'], s['theme']['primary'], s['pages'][0]['blocks'][1]['props'].get('layout'))
            await pg.wait_for_selector('[data-testid=gen-report-card]')
            return s
        async def g1():
            s = await gen(*PROMPTS[0], True)
            assert s['name'] == 'The Vine House', s['name']
            await pg.click('[data-testid=open-gen-report]'); await pg.wait_for_timeout(400)
            txt = await pg.inner_text('[data-testid=gen-report-checks]')
            assert 'Rendered at phone, tablet & desktop' in txt and 'Colour contrast' in txt and 'No invented reviews' in txt, txt[:400]
            await pg.screenshot(path='/home/claude/shots/gen-report.png')
            await pg.click('button:has-text("Got it")')
            json_s = json.dumps(s)
            assert 'lorem' not in json_s.lower()
            for page in s['pages']:
                for bl in page['blocks']:
                    if bl['type'] == 'testimonials': assert bl['style'].get('hidden'), 'reviews hidden until real'
                    if bl['type'] == 'contact': assert not bl['props'].get('phone') and not bl['props'].get('email')
        await step('generate hotel: stages, creative brief, editor + quality report with rendered check', g1())
        async def g2():
            for prm, ind in PROMPTS[1:]: await gen(prm, ind, False)
            assert len(set(designs.values())) == len(designs), designs
            assert len(set(v[0] for v in designs.values())) >= 3, designs
        await step('different businesses get different designs (fonts, palette, hero)', g2())
        async def live_views():
            d = await db(); s = d['sites'][-1]
            for w, name in [(390, 'm'), (768, 't'), (1440, 'd')]:
                await pg.set_viewport_size({'width': w, 'height': 900})
                await pg.goto(base+f"#editor-{s['id']}"); await pg.wait_for_timeout(1200)
                btn = pg.locator('header button:has-text("Preview")')
                if await btn.count() and await btn.first.is_visible(): await btn.first.click()
                await pg.wait_for_timeout(800)
                await pg.screenshot(path=f'/home/claude/shots/gen-preview-{name}.png')
            await pg.set_viewport_size({'width': 1440, 'height': 900})
        await step('preview screenshots at 3 sizes', live_views())
        async def resume():
            # Simulate an interrupted generation (plan saved, pages not yet assembled) and resume it without new credits.
            await pg.goto(base+'#new'); await pg.wait_for_timeout(600)
            await pg.fill('#prompt', 'A dental practice in Cape Town called Smile Studio'); 
            used0 = (await db())['users'][0]['aiCreditsUsed']
            await pg.evaluate("""() => { const prompt = 'A dental practice in Cape Town called Smile Studio';
              const u = JSON.parse(localStorage.getItem('ewd:v1')).session;
              localStorage.setItem('ewd:genjob:v2', JSON.stringify({ v: 2, id: 'j1', prompt, seed: prompt + ':1', ownerId: u, engine: 'local', charged: true, aiPages: {}, fallbackPages: [], stage: 'pages', status: 'failed', error: 'Network lost', startedAt: new Date().toISOString() })); }""")
            await pg.reload(); await pg.wait_for_timeout(1000)
            await pg.goto(base+'#new'); await pg.wait_for_timeout(800)
            assert await pg.locator('[data-testid=resume-generation]').count(), 'resume banner'
            await pg.click('[data-testid=resume-generation] button:has-text("Resume")')
            await pg.wait_for_url('**#editor-*', timeout=30000); await pg.wait_for_timeout(1200)
            d = await db(); assert d['sites'][-1]['name'] == 'Smile Studio', d['sites'][-1]['name']
            assert d['users'][0]['aiCreditsUsed'] == used0, 'resume must not charge credits again'
            assert await pg.evaluate("() => localStorage.getItem('ewd:genjob:v2')") is None
        await step('resume an interrupted generation without extra credits', resume())
        async def edits():
            d = await db(); s = d['sites'][-1]
            await pg.goto(base+f"#editor-{s['id']}"); await pg.wait_for_timeout(1500)
            await pg.screenshot(path='/home/claude/shots/gen-edit-before.png')
            await pg.click('aside button:text-is("AI")'); await pg.wait_for_timeout(300)
            for ins in ['Replace the hero section with something more impressive', 'Improve the conversion rate of the landing page', 'Completely redesign the homepage']:
                box = pg.locator('aside textarea').first
                await box.fill(ins); await box.press('Enter'); await pg.wait_for_timeout(1500)
            d2 = await db(); s2 = [x for x in d2['sites'] if x['id']==s['id']][0]
            h1 = [bl for bl in s['pages'][0]['blocks'] if bl['type']=='hero'][0]; h2 = [bl for bl in s2['pages'][0]['blocks'] if bl['type']=='hero'][0]
            assert h1['props']['title'] == h2['props']['title'], 'headline preserved'
            assert h1['props'].get('layout') != h2['props'].get('layout') or s['theme']['headingFont'] != s2['theme']['headingFont'], 'design changed'
            types2 = [bl['type'] for bl in s2['pages'][0]['blocks']]
            assert 'faq' in types2
        await step('natural-language edits: hero, conversion, full redesign — content preserved', edits())
        real=[e for e in errs if 'fonts.g' not in e]
        print('console errors:', len(real)); [print('  ', e) for e in real[:8]]
        print('FAILED:', fails if fails else 'none')
        await b.close()
asyncio.run(main())
