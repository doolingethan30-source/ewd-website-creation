"""Buy a domain inside EWD (demo mode): search, taken vs available, eligibility, owner form validation, buy, connected, owned list + auto-renew."""
import re, sys
from playwright.sync_api import sync_playwright
B = 'http://localhost:3123'
fails, errs = [], []
def step(name, fn):
    try: fn(); print('PASS', name, flush=True)
    except Exception as e: fails.append(name); print('FAIL', name, str(e)[:300], flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w, h, tag in [(1280, 900, 'desktop'), (390, 844, 'mobile')]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 600, has_touch=w < 600)
        ctx.route(re.compile(r'fonts\.|unsplash|picsum'), lambda r: r.abort())
        pg = ctx.new_page(); pg.set_default_timeout(180000)
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(B + '/login'); pg.wait_for_timeout(3500); pg.click('text=Explore the demo account'); pg.wait_for_url('**/dashboard')
        def setup(plan='pro'):
            pg.evaluate("""(plan)=>{const d=JSON.parse(localStorage.getItem('ewd:v1')); const u=d.users.find(x=>x.id===d.session)||d.users[0];
              const k=d.sites.find(s=>s.ownerId===u.id && !s.customDomain); u.plan=plan; u.premiumSites=[k.id]; d.domainOrders=[]; localStorage.setItem('ewd:v1',JSON.stringify(d)); return k.name}""", plan)
            name = pg.evaluate("JSON.parse(localStorage.getItem('ewd:v1')).sites.find(s=>s.id===(JSON.parse(localStorage.getItem('ewd:v1')).users.find(x=>x.id===JSON.parse(localStorage.getItem('ewd:v1')).session)).premiumSites[0]).name")
            pg.goto(B + '/dashboard/domains'); pg.wait_for_selector('text=No, I need one')
            return pg.locator(f'div.mb-10:has(h3:text-is("{name}"))')
        def t_free():
            card = setup('free')
            card.locator('text=No, I need one').click(); pg.wait_for_selector('[data-testid=domain-shop]')
            assert pg.locator('text=Custom domains are for your premium website').count(), 'eligibility notice'
        if tag == 'desktop': step(f'{tag}: free plan sees why it can\'t buy', t_free)
        def t_search():
            card = setup('pro')
            card.locator('text=No, I need one').click(); pg.wait_for_selector('#domain-search')
            pg.fill('#domain-search', 'google'); pg.click('[data-testid=domain-shop] button[type=submit]')
            pg.wait_for_selector('[aria-label="Search results"]')
            first = pg.locator('[aria-label="Search results"] li').first.inner_text()
            assert 'google.co.za' in first and 'Taken' in first, first
            assert pg.locator('[aria-label="Search results"] li:has-text("Available")').count() >= 1, 'alternatives available'
            pg.fill('#domain-search', "Joe's Bakery"); pg.click('[data-testid=domain-shop] button[type=submit]')
            pg.wait_for_selector('text=joes-bakery.co.za')
            row = pg.locator('[aria-label="Search results"] li').first
            assert 'Available' in row.inner_text() and 'R129' in row.inner_text(), row.inner_text()
            com = pg.locator('[aria-label="Search results"] li:has-text("joes-bakery.com")')
            assert com.count() == 1 and 'R329' in com.inner_text(), 'com offered at R329'
            org = pg.locator('[aria-label="Search results"] li:has-text("joes-bakery.org.za")')
            assert org.count() == 1 and 'R149' in org.inner_text(), 'org.za offered at R149'
            assert pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth") <= 1, 'no sideways scroll'
        step(f'{tag}: search shows taken names, alternatives and R129', t_search)
        def t_buy():
            pg.locator('[aria-label="Search results"] li').first.locator('button:has-text("Buy")').click()
            pg.wait_for_selector('[data-testid=domain-buy-form]')
            pg.fill('[data-testid=domain-buy-form] input[autocomplete=tel]', '123')
            pg.click('text=Pay R129 with PayFast'); pg.wait_for_timeout(300)
            assert pg.locator('text=Enter a South African number').count(), 'phone validated'
            assert pg.locator('text=Postal codes have 4 digits').count(), 'postal validated'
            f = '[data-testid=domain-buy-form] '
            pg.fill(f + 'input[autocomplete=name]', 'Thandi Mokoena'); pg.fill(f + 'input[autocomplete=email]', 'thandi@joes.co.za')
            pg.fill(f + 'input[autocomplete=tel]', '082 123 4567'); pg.fill(f + 'input[autocomplete=address-line1]', '12 Main Road')
            pg.fill(f + 'input[autocomplete=address-level2]', 'Kimberley'); pg.select_option(f + 'select', 'Northern Cape'); pg.fill(f + 'input[autocomplete=postal-code]', '8301')
            pg.screenshot(path=f'/tmp/after/shop-{tag}-form.png', full_page=True)
            pg.click('text=Pay R129 with PayFast')
            pg.wait_for_selector('text=Your website is live at')
            assert pg.locator('a:has-text("joes-bakery.co.za")').count(), 'connected'
        step(f'{tag}: owner form validates, buying connects the domain', t_buy)
        def t_owned():
            pg.reload(); pg.wait_for_selector('[data-testid=owned-domains]')
            sec = pg.locator('[data-testid=owned-domains]').inner_text()
            assert 'joes-bakery.co.za' in sec and 'Renews' in sec, sec
            sw = pg.locator('[data-testid=owned-domains] [role=switch]')
            sw.click(); pg.wait_for_timeout(300)
            assert sw.get_attribute('aria-checked') == 'false' and 'Expires' in pg.locator('[data-testid=owned-domains]').inner_text()
            pg.screenshot(path=f'/tmp/after/shop-{tag}-owned.png')
            d = pg.evaluate("JSON.parse(localStorage.getItem('ewd:v1')).domainOrders[0]")
            assert d['autoRenew'] is False and d['domain'] == 'joes-bakery.co.za'
        step(f'{tag}: owned domains list with auto-renew switch', t_owned)
        ctx.close()
    b.close()
print('errors', errs[:5]); print('FAILS', fails)
print('DOMAIN SHOP OK' if not fails and not errs else 'DOMAIN SHOP FAILED'); sys.exit(1 if fails or errs else 0)
