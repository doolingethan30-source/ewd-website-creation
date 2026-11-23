"""Pay links end to end in demo mode: connect PayFast (demo record), create a link with the keypad,
share screen (WhatsApp link, QR), customer pays (demo stand-in), owner sees it paid, public page, unknown code."""
import re, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3123'
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com|unsplash|pexels'), lambda r: r.abort())
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(f'{BASE}/login'); pg.wait_for_timeout(1200); pg.click('text=Explore the demo account'); pg.wait_for_url('**/dashboard'); pg.wait_for_timeout(1200)
    sid = pg.evaluate("JSON.parse(localStorage.getItem('ewd:v1')).sites.find(s=>s.status==='published').id")
    pg.goto(f'{BASE}/dashboard/sites/{sid}/paylinks'); pg.wait_for_timeout(2000)
    check(pg.locator('[data-testid=paylinks-connect]').count() == 1, 'asks to connect PayFast first')
    check(pg.locator('[data-testid=paylink-new-mobile]').is_disabled(), 'request button disabled without PayFast')
    pg.evaluate(f"""(()=>{{const db=JSON.parse(localStorage.getItem('ewd:v1'));db.records.push({{id:'pctest',siteId:'{sid}',kind:'paycfg',data:{{merchantId:'10000100',merchantKey:'46f0cd694581a',passphrase:'',sandbox:true}},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}});localStorage.setItem('ewd:v1',JSON.stringify(db))}})()""")
    pg.reload(); pg.wait_for_timeout(2000)
    pg.click('[data-testid=paylink-new-mobile]'); pg.wait_for_timeout(500)
    pg.click('[data-testid=paylink-continue]'); pg.wait_for_timeout(200)
    check('at least R5' in pg.inner_text('body'), 'amount below minimum is rejected')
    for k in '1250': pg.click(f'button[aria-label="{k}"]')
    check(pg.inner_text('[data-testid=paylink-amount]').replace(' ', ' ').replace('\n', '').strip() == 'R1 250', 'keypad builds the amount')
    pg.click('[data-testid=paylink-continue]'); pg.wait_for_timeout(300)
    pg.click('[data-testid=paylink-create]'); pg.wait_for_timeout(200)
    check('short description' in pg.inner_text('body'), 'description is required')
    pg.fill('[data-testid=paylink-description]', 'Wedding coffee bar deposit')
    opt = pg.locator('input[placeholder="Optional"]'); opt.nth(0).fill('Naledi Mokoena'); opt.nth(1).fill('083 214 7781')
    pg.click('[data-testid=paylink-create]'); pg.wait_for_timeout(1200)
    href = pg.get_attribute('[data-testid=paylink-whatsapp]', 'href') or ''
    check(href.startswith('https://wa.me/27832147781?text='), 'WhatsApp link goes to the customer number')
    pg.click('[data-testid=paylink-qr]'); pg.wait_for_timeout(600)
    check(pg.locator('img[alt^="QR code"]').count() == 1, 'QR code renders')
    pg.click('text=Customer view'); pg.wait_for_timeout(1200)
    pg.click('[data-testid=pay-button]'); pg.wait_for_timeout(2000)
    check(pg.locator('[data-testid=pay-done]').count() == 1, 'customer sees payment received (demo)')
    pg.click('text=Back to pay links'); pg.wait_for_timeout(500)
    if pg.locator('text=Ready to send').count(): pg.click('button:has-text("Done")')
    pg.wait_for_timeout(1500)
    check('1 250' in pg.inner_text('[data-testid=paylinks-received]').replace(' ', ' ').replace('\n', ' '), 'owner sees money received this month')
    rec = pg.evaluate("JSON.parse(localStorage.getItem('ewd:v1')).records.filter(r=>r.kind==='paylink').map(r=>r.data)")[0]
    check(rec['status'] == 'paid' and rec['amount'] == 1250 and rec['openedAt'], 'record is paid with opened time')
    slug = pg.evaluate(f"JSON.parse(localStorage.getItem('ewd:v1')).sites.find(s=>s.id==='{sid}').slug")
    pg.goto(f"{BASE}/s/{slug}/pay/{rec['code']}"); pg.wait_for_timeout(2000)
    check(pg.locator('[data-testid=pay-done]').count() == 1, 'public pay page shows paid')
    pg.goto(f"{BASE}/s/{slug}/pay/NOTAREALCODE1"); pg.wait_for_timeout(1500)
    check('Link not found' in pg.inner_text('body'), 'unknown code shows not found')
    check(not errs, f'no page errors {errs}')
    b.close()
print('PAYLINKS', 'OK' if not fails else f'{len(fails)} FAILED')
sys.exit(1 if fails else 0)
