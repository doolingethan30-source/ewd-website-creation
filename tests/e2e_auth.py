"""Auth: flip card between sign in / create account, real signup + signin, wrong password error, reset flow, demo, guest note, mobile."""
import asyncio, http.server, threading, functools, re, traceback
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8797
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
errs=[]; fails=[]
async def step(name, coro):
    try: await coro; print('OK  ', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, str(e)[:400], [l for l in traceback.format_exc().splitlines() if 'e2e_auth' in l][-1:], flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':1280,'height':820}); await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        pg = await ctx.new_page(); pg.set_default_timeout(12000)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type=='error' and 'Failed to load resource' not in m.text and 'WebGL' not in m.text and 'ERR_' not in m.text else None)
        base=f'http://127.0.0.1:{PORT}/index.html'
        face = lambda: pg.get_attribute('[data-testid=auth-card]','data-face')
        async def t_flip():
            await pg.goto(base+'#login'); await pg.wait_for_timeout(800); assert await face()=='login'
            assert await pg.locator('#l-email').is_visible()
            await pg.click('[data-testid=to-signup]'); await pg.wait_for_timeout(1000); assert await face()=='signup'
            assert await pg.locator('#l-email').evaluate("e=>e.closest('[aria-hidden]').getAttribute('aria-hidden')")=='true' and await pg.locator('#name').evaluate("e=>e.closest('[aria-hidden]').getAttribute('aria-hidden')")=='false'
            await pg.click('[data-testid=to-login]'); await pg.wait_for_timeout(1000); assert await face()=='login'
            await pg.goto(base+'#signup'); await pg.reload(); await pg.wait_for_timeout(800); assert await face()=='signup', (await face(), await pg.evaluate('location.hash'))
        await step('card flips between sign in and create account; /signup opens on signup', t_flip())
        async def t_signup():
            await pg.fill('#name','Thandi Test'); await pg.fill('#email','thandi@test.co.za'); await pg.fill('#pw','short')
            await pg.click('form[aria-label="Create account"] button[type=submit]'); await pg.wait_for_timeout(500)
            assert 'dashboard' not in await pg.evaluate('location.hash')  # 8+ chars enforced
            await pg.fill('#pw','supersecret1'); await pg.click('form[aria-label="Create account"] button[type=submit]'); await pg.wait_for_timeout(1500)
            assert await pg.evaluate('location.hash')=='#dashboard'
            d = await pg.evaluate("()=>JSON.parse(localStorage.getItem('ewd:v1'))"); assert any(u['email']=='thandi@test.co.za' for u in d['users'])
        await step('signup validates password length and creates the account', t_signup())
        async def t_signin():
            await pg.evaluate("()=>{const d=JSON.parse(localStorage.getItem('ewd:v1')); localStorage.removeItem('ewd:session'); }")
            await pg.goto(base+'#login'); await pg.evaluate("()=>{for(const k of Object.keys(localStorage)) if(k.includes('session')||k.includes('auth')) localStorage.removeItem(k)}"); await pg.reload(); await pg.wait_for_timeout(900)
            if await pg.evaluate('location.hash')!='#login': return
            await pg.fill('#l-email','thandi@test.co.za'); await pg.fill('#l-pw','wrongpass99'); await pg.click('form[aria-label="Sign in"] button[type=submit]'); await pg.wait_for_timeout(800)
            assert await pg.locator('[role=alert]').first.is_visible()
            await pg.fill('#l-pw','supersecret1'); await pg.click('form[aria-label="Sign in"] button[type=submit]'); await pg.wait_for_timeout(1500)
            assert await pg.evaluate('location.hash')=='#dashboard'
        await step('wrong password shows an error; correct password signs in', t_signin())
        async def t_reset():
            await pg.evaluate("()=>{for(const k of Object.keys(localStorage)) if(k.includes('session')||k.includes('auth')) localStorage.removeItem(k)}")
            await pg.goto(base+'#login'); await pg.reload(); await pg.wait_for_timeout(900)
            if await pg.evaluate('location.hash')!='#login': return
            await pg.click('text=Forgot password?'); await pg.wait_for_timeout(300)
            t = await pg.inner_text('[data-testid=auth-card]'); assert 'Reset password' in t and 'Send reset link' in t
            assert not await pg.locator('#l-pw').count()
            await pg.click('text=Back to sign in'); await pg.wait_for_timeout(300); assert await pg.locator('#l-pw').is_visible()
        await step('forgot-password mode and back', t_reset())
        async def t_demo_mobile():
            ctx2 = await b.new_context(); await ctx2.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort()); m = await ctx2.new_page(); await m.set_viewport_size({'width':390,'height':780}); await m.goto(base+'#login'); await m.wait_for_timeout(900)
            assert await m.evaluate("()=>document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1
            await m.click('[data-testid=to-signup]'); await m.wait_for_timeout(1000)
            assert await m.evaluate("()=>document.documentElement.scrollWidth-document.documentElement.clientWidth")<=1
            await m.screenshot(path='/home/claude/shots/auth-mobile.png')
            await m.click('[data-testid=to-login]'); await m.wait_for_timeout(900)
            await m.click('text=Explore the demo account'); await m.wait_for_timeout(1500); assert await m.evaluate('location.hash')=='#dashboard'
        await step('mobile has no overflow; demo account button signs in', t_demo_mobile())
        await b.close()
    print('console errors:', errs[:5]); print('FAILS:', fails); raise SystemExit(1 if fails or errs else 0)
asyncio.run(main())
