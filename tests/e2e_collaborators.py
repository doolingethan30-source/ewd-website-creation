"""Collaborators by plan in demo mode: Free sees upgrade, Starter can invite 2 then is blocked, Pro shows 5, Business unlimited."""
import re, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3123'
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
DB = "JSON.parse(localStorage.getItem('ewd:v1'))"
def set_plan(pg, plan):
    pg.evaluate(f"(()=>{{const d={DB};d.users.find(u=>u.id==='user_demo').plan='{plan}';d.team=d.team.filter(t=>t.ownerId!=='user_demo');localStorage.setItem('ewd:v1',JSON.stringify(d))}})()")
    pg.goto(f'{BASE}/dashboard/team'); pg.wait_for_timeout(2000)
def invite(pg, email):
    pg.fill('input[type=email]', email); pg.click('button:has-text("Invite")'); pg.wait_for_timeout(800)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(viewport={'width': 1280, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(f'{BASE}/login'); pg.wait_for_timeout(1200); pg.click('text=Explore the demo account'); pg.wait_for_url('**/dashboard', timeout=120000); pg.wait_for_timeout(1000)
    set_plan(pg, 'free')
    check(pg.locator('[data-testid=team-upgrade]').count() == 1 and pg.locator('input[type=email]').count() == 0, 'Free: upgrade card, no invite form')
    set_plan(pg, 'starter')
    check('0 of 2' in pg.inner_text('[data-testid=team-count]'), 'Starter: 0 of 2')
    invite(pg, 'a@example.com'); invite(pg, 'b@example.com')
    check('2 of 2' in pg.inner_text('[data-testid=team-count]'), 'Starter: two invited')
    check(pg.locator('[data-testid=team-full]').count() == 1 and 'Pro includes 5' in pg.inner_text('[data-testid=team-full]'), 'Starter: full, suggests Pro')
    set_plan(pg, 'pro')
    check('0 of 5' in pg.inner_text('[data-testid=team-count]'), 'Pro: 0 of 5')
    set_plan(pg, 'business')
    check('of Unlimited' in pg.inner_text('[data-testid=team-count]'), 'Business: unlimited')
    pg.goto(f'{BASE}/dashboard/billing'); pg.wait_for_timeout(2000)
    body = pg.inner_text('body')
    check('2 collaborators with roles' in body and '5 collaborators with roles' in body, 'billing lists collaborators on Starter and Pro')
    set_plan(pg, 'pro')
    check(not errs, f'no page errors {errs}')
    b.close()
print('COLLABORATORS', 'OK' if not fails else f'{len(fails)} FAILED')
sys.exit(1 if fails else 0)
