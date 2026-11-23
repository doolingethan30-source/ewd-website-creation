"""AI chat end to end in demo mode: owner switches it on and publishes, visitor chats on the live site
(welcome tiles, answers, products, booking into Bookings, lead into CRM), owner sees conversations and
teaches an answer, plan gating (Free plan: upgrade card, chat offline)."""
import re, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3123'
W = int(sys.argv[2]) if len(sys.argv) > 2 else 390
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
DB = "JSON.parse(localStorage.getItem('ewd:v1'))"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = b.new_context(viewport={'width': W, 'height': 844}, is_mobile=W < 640, has_touch=W < 640)
    ctx.route(re.compile(r'fonts\.(googleapis|gstatic)\.com|unsplash|pexels'), lambda r: r.abort())
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(f'{BASE}/login'); pg.wait_for_timeout(1200); pg.click('text=Explore the demo account'); pg.wait_for_url('**/dashboard'); pg.wait_for_timeout(1200)
    sid = pg.evaluate(f"(()=>{{const d={DB};const s=d.sites.filter(s=>s.status==='published');return (s.find(x=>(x.business?.bookings?.services||[]).some(v=>v.active&&v.kind!=='room'))||s[0]).id}})()")
    slug = pg.evaluate(f"{DB}.sites.find(s=>s.id==='{sid}').slug")
    has_svc = pg.evaluate(f"({DB}.sites.find(s=>s.id==='{sid}').business?.bookings?.services||[]).some(v=>v.active&&v.kind!=='room')")
    print('site', slug, 'bookable', has_svc)
    # Before switching on: no chat on the live site
    pg.goto(f'{BASE}/s/{slug}'); pg.wait_for_timeout(2500)
    check(pg.locator('[data-testid=chat-launch]').count() == 0, 'no chat on the site before it is switched on')
    pg.goto(f'{BASE}/dashboard/sites/{sid}/aichat'); pg.wait_for_timeout(2000)
    pg.click('[data-testid=chat-enable]'); pg.wait_for_timeout(1200)
    pg.click('button:has-text("Publish changes")'); pg.wait_for_timeout(2500)
    check(pg.locator('text=Conversations · 30 days').count() == 1, 'owner sees the chat manager after switching on')
    # Visitor
    pg.goto(f'{BASE}/s/{slug}'); pg.wait_for_timeout(2500)
    check(pg.locator('[data-testid=chat-launch]').count() == 1, 'chat launcher shows on the live site')
    check(pg.locator('[data-testid=whatsapp-button]').count() == 0, 'separate WhatsApp button is replaced by the chat')
    pg.click('[data-testid=chat-launch]'); pg.wait_for_timeout(800)
    pg.screenshot(path=f'/tmp/chat/live-{W}-1.png')
    check(pg.locator('.ewd-chat-tile').count() >= 2, 'welcome screen shows quick tiles')
    pg.click('.ewd-chat-tile >> nth=0'); pg.wait_for_timeout(1500)
    check(pg.locator('.ewd-chat-msg').count() >= 1, 'assistant answers a tile question')
    conv = pg.evaluate(f"sessionStorage.getItem('ewd:chat:{sid}')")
    check(conv and 'token' in conv, 'conversation started with a token')
    used0 = pg.evaluate(f"{DB}.users.find(u=>u.id==='user_demo').aiCreditsUsed")
    pg.fill('.ewd-chat-in input', 'hello'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1400)
    used1 = pg.evaluate(f"{DB}.users.find(u=>u.id==='user_demo').aiCreditsUsed")
    check(used1 == used0, 'second message in the same chat costs no extra credit')
    if has_svc:
        pg.fill('.ewd-chat-in input', 'Can I book please'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1800)
        check(pg.locator('.ewd-chat-card .ewd-chat-days').count() == 1, 'booking card appears')
        found = False
        for i in range(7):
            pg.click(f'.ewd-chat-days button >> nth={i}'); pg.wait_for_timeout(900)
            if pg.locator('.ewd-chat-times button').count(): found = True; break
        check(found, 'free times load from the booking engine')
        if found:
            pg.click('.ewd-chat-times button >> nth=0'); pg.wait_for_timeout(200)
            pg.fill('input[aria-label="Your name"]', 'Thandi Nkosi'); pg.fill('input[aria-label="Email"]', 'thandi@example.com'); pg.fill('input[aria-label="Phone"]', '0821234567')
            pg.click('.ewd-chat-btn:has-text("Book")'); pg.wait_for_timeout(2000)
            pg.screenshot(path=f'/tmp/chat/live-{W}-2.png')
            check(pg.locator('text=Thandi Nkosi').count() >= 1 and pg.locator('.ewd-chat-ok').count() >= 1, 'booking confirmed in the chat')
            bk = pg.evaluate(f"{DB}.records.filter(r=>r.siteId==='{sid}'&&r.kind==='booking'&&r.data.email==='thandi@example.com').length")
            check(bk == 1, 'booking saved in Bookings')
    pg.fill('.ewd-chat-in input', 'Do you do catering for a wedding?'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1800)
    check(pg.locator('input[aria-label="Phone or email"]').count() == 1, 'lead card appears')
    pg.click('.ewd-chat-btn:has-text("Send to the team")', force=True); pg.wait_for_timeout(300)
    pg.fill('input[aria-label="Phone or email"] >> xpath=preceding-sibling::input[1]', 'Sipho Dlamini')
    pg.fill('input[aria-label="Phone or email"]', '12'); pg.click('.ewd-chat-btn:has-text("Send to the team")'); pg.wait_for_timeout(800)
    check('phone number or email' in pg.inner_text('.ewd-chat'), 'invalid contact is rejected')
    pg.fill('input[aria-label="Phone or email"]', '083 555 1234'); pg.click('.ewd-chat-btn:has-text("Send to the team")'); pg.wait_for_timeout(1500)
    check(pg.locator('text=Thanks, Sipho').count() == 1, 'lead confirmed')
    c = pg.evaluate(f"{DB}.records.filter(r=>r.siteId==='{sid}'&&r.kind==='contact'&&r.data.source==='AI chat').map(r=>r.data)")
    check(len(c) == 1 and 'chat-lead' in c[0]['tags'] and c[0]['phone'], 'lead added to CRM with phone and tag')
    pg.fill('.ewd-chat-in input', 'Do you have wifi for laptops?'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'/tmp/chat/live-{W}-3.png')
    # Reload keeps the conversation
    pg.reload(); pg.wait_for_timeout(2500); pg.click('[data-testid=chat-launch]'); pg.wait_for_timeout(600)
    check(pg.locator('.ewd-chat-me').count() >= 3, 'conversation survives a page reload')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
    check(pg.get_attribute('#ewd-chat', 'data-open') == 'false', 'Escape closes the chat')
    # Owner inbox + teach
    pg.goto(f'{BASE}/dashboard/sites/{sid}/aichat'); pg.wait_for_timeout(2500)
    check(pg.locator('[data-testid=chat-list] li').count() == 1, 'conversation listed for the owner')
    pg.click('[data-testid=chat-list] li button'); pg.wait_for_timeout(600)
    check('wifi' in pg.inner_text('[data-testid=chat-transcript]'), 'transcript shows the messages')
    pg.click('text=Teach an answer >> nth=0'); pg.wait_for_timeout(500)
    check(pg.input_value('#ans-q') != '', 'teach form prefilled with the question')
    pg.fill('#ans-q', 'Do you have wifi?'); pg.fill('#ans-a', 'Yes, free wifi. Ask for the password at the counter.')
    pg.click('button:has-text("Save answer")'); pg.wait_for_timeout(1200)
    pg.screenshot(path=f'/tmp/chat/owner-{W}-teach.png')
    pg.click('button:has-text("Publish changes")'); pg.wait_for_timeout(2500)
    pg.goto(f'{BASE}/s/{slug}'); pg.wait_for_timeout(2500); pg.click('[data-testid=chat-launch]'); pg.wait_for_timeout(500)
    pg.fill('.ewd-chat-in input', 'is there wifi available'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
    check('password at the counter' in pg.inner_text('.ewd-chat'), 'taught answer is used on the live site')
    # Plan gating: Free plan
    pg.evaluate(f"(()=>{{const d={DB};d.users.find(u=>u.id==='user_demo').plan='free';localStorage.setItem('ewd:v1',JSON.stringify(d))}})()")
    pg.reload(); pg.wait_for_timeout(2500); pg.click('[data-testid=chat-launch]'); pg.wait_for_timeout(500)
    pg.click('button[aria-label="Start a new chat"]'); pg.wait_for_timeout(300)
    pg.fill('.ewd-chat-in input', 'hello'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
    check('resting' in pg.inner_text('.ewd-chat'), 'chat goes offline (no AI, no credit) when the plan does not include it')
    pg.goto(f'{BASE}/dashboard/sites/{sid}/aichat'); pg.wait_for_timeout(2500)
    check(pg.locator('text=Available on Pro and Business').count() == 1, 'Free plan sees the upgrade card')
    check(not errs, f'no page errors {errs}')
    b.close()
print('AICHAT', 'OK' if not fails else f'{len(fails)} FAILED')
sys.exit(1 if fails else 0)
