"""New pricing in demo mode: prices per term, 48h welcome offer (claim, first payment only, once), checkout,
premium websites (one at a time, move with domain), publish tier (free version shows the EWD banner),
auto-renew, custom domain only on the premium site, Free plan sees no premium section."""
import re, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3123'
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
DB = "JSON.parse(localStorage.getItem('ewd:v1'))"
norm = lambda s: s.replace('\xa0', ' ')
def setdb(pg, js):
    pg.evaluate(f"(()=>{{const d={DB};{js};localStorage.setItem('ewd:v1',JSON.stringify(d))}})()")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(viewport={'width': 1440, 'height': 950}); errs = []
    pg.route(re.compile(r'fonts\.(googleapis|gstatic)\.com|unsplash|pexels'), lambda r: r.abort())
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(f'{BASE}/login'); pg.wait_for_timeout(1200); pg.click('text=Explore the demo account'); pg.wait_for_url('**/dashboard', timeout=120000); pg.wait_for_timeout(1000)
    # Fresh free account created just now (inside the 48h window)
    setdb(pg, "const u=d.users.find(x=>x.id==='user_demo'); u.plan='free'; u.createdAt=new Date(Date.now()-3600e3).toISOString(); delete u.welcomeClaimedAt; delete u.welcomeUsedAt; delete u.demoSub; u.premiumSites=[]")
    pg.goto(f'{BASE}/dashboard/billing'); pg.wait_for_timeout(2500)
    t = norm(pg.inner_text('main'))
    check(pg.locator('[data-testid=welcome-banner]').count() == 1, 'welcome banner with countdown shows for a new account')
    cd = pg.inner_text('[data-testid=welcome-countdown]')
    check(cd.strip().startswith('46') or cd.strip().startswith('47'), f'countdown starts from account creation ({cd.splitlines()[0]})')
    check('R179' in t and 'R349' in t and 'R749' in t, 'monthly prices R179 / R349 / R749')
    check(pg.locator('[data-testid=premium-sites]').count() == 0, 'Free plan has no premium websites section')
    pg.click('button:has-text("2 years")'); pg.wait_for_timeout(300)
    t = norm(pg.inner_text('[data-testid=plan-cards]'))
    check('R6 701 billed every 2 years' in t, '2 year Pro price is 20% off 24 x R349')
    pg.click('[data-testid=welcome-claim]'); pg.wait_for_timeout(800)
    t = norm(pg.inner_text('[data-testid=plan-cards]'))
    check('R6 526.50 for your first 2 years, then R6 701 every 2 years' in t, 'claimed offer takes half of one month off the first payment')
    pg.click('[data-testid=plan-pro]'); pg.wait_for_selector('[data-testid=review-modal]')
    r = norm(pg.inner_text('[data-testid=review-modal]'))
    check('Welcome offer, 50% off first month' in r and 'R6 526.50' in r and 'R6 701' in r, 'review shows original, discount and total')
    pg.click('[data-testid=review-confirm]'); pg.wait_for_timeout(1500)
    u = pg.evaluate(f"{DB}.users.find(x=>x.id==='user_demo')")
    check(u['plan'] == 'pro' and u.get('welcomeUsedAt'), 'upgrade done and welcome offer marked used')
    check(u['demoSub']['term'] == '2year' and u['demoSub']['renewAmount'] == 6701, 'subscription renews at full 2 year price')
    check(len(u.get('premiumSites', [])) == 1, 'a premium website is set automatically')
    pg.reload(); pg.wait_for_timeout(2000)
    check(pg.locator('[data-testid=welcome-banner]').count() == 0, 'offer gone after it is used')
    o = norm(pg.inner_text('[data-testid=billing-overview]'))
    check('2 years' in o and 'R6 701 / 2 years' in o, 'overview shows term and renewal price')
    pg.click('[data-testid=auto-renew]'); pg.wait_for_timeout(800)
    check(pg.evaluate(f"{DB}.users.find(x=>x.id==='user_demo').demoSub.autoRenew") is False and 'Ends' in pg.inner_text('[data-testid=billing-overview]'), 'auto-renew can be turned off')
    pg.click('[data-testid=auto-renew]'); pg.wait_for_timeout(600)
    # Premium websites
    sec = pg.locator('[data-testid=premium-sites]')
    check(sec.count() == 1 and sec.locator('[data-premium=true]').count() == 1, 'premium section lists one premium website')
    prem = u['premiumSites'][0]
    other = pg.evaluate(f"{DB}.sites.filter(s=>s.ownerId==='user_demo'&&s.status==='published'&&s.id!=='{prem}')[0].id")
    # domain on the premium site, then move premium with the domain
    setdb(pg, f"d.sites.find(s=>s.id==='{prem}').customDomain={{domain:'karoocoffee.co.za',status:'active',verificationToken:'t',sslStatus:'active'}}")
    pg.reload(); pg.wait_for_timeout(2000)
    pg.click(f'[data-testid=make-premium-{other}]'); pg.wait_for_selector('[data-testid=premium-confirm]')
    m = pg.locator('[role=dialog]').last.inner_text()
    check('becomes free' in m.lower() and 'karoocoffee.co.za' in m, 'move dialog explains what changes')
    pg.click('[data-testid=premium-confirm]'); pg.wait_for_timeout(1500)
    d = pg.evaluate(DB)
    me = next(x for x in d['users'] if x['id'] == 'user_demo')
    check(me['premiumSites'] == [other], 'premium moved to the chosen website')
    so = next(s for s in d['sites'] if s['id'] == other); sp = next(s for s in d['sites'] if s['id'] == prem)
    check((so.get('customDomain') or {}).get('domain') == 'karoocoffee.co.za' and not sp.get('customDomain'), 'custom domain moved with premium')
    pub = {s['id']: s for s in d['published'].values()}
    check(pub[prem]['settings'].get('branding') is True and pub[other]['settings'].get('branding') is False, 'free version shows the EWD banner, premium does not')
    # Custom domain blocked on a non-premium site
    # Public pricing page
    pg.goto(f'{BASE}/pricing'); pg.wait_for_timeout(2500)
    t = norm(pg.inner_text('body'))
    check('R349' in t and 'Choose which one goes premium' in t and '3 years' in t, 'public pricing page shows the new plans and terms')
    # Expired offer for an old account
    setdb(pg, "const u=d.users.find(x=>x.id==='user_demo'); u.plan='free'; delete u.demoSub; u.createdAt=new Date(Date.now()-50*3600e3).toISOString(); delete u.welcomeUsedAt; delete u.welcomeClaimedAt")
    pg.goto(f'{BASE}/dashboard/billing'); pg.wait_for_timeout(2500)
    check(pg.locator('[data-testid=welcome-banner]').count() == 0 and 'R179' in norm(pg.inner_text('[data-testid=plan-cards]')), 'after 48 hours: no offer, normal prices')
    check(not errs, f'no page errors {errs}')
    b.close()
print('PRICING', 'OK' if not fails else f'{len(fails)} FAILED')
sys.exit(1 if fails else 0)
