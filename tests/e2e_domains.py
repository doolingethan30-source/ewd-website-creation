import asyncio, re, http.server, threading, functools
from playwright.async_api import async_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8771),functools.partial(Q,directory=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','dist-preview'))); threading.Thread(target=srv.serve_forever,daemon=True).start()
errs=[]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':1280,'height':900})
        await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        pg=await ctx.new_page(); pg.set_default_timeout(9000)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:200]) if m.type=='error' and 'Failed to load resource' not in m.text and 'ERR_' not in m.text else None)
        base='http://127.0.0.1:8771/index.html'
        await pg.goto(base+'#login'); await pg.wait_for_timeout(900); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1200)
        # make sure first site has no domain, and plan allows domains
        await pg.goto(base+'#__blank__'); 
        await pg.evaluate("""()=>{const d=JSON.parse(localStorage.getItem('ewd:v1')); d.sites.forEach(s=>delete s.customDomain); const u=d.users.find(u=>u.id===d.session?.userId)||d.users[0]; d.users.forEach(u=>u.plan='pro'); localStorage.setItem('ewd:v1',JSON.stringify(d));}""")
        await pg.goto(base+'#dashboard-domains'); await pg.wait_for_timeout(1500)
        print('url', pg.url, await pg.locator('h1').first.inner_text())
        card=pg.locator('text=Custom domain').first
        await pg.click('text=Yes, I own a domain >> nth=0'); await pg.wait_for_timeout(300)
        inp=pg.locator('#domain-input')
        for bad,expect in [('info@joes.co.za','email address'),('joesbakery','ending'),('mysite.ewdmarketing.co.za','free EWD')]:
            await inp.fill(bad); await inp.blur(); await pg.wait_for_timeout(150)
            t=await pg.locator('form').first.inner_text(); assert expect in t, (bad,t); 
        await inp.fill('https://WWW.JoesBakery.co.za/contact'); await pg.wait_for_timeout(150)
        t=' '.join((await pg.locator('form').first.inner_text()).split()); assert 'joesbakery.co.za and www.joesbakery.co.za' in t, t
        await pg.screenshot(path='/tmp/dw1.png')
        await pg.click('button:has-text("Continue")'); await pg.wait_for_timeout(2500)
        body=await pg.inner_text('body')
        assert 'Add these 3 records' in body and '76.76.21.21' in body and 'cname.vercel-dns.com' in body and '_ewd-verify' in body, body[:500]
        print('provider line:', [l for l in body.split('\n') if 'managed' in l][:2])
        print('status msg:', [l for l in body.split('\n') if 'record' in l.lower() and ('go' in l or 'DNS' in l)][:3])
        await pg.select_option('select[aria-label="Where your domain is managed"] >> nth=0', 'cloudflare'); await pg.wait_for_timeout(300)
        body=await pg.inner_text('body'); assert 'Cloudflare' in body
        await pg.click('summary:has-text("Tips for") >> nth=0'); await pg.wait_for_timeout(200)
        assert 'grey cloud' in await pg.inner_text('body')
        await pg.screenshot(path='/tmp/dw2.png', full_page=True)
        await pg.click('text=Show as table >> nth=0'); await pg.wait_for_timeout(200); assert await pg.locator('table').count()
        await pg.click('text=Show step by step >> nth=0')
        # stored domain normalised
        dom=await pg.evaluate("()=>JSON.parse(localStorage.getItem('ewd:v1')).sites.map(s=>s.customDomain?.domain).filter(Boolean)"); assert 'joesbakery.co.za' in dom, dom
        await pg.click('button:has-text("Simulate connection") >> nth=0'); await pg.wait_for_timeout(800)
        body=' '.join((await pg.inner_text('body')).split()); assert 'Your website is live at' in body and 'www.joesbakery.co.za are sent here' in body, body[:400]
        await pg.screenshot(path='/tmp/dw3.png')
        # mobile
        await pg.set_viewport_size({'width':390,'height':844}); await pg.wait_for_timeout(300)
        assert not await pg.evaluate('document.documentElement.scrollWidth>innerWidth+1'), 'overflow'
        # disconnect
        await pg.click('button:has-text("Disconnect") >> nth=0'); await pg.wait_for_timeout(300)
        await pg.click('[role=dialog] button:has-text("Disconnect")'); await pg.wait_for_timeout(500)
        assert 'Do you already have a domain' in await pg.inner_text('body')
        # mobile setup screen
        await pg.click('text=Yes, I own a domain >> nth=0'); await pg.fill('#domain-input','shop.joesbakery.co.za'); await pg.click('button:has-text("Continue")'); await pg.wait_for_timeout(2000)
        body=await pg.inner_text('body'); assert 'Add these 2 records' in body
        assert not await pg.evaluate('document.documentElement.scrollWidth>innerWidth+1'), 'overflow mobile setup'
        await pg.screenshot(path='/tmp/dw4.png', full_page=False)
        print('console errors:', errs or 0)
        await b.close()
asyncio.run(main()); srv.shutdown(); print('DOMAIN WIZARD E2E PASSED')
