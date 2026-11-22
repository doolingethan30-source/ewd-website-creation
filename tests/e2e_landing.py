"""Home page (minimalist design): nav/CTAs, prompt flow, theme, story, stats, pricing, template modal, anchors, session-aware CTA, mobile, clean unmount."""
import asyncio, http.server, threading, functools, re, traceback
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8801
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
errs=[]; fails=[]
async def step(name, coro):
    try: await coro; print('OK  ', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, str(e)[:400], [l for l in traceback.format_exc().splitlines() if 'e2e_landing' in l][-1:], flush=True)
async def main():
    base=f'http://127.0.0.1:{PORT}/index.html'
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':1360,'height':860}); await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'),lambda r:r.abort())
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        await pg.goto(base); await pg.wait_for_timeout(2500)
        async def render():
            assert await pg.get_attribute('.mn h1','aria-label')=='Describe it. We build it. You own it.'
            assert await pg.locator('.mn canvas').count()==2
            assert await pg.evaluate("document.querySelectorAll('.mn section, .mn header').length")>=8
            assert not await pg.evaluate("[...document.querySelectorAll('.mn img')].some(i=>i.complete&&i.naturalWidth===0)")
        await step('home renders: headline, wave canvases, sections, images', render())
        async def ctas():
            await pg.click('.nav-r a.pill'); await pg.wait_for_timeout(500); assert await pg.evaluate('location.hash')=='#signup'
            await pg.goto(base); await pg.wait_for_timeout(1500)
            await pg.click('.nav-r .signin'); await pg.wait_for_timeout(500); assert await pg.evaluate('location.hash')=='#login'
            await pg.goto(base); await pg.wait_for_timeout(1500)
            await pg.click('#cta1'); await pg.wait_for_timeout(500); assert await pg.evaluate('location.hash')=='#new'
        await step('nav Start free / Sign in and hero CTA route correctly', ctas())
        async def prompt():
            await pg.goto(base); await pg.wait_for_timeout(1500)
            await pg.fill('#prompt','A plumber in Pretoria'); await pg.click('#buildBtn'); await pg.wait_for_timeout(800)
            assert await pg.evaluate('location.hash')=='#new', await pg.evaluate('location.hash')
            await pg.wait_for_timeout(700)
            assert await pg.evaluate("[...document.querySelectorAll('textarea,input')].some(e=>e.value.includes('A plumber in Pretoria'))"), 'prompt not handed to builder'
            assert 'only shows the flow' not in await pg.content()
        await step('Build hands the description straight to the real builder (no fake demo)', prompt())
        async def chips():
            await pg.goto(base); await pg.wait_for_timeout(1500)
            await pg.click('#chips .chip >> nth=1'); assert 'wedding photographer' in await pg.input_value('#prompt')
        await step('example chips fill the field', chips())
        async def theme():
            await pg.goto(base); await pg.wait_for_timeout(1200)
            d0=await pg.evaluate("document.documentElement.classList.contains('dark')"); a=await pg.evaluate("getComputedStyle(document.querySelector('.mn')).backgroundColor")
            await pg.click('#theme'); await pg.wait_for_timeout(500)
            assert await pg.evaluate("document.documentElement.classList.contains('dark')")!=d0
            c=await pg.evaluate("getComputedStyle(document.querySelector('.mn')).backgroundColor"); assert a!=c,(a,c)
            await pg.click('#theme'); await pg.wait_for_timeout(300); assert await pg.evaluate("document.documentElement.classList.contains('dark')")==d0
            vis=await pg.evaluate("[getComputedStyle(document.querySelector('#theme .sun')).display,getComputedStyle(document.querySelector('#theme .moon')).display]")
            assert ('none' in vis) and vis[0]!=vis[1], vis
        await step('theme toggle switches light/dark', theme())
        async def story():
            await pg.goto(base); await pg.wait_for_timeout(1200)
            await pg.click('#dots button >> nth=2'); await pg.wait_for_timeout(1800)
            assert await pg.get_attribute('#stage','data-step')=='2'
            h=await pg.evaluate("(()=>{const h=document.querySelector('.sh h4').getBoundingClientRect(),p=document.querySelector('.panel').getBoundingClientRect();return h.right<=p.left+1})()")
            assert h, 'heading hidden under editor panel'
            assert 'ewd.app' not in await pg.inner_text('#urlTxt')
            await pg.click('#dots button >> nth=3'); await pg.wait_for_timeout(1800); assert await pg.get_attribute('#stage','data-step')=='3'
        await step('pinned story steps follow the dots', story())
        async def stats():
            await pg.goto(base); await pg.wait_for_timeout(1200)
            assert await pg.evaluate("[...document.querySelectorAll('#stats b')].map(b=>b.getAttribute('aria-label')).join()")=='54,30,18,R0'
            await pg.evaluate("document.querySelector('#stats').scrollIntoView({block:'center',behavior:'instant'})"); await pg.wait_for_timeout(500)
            moving=await pg.evaluate("[...document.querySelectorAll('#stats .col')].some(c=>getComputedStyle(c).transform!=='matrix(1, 0, 0, 1, 0, '+(-c.dataset.to*parseFloat(getComputedStyle(c).fontSize))+')')")
            await pg.wait_for_timeout(3500)
            assert moving
            assert await pg.evaluate("[...document.querySelectorAll('#stats .col')].every(c=>Math.abs(new DOMMatrix(getComputedStyle(c).transform).m42+c.dataset.to*parseFloat(getComputedStyle(c).fontSize))<1)")
        await step('stats roll up then settle on 54 / 30 / 18 / R0', stats())
        async def feats():
            await pg.click('#feats button >> nth=2'); await pg.wait_for_timeout(600); assert 'Sell products' in await pg.inner_text('#featcap')
        await step('feature strip swaps caption', feats())
        async def pricing():
            await pg.evaluate("document.querySelector('#pricing').scrollIntoView({behavior:'instant'})"); await pg.wait_for_timeout(600)
            t=await pg.inner_text('#plans'); assert 'R374' in t and 'R999' in t
            await pg.click('#toggle button[data-i=month]'); await pg.wait_for_timeout(500); t=await pg.inner_text('#plans'); assert 'R449' in t and 'R1 199' in t.replace(' ',' ').replace(',',' ') or 'R1199' in t
            await pg.click('#plans .plan >> nth=2 >> a'); await pg.wait_for_timeout(500); assert await pg.evaluate('location.hash')=='#signup'
        await step('pricing toggle (real rand prices) and plan buttons route', pricing())
        async def modal():
            await pg.goto(base); await pg.wait_for_timeout(1200)
            assert not await pg.evaluate("(()=>{const m=document.querySelector('#modal');return getComputedStyle(m).visibility!=='hidden'})()"), 'closed modal reachable'
            await pg.evaluate("document.querySelector('#templates').scrollIntoView({behavior:'instant'})"); await pg.wait_for_timeout(500)
            assert 'Smoke & Salt' in await pg.inner_text('#rail')
            await pg.click('#rail > * >> nth=0'); await pg.wait_for_timeout(500); assert await pg.is_visible('#modal.open .sheet')
            for _ in range(5): await pg.keyboard.press('Tab')
            assert await pg.evaluate("document.querySelector('#modal').contains(document.activeElement)"), 'focus escaped modal'
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400); assert not await pg.is_visible('#modal.open .sheet')
            await pg.click('#rail > * >> nth=1'); await pg.wait_for_timeout(500); await pg.click('#mUse'); await pg.wait_for_timeout(700)
            assert await pg.evaluate('location.hash')=='#new-grace-city', await pg.evaluate('location.hash')
            assert await pg.evaluate("document.documentElement.style.overflow")==''
        await step('template modal: real templates, focus trapped, Escape, Use opens that template', modal())
        async def anchors():
            await pg.goto(base); await pg.wait_for_timeout(1200)
            await pg.click('.links a[href="#features"]'); await pg.wait_for_timeout(3500)
            assert await pg.evaluate('location.hash')=='' or await pg.evaluate('location.hash')=='#', await pg.evaluate('location.hash')
            top=await pg.evaluate("document.querySelector('#features').getBoundingClientRect().top"); assert -5<top<120,top
        await step('in-page anchors scroll without leaving the home route', anchors())
        async def authed():
            await pg.goto(base+'#login'); await pg.wait_for_timeout(800); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1500)
            await pg.goto(base+'#'); await pg.wait_for_timeout(1800)
            assert 'Dashboard' in await pg.inner_text('.nav-r a.pill')
            assert not await pg.is_visible('.signin')
            assert await pg.is_visible('[data-testid=continue-card]')
            await pg.click('[data-testid=continue-card] a'); await pg.wait_for_timeout(1200); assert (await pg.evaluate('location.hash')).startswith('#editor-')
        await step('signed in: Dashboard CTA, no Sign in link, continue card opens editor', authed())
        async def unmount():
            n0=len(errs)
            for h in ['#templates','#pricing','#','#help','#']: 
                await pg.goto(base+h); await pg.wait_for_timeout(700)
            await pg.evaluate("location.hash='#templates'"); await pg.wait_for_timeout(800)
            assert await pg.locator('.mn').count()==0 and await pg.locator('canvas#wave').count()==0
            assert not await pg.evaluate("[...document.querySelectorAll('style')].some(s=>s.textContent.includes('.mn nav.top'))")
            assert len(errs)==n0, errs[n0:]
        await step('leaving the home page removes it cleanly; other pages unaffected', unmount())
        m=await b.new_context(viewport={'width':390,'height':800}); await m.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'),lambda r:r.abort())
        mp=await m.new_page(); mp.on('pageerror',lambda e:errs.append(str(e)))
        async def mobile():
            await mp.goto(base); await mp.wait_for_timeout(2000)
            assert await mp.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for sel in ['.nav-r a.pill','#theme','#prompt','#buildBtn']: assert await mp.is_visible(sel), sel
            h=await mp.evaluate("document.documentElement.scrollHeight"); assert h>6000
            await mp.evaluate("document.querySelector('#pricing').scrollIntoView({behavior:'instant'})"); await mp.wait_for_timeout(500)
            assert await mp.evaluate('document.documentElement.scrollWidth<=innerWidth')
            await mp.evaluate('scrollTo(0,0)'); await mp.wait_for_timeout(300)
            assert await mp.is_visible('#menuBtn'); await mp.click('#menuBtn'); await mp.wait_for_timeout(400)
            assert await mp.is_visible('#mmenu a[href="#pricing"]')
            await mp.click('#mmenu a[href="#pricing"]'); await mp.wait_for_timeout(3500)
            assert not await mp.is_visible('#mmenu a[href="#pricing"]')
            t=await mp.evaluate("document.querySelector('#pricing').getBoundingClientRect().top"); assert -5<t<120, t
            await mp.click('#menuBtn'); await mp.wait_for_timeout(400); await mp.click('#mmenu >> text=Help'); await mp.wait_for_timeout(800)
            assert await mp.evaluate('location.hash')=='#help'
            sm=await mp.evaluate("(()=>{const r=document.querySelector('#dots button')?.getBoundingClientRect();return r?r.height:99})()"); assert sm>=24, sm
        await step('mobile: no overflow, menu works (anchors + pages), tap targets', mobile())
        await b.close()
    print('PAGE ERRORS:', errs[:5]); print('FAILS:', fails); 
    if fails or errs: raise SystemExit(1)
asyncio.run(main())
