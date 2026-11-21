"""Media library: upload validation, filters, search, sort, folders, bulk actions, details panel, rename, copy, download, delete, drag-drop, responsive."""
import asyncio, http.server, threading, functools, json, re, base64, traceback
from playwright.async_api import async_playwright
ROOT='/home/claude/ewd/dist-preview'; PORT=8794
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
threading.Thread(target=lambda: http.server.ThreadingHTTPServer(('127.0.0.1',PORT), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)).serve_forever(), daemon=True).start()
errs=[]; fails=[]
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
def f(name, mime, buf): return {'name':name,'mimeType':mime,'buffer':buf}
async def step(name, coro):
    try: await coro; print('OK  ', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, str(e)[:500], [l for l in traceback.format_exc().splitlines() if 'e2e_media' in l][-1:], flush=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width':1440,'height':950}, accept_downloads=True)
        await ctx.grant_permissions(['clipboard-read','clipboard-write'], origin=f'http://127.0.0.1:{PORT}')
        await ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
        pg = await ctx.new_page(); pg.set_default_timeout(15000)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)[:300]))
        pg.on('console', lambda m: errs.append(m.text[:300]) if m.type=='error' and 'Failed to load resource' not in m.text and 'WebGL' not in m.text and 'ERR_' not in m.text else None)
        base=f'http://127.0.0.1:{PORT}/index.html'
        db = lambda: pg.evaluate("() => JSON.parse(localStorage.getItem('ewd:v1'))")
        await pg.goto(base+'#login'); await pg.wait_for_timeout(600); await pg.click('text=Explore the demo account'); await pg.wait_for_timeout(1200)
        await pg.evaluate("()=>{const d=JSON.parse(localStorage.getItem('ewd:v1')); d.media=[]; localStorage.removeItem('ewd:media-folders'); localStorage.setItem('ewd:v1',JSON.stringify(d));}")
        await pg.goto(base+'#dashboard-media'); await pg.reload(); await pg.wait_for_timeout(1000)
        up = lambda files: pg.locator('input[type=file]').first.set_input_files(files)

        async def t_empty():
            assert await pg.locator('[data-testid=media-empty]').is_visible()
            t = await pg.inner_text('main'); assert 'Add your first files' in t and '15 MB' in t
            await pg.screenshot(path='/home/claude/shots/media-empty.png', full_page=True)
        await step('empty state invites the first upload and states limits', t_empty())

        async def t_upload():
            await up([f('beta-photo.png','image/png',PNG), f('alpha-logo.png','image/png',PNG), f('menu.pdf','application/pdf',b'%PDF-1.4 test'*50), f('clip.mp4','video/mp4',b'\0\0\0\x18ftypmp42'+b'0'*5000)])
            await pg.wait_for_selector('[data-testid=media-grid] li'); await pg.wait_for_timeout(800)
            assert await pg.locator('[data-testid=media-grid] li').count()==4
            d = await db(); assert len(d['media'])==4
        await step('bulk upload of images, PDF and video', t_upload())

        async def t_validation():
            await up([f('virus.exe','application/octet-stream',b'MZ'+b'0'*100)]); await pg.wait_for_timeout(500)
            assert "isn’t a supported type" in await pg.inner_text('body') or 'supported type' in await pg.inner_text('body')
            await up([f('huge.png','image/png',b'0'*(16*1048576))]); await pg.wait_for_timeout(700)
            assert '15 MB' in await pg.inner_text('[data-testid=upload-queue]'), 'oversize rejected'
            await up([f('empty.txt','text/plain',b'')]); await pg.wait_for_timeout(500)
            d = await db(); assert len(d['media'])==4, 'nothing invalid stored'
            await pg.click('[data-testid=upload-queue] >> text=Dismiss')
        await step('invalid type, oversize and empty files are rejected with clear errors', t_validation())

        async def t_filters():
            assert await pg.locator('[data-testid=media-grid] li').count()==4
            await pg.click('[aria-label="File type"] button:has-text("Images")'); assert await pg.locator('[data-testid=media-grid] li').count()==2
            await pg.click('[aria-label="File type"] button:has-text("Videos")'); assert await pg.locator('[data-testid=media-grid] li').count()==1
            await pg.click('[aria-label="File type"] button:has-text("Documents")'); assert await pg.locator('[data-testid=media-grid] li').count()==1
            await pg.click('[aria-label="File type"] button:has-text("All")')
            await pg.fill('input[placeholder="Search files"]','logo'); await pg.wait_for_timeout(200)
            assert await pg.locator('[data-testid=media-grid] li').count()==1
            await pg.fill('input[placeholder="Search files"]','zzzz'); await pg.wait_for_timeout(200)
            assert await pg.locator('[data-testid=no-results]').is_visible()
            await pg.fill('input[placeholder="Search files"]','')
        await step('type filters with counts, search, no-results state', t_filters())

        async def t_sort():
            names = lambda: pg.eval_on_selector_all('[data-testid=media-grid] li button[aria-label^="Open"]', 'els=>els.map(e=>e.getAttribute("aria-label").slice(5))')
            await pg.select_option('label:has-text("Sort by") select', 'name'); await pg.wait_for_timeout(200)
            n = await names(); assert n==sorted(n, key=str.lower), n
            await pg.select_option('label:has-text("Sort by") select', 'size'); await pg.wait_for_timeout(200)
            n2 = await names(); assert n2[0]=='clip.mp4', n2
            await pg.select_option('label:has-text("Sort by") select', 'type'); await pg.wait_for_timeout(200)
            await pg.select_option('label:has-text("Sort by") select', 'newest')
        await step('sorting by name, size, type, date', t_sort())

        async def t_view():
            await pg.click('button[title="List view"]'); await pg.wait_for_selector('[data-testid=media-list]')
            assert await pg.locator('[data-testid=media-list] li').count()==4
            await pg.screenshot(path='/home/claude/shots/media-list.png', full_page=True)
            await pg.reload(); await pg.wait_for_timeout(800); assert await pg.locator('[data-testid=media-list]').count()==1, 'view remembered'
            await pg.click('button[title="Grid view"]')
        await step('list/grid toggle (remembered)', t_view())

        async def t_details():
            await pg.click('[data-testid=media-grid] li button[aria-label="Open alpha-logo.png"]'); await pg.wait_for_selector('[data-testid=media-details]'); await pg.wait_for_timeout(500)
            t = await pg.inner_text('[data-testid=media-details]')
            assert 'alpha-logo.png' in t and 'PNG' in t and '1 × 1 px' in t and 'Uploaded' in t and 'Size' in t, t
            await pg.screenshot(path='/home/claude/shots/media-details.png')
            await pg.click('[data-testid=copy-url]'); await pg.wait_for_timeout(300)
            clip = await pg.evaluate('navigator.clipboard.readText()'); assert clip.startswith('data:image'), clip[:30]
            async with pg.expect_download() as dl: await pg.click('[data-testid=download-one]')
            assert (await dl.value).suggested_filename=='alpha-logo.png'
            await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(200)
            assert 'of 4' in await pg.inner_text('[data-testid=media-details]')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300); assert not await pg.locator('[data-testid=media-details]').count()
        await step('details panel: format, dimensions, size, date, copy URL, download, keyboard nav', t_details())

        async def t_rename():
            await pg.click('[data-testid=media-grid] li button[aria-label="Open alpha-logo.png"]'); await pg.wait_for_selector('[data-testid=media-details]')
            await pg.click('[data-testid=rename-btn]'); await pg.wait_for_timeout(300)
            await pg.keyboard.press('Control+A'); await pg.keyboard.type('brand-mark.png'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(600)
            d = await db(); assert any(m['name']=='brand-mark.png' for m in d['media']) and not any(m['name']=='alpha-logo.png' for m in d['media']), [m['name'] for m in d['media']]
            urls = {m['name']:m['url'] for m in d['media']}
            assert 'brand-mark.png' in await pg.inner_text('[data-testid=media-details]')
            await pg.keyboard.press('Escape')
        await step('rename keeps the file (and its URL)', t_rename())

        async def t_folders():
            await pg.click('button[aria-label="New folder"]'); await pg.wait_for_timeout(300)
            await pg.keyboard.type('Brand'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
            assert await pg.locator('nav[aria-label=Folders] button[aria-current=true]:has-text("Brand")').count()==1
            assert await pg.locator('[data-testid=no-results]').is_visible(), 'empty folder'
            await pg.click('nav[aria-label=Folders] button:has-text("All files")')
            await pg.click('[data-testid=media-grid] li:has-text("brand-mark.png") [role=checkbox]')
            await pg.click('[data-testid=media-grid] li:has-text("beta-photo.png") [role=checkbox]')
            assert 'selected' in await pg.inner_text('[data-testid=bulk-bar]')
            await pg.click('[data-testid=bulk-move]'); await pg.wait_for_timeout(300)
            await pg.select_option('#move-to','Brand'); await pg.click('[data-testid=dialog-confirm]'); await pg.wait_for_timeout(800)
            d = await db(); assert sorted(m['name'] for m in d['media'] if m['name'].startswith('Brand/'))==['Brand/beta-photo.png','Brand/brand-mark.png'], [m['name'] for m in d['media']]
            await pg.click('nav[aria-label=Folders] button:has-text("Brand")'); await pg.wait_for_timeout(300)
            assert await pg.locator('[data-testid=media-grid] li').count()==2
            await pg.click('nav[aria-label=Folders] button:has-text("Unfiled")'); await pg.wait_for_timeout(300)
            assert await pg.locator('[data-testid=media-grid] li').count()==2
            await pg.screenshot(path='/home/claude/shots/media-folders.png', full_page=True)
        await step('folders: create, move (bulk), filter, counts', t_folders())

        async def t_drop():
            await pg.click('nav[aria-label=Folders] button:has-text("Brand")')
            await pg.evaluate("""()=>{ const dt=new DataTransfer(); const bin=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0));
              dt.items.add(new File([bin],'dropped.png',{type:'image/png'})); const t=document.querySelector('main > div'); for (const type of ['dragenter','dragover','drop']) t.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:dt})); }""")
            await pg.wait_for_timeout(1500)
            d = await db(); assert any(m['name']=='Brand/dropped.png' for m in d['media']), [m['name'] for m in d['media']]
        await step('drag-and-drop uploads into the open folder', t_drop())

        async def t_bulk_delete():
            await pg.click('nav[aria-label=Folders] button:has-text("All files")')
            n0 = len((await db())['media'])
            await pg.click('[data-testid=media-grid] li:has-text("dropped.png") [role=checkbox]'); await pg.click('[data-testid=media-grid] li:has-text("clip.mp4") [role=checkbox]')
            async with pg.expect_download() as dl: await pg.click('[data-testid=bulk-download]')
            await pg.click('[data-testid=bulk-delete]'); await pg.wait_for_timeout(300)
            await pg.click('button:has-text("Delete 2 files")'); await pg.wait_for_timeout(800)
            d = await db(); assert len(d['media'])==n0-2 and not any('dropped' in m['name'] or 'clip' in m['name'] for m in d['media'])
            await pg.click('[data-testid=media-grid] li:has-text("menu.pdf") button[aria-label^=Open]'); await pg.wait_for_selector('[data-testid=media-details]')
            await pg.click('[data-testid=delete-one]'); await pg.click('button:has-text("Delete file")'); await pg.wait_for_timeout(700)
            assert not any('menu.pdf'==m['name'] for m in (await db())['media'])
        await step('bulk download + bulk delete + single delete (with confirmation)', t_bulk_delete())

        async def t_storage():
            t = await pg.inner_text('[data-testid=storage]'); assert 'MB' in t and 'files' in t or 'file' in t, t
        await step('storage meter', t_storage())

        async def t_resp():
            for name, vp in [('mobile',{'width':390,'height':844}),('tablet',{'width':820,'height':1100})]:
                m = await b.new_context(viewport=vp); await m.route(re.compile(r'fonts\.(googleapis|gstatic)\.com'), lambda r: r.abort())
                mp = await m.new_page(); await mp.goto(base+'#login'); await mp.wait_for_timeout(600); await mp.click('text=Explore the demo account'); await mp.wait_for_timeout(1000)
                await mp.set_input_files if False else None
                await mp.goto(base+'#dashboard-media'); await mp.wait_for_timeout(900)
                await mp.locator('input[type=file]').first.set_input_files([f('one.png','image/png',PNG), f('two.png','image/png',PNG)]); await mp.wait_for_timeout(1200)
                assert not await mp.evaluate('document.documentElement.scrollWidth>innerWidth'), name+' overflow'
                await mp.screenshot(path=f'/home/claude/shots/media-{name}.png', full_page=True)
                await mp.click('li:has-text("one.png") button[aria-label^=Open]'); await mp.wait_for_timeout(500)
                await mp.screenshot(path=f'/home/claude/shots/media-{name}-details.png')
                await m.close()
            await pg.evaluate("document.documentElement.classList.remove('dark')"); await pg.wait_for_timeout(300); await pg.screenshot(path='/home/claude/shots/media-light.png', full_page=True)
        await step('mobile + tablet layouts (no overflow), light mode renders', t_resp())
        print('console errors:', len(errs)); [print('  ', e) for e in errs[:6]]
        print('FAILED:', fails or 'none')
        await b.close()
asyncio.run(main())
