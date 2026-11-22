"""Home page on the real Next.js production server (hydration path). Run against `next start` with NEXT_PUBLIC_DEMO_MODE=1 on :3123."""
import asyncio, re, os, traceback
from playwright.async_api import async_playwright
BASE=os.environ.get('BASE','http://localhost:3123')
fails=[]; errs=[]
async def step(name, coro):
    try: await coro; print('OK  ', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, str(e)[:300], flush=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for tag,w,h in [('desktop',1440,900),('mobile',390,844)]:
            ctx=await b.new_context(viewport={'width':w,'height':h}); await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com|images\.unsplash'),lambda r:r.abort())
            pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.on('console',lambda m: errs.append(m.text[:200]) if m.type=='error' and 'Failed to load resource' not in m.text else None)
            async def built():
                await pg.goto(BASE+'/'); await pg.wait_for_timeout(2500)
                r=await pg.evaluate("[document.querySelectorAll('#rail .card').length, document.querySelectorAll('#plans .plan').length, document.querySelectorAll('#stats .dg').length, document.querySelectorAll('#stats .lr svg').length, document.querySelectorAll('#stmt .wd').length>5]")
                assert r==[6,4,7,8,True], r
                for sl in ['laptop','design','devices']:
                    await pg.evaluate(f"document.querySelector('[data-slot={sl}]').scrollIntoView({{behavior:'instant',block:'center'}})"); await pg.wait_for_timeout(900)
                    n=await pg.evaluate(f"document.querySelectorAll('[data-slot={sl}] *').length"); assert n>10, (sl,n)
                assert await pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
            await step(f'{tag}: page script runs after hydration (templates, pricing, stats, laurels, coded showcases)', built())
            async def nav():
                await pg.goto(BASE+'/'); await pg.wait_for_timeout(1500)
                await pg.fill('#prompt','A plumber in Pretoria'); await pg.click('#buildBtn'); await pg.wait_for_timeout(1500)
                assert await pg.evaluate('location.pathname')=='/new'
                await pg.go_back(); await pg.wait_for_timeout(2000)
                assert await pg.evaluate("document.querySelectorAll('#rail .card').length")==6, 'not rebuilt after back'
                assert await pg.evaluate("document.querySelectorAll('[data-slot=laptop] *').length")>10
            await step(f'{tag}: Build hands off to /new; Back rebuilds the page', nav())
            async def theme():
                d=await pg.evaluate("document.documentElement.classList.contains('dark')")
                await pg.evaluate('scrollTo(0,0)'); await pg.click('#theme'); await pg.wait_for_timeout(300)
                assert await pg.evaluate("document.documentElement.classList.contains('dark')")!=d
                await pg.click('#theme')
            await step(f'{tag}: theme toggle', theme())
            if tag=='mobile':
                async def menu():
                    await pg.evaluate('scrollTo(0,0)'); await pg.click('#menuBtn'); await pg.wait_for_timeout(400)
                    await pg.click('#mmenu a[href="#templates"]'); await pg.wait_for_timeout(3500)
                    t=await pg.evaluate("document.querySelector('#templates').getBoundingClientRect().top"); assert -5<t<120, t
                await step('mobile: menu anchor', menu())
            await ctx.close()
        await b.close()
    print('ERRORS', errs[:5]); print('FAILS', fails)
    if fails or errs: raise SystemExit(1)
asyncio.run(main())
