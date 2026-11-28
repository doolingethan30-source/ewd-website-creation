import assert from 'node:assert/strict';
import { resolveItems } from '@/core/biz/pricing';
import { orderingOpen, orderingHoursText } from '@/core/biz/engine';
import { matchRedirect, validRedirect, robotsTxt, seoAudit, sitemapUrls, pageTitle } from '@/core/seo';
import { canSeeLive, topPages } from '@/core/live';
import { splitLang, translateSite, textEntries, langPath } from '@/core/i18n';
import { parseKey, newKeyParts } from '@/core/api';
import { classifySource, deviceFromUA, summarize } from '@/core/analytics';
import { publishSnapshot } from '@/core/publish';
import { AI_COST, PLANS, planPrice, acceptedAmounts, checkoutAmounts, normaliseEmail, sitePlan, welcomeOpen } from '@/core/plans';
import { repairBrief, repairPlan, hex } from '@/core/gen/repair';
import { parseDomain, requiredRecords, detectProvider, hintFor, instructionsText, providerById } from '@/core/domains';
import { validateAppConfig, appDef, appMetaTags } from '@/core/apps';
import { moduleActive } from '@/core/modules';
import { siteFromBackup, backupJson } from '@/core/backup';
import { popupEligible } from '@/render/popup-rules';
import { defaultBusiness } from '@/core/biz/defaults';

let n = 0; const t = (name: string, fn: () => void) => { fn(); n++; console.log('ok', name); };
const site: any = {
  id: 's1', ownerId: 'u', name: 'Kopje', slug: 'kopje', description: 'd', status: 'published',
  theme: {}, settings: { language: 'en', customHead: '<script>x</script>', customBodyEnd: '', analyticsEnabled: true },
  pages: [{ id: 'p1', title: 'Home', path: '/', seo: { title: 'Home of Kopje Goods shop', description: '' }, blocks: [{ id: 'b1', type: 'hero', props: { title: 'Hello world', image: 'https://x/y.jpg', buttons: [{ label: 'Shop', href: '/shop' }] }, style: {} }, { id: 'c1', type: 'custom', props: { html: '<b>x</b>' }, style: {} }] },
          { id: 'p2', title: 'Shop', path: '/shop', seo: { title: '', description: '' }, blocks: [] }],
  collections: { posts: [], products: [{ id: 'pr1', name: 'Burger', price: 80, currency: 'ZAR', image: '', description: '', inStock: true, modifiers: [{ id: 'g1', name: 'Side', required: true, multiple: false, options: [{ id: 'o1', name: 'Chips', price: 0 }, { id: 'o2', name: 'Salad', price: 15 }] }, { id: 'g2', name: 'Extras', required: false, multiple: true, options: [{ id: 'o3', name: 'Cheese', price: 10 }, { id: 'o4', name: 'Bacon', price: 20 }] }] }] },
  business: { ...defaultBusiness() }, createdAt: '', updatedAt: '',
};

t('modifiers priced from catalogue', () => {
  const [i] = resolveItems(site, [{ productId: 'pr1', qty: 2, modifiers: ['o2', 'o3', 'o4'] }]);
  assert.equal(i.price, 80 + 15 + 10 + 20); assert.equal(i.modifiers!.length, 3); assert.match(i.name, /Salad, Cheese, Bacon/);
});
t('required modifier enforced', () => assert.throws(() => resolveItems(site, [{ productId: 'pr1', qty: 1 }]), /Choose side/));
t('single-choice group enforced', () => assert.throws(() => resolveItems(site, [{ productId: 'pr1', qty: 1, modifiers: ['o1', 'o2'] }]), /only one/));
t('forged modifier rejected', () => assert.throws(() => resolveItems(site, [{ productId: 'pr1', qty: 1, modifiers: ['o1', 'evil'] }]), /no longer available/));

t('ordering hours', () => {
  const h: any = { 0: null, 1: ['11:00', '21:00'], 2: ['11:00', '21:00'], 3: null, 4: null, 5: null, 6: null };
  assert.equal(orderingOpen(h, '2026-11-23T12:00'), true);   // Monday
  assert.equal(orderingOpen(h, '2026-11-23T21:00'), false);
  assert.equal(orderingOpen(h, '2026-11-22T12:00'), false);  // Sunday
  assert.match(orderingHoursText(h, '2026-11-22T12:00'), /tomorrow at 11:00/);
  assert.match(orderingHoursText(h, '2026-11-24T22:00'), /Monday at 11:00/);
});

t('redirects exact + wildcard + validation', () => {
  const s = { ...site, business: { ...site.business, seo: { ...site.business.seo, redirects: [{ id: 'r', from: '/Old', to: '/shop', code: 301 }, { id: 'w', from: '/blog-old/*', to: '/blog/*', code: 302 }] } } };
  assert.deepEqual(matchRedirect(s, '/old/'), { to: '/shop', code: 301 });
  assert.deepEqual(matchRedirect(s, '/blog-old/post-1?x=1'), { to: '/blog/post-1', code: 302 });
  assert.equal(matchRedirect(s, '/shop'), null);
  assert.ok(validRedirect('/', '/x')); assert.ok(validRedirect('/a', 'javascript:alert(1)')); assert.equal(validRedirect('/a', 'https://x.com/b'), null);
});
t('robots + sitemap + title template', () => {
  const off = { ...site, business: { ...site.business, seo: { ...site.business.seo, indexing: false } } };
  assert.match(robotsTxt(off, 'k.com'), /Disallow: \//);
  const extra = { ...site, business: { ...site.business, seo: { ...site.business.seo, robotsExtra: 'Disallow: /private\n<script>bad</script>' } } };
  const r = robotsTxt(extra, 'k.com'); assert.match(r, /Disallow: \/private/); assert.doesNotMatch(r, /script/);
  assert.equal(sitemapUrls(off, 'https://k.com', []).length, 0);
  assert.deepEqual(sitemapUrls(site, 'https://k.com', ['af']), ['https://k.com', 'https://k.com/shop', 'https://k.com/af', 'https://k.com/af/shop']);
  const tpl = { ...site, business: { ...site.business, seo: { ...site.business.seo, titleTemplate: '%s | Kopje' } } };
  assert.equal(pageTitle(tpl, 'Shop'), 'Shop | Kopje');
});
t('seo audit scores', () => { const a = seoAudit(site); assert.ok(a.score < 100 && a.issues.some((i) => i.id.startsWith('desc-missing'))); });

t('i18n split/translate/fallback', () => {
  const s = { ...site, business: { ...site.business, i18n: { languages: ['af'], showSwitcher: true, translations: { af: { 'b:b1:title': 'Hallo wêreld', 'b:b1:buttons.0.label': 'Winkel', 'p:p2:title': 'Winkel', 'b:b1:image': 'https://evil' } } } } };
  assert.deepEqual(splitLang(s, '/af/shop'), { lang: 'af', path: '/shop' });
  assert.deepEqual(splitLang(s, '/fr/shop'), { lang: null, path: '/fr/shop' });
  const tr = translateSite(s, 'af');
  assert.equal(tr.pages[0].blocks[0].props.title, 'Hallo wêreld'); assert.equal(tr.pages[0].blocks[0].props.buttons[0].label, 'Winkel');
  assert.equal(tr.pages[1].title, 'Winkel'); assert.equal(s.pages[0].blocks[0].props.title, 'Hello world', 'original untouched');
  assert.ok(!textEntries(s).some((e) => e.key.endsWith(':image') || e.key.includes(':buttons.0.href')), 'urls not translatable');
  assert.equal(langPath('af', '/'), '/af'); assert.equal(langPath(null, '/x'), '/x');
});

t('api keys', () => {
  const { key, prefix } = newKeyParts((len) => 'a'.repeat(len));
  assert.equal(key, `ewd_live_${'a'.repeat(10)}_${'a'.repeat(32)}`); assert.equal(prefix.length, 10);
  assert.deepEqual(parseKey('Bearer ' + key), { key, prefix });
  assert.equal(parseKey('Bearer ewd_live_short_x'), null); assert.equal(parseKey(key), null);
});

t('analytics', () => {
  assert.equal(classifySource('https://www.google.co.za/', ''), 'Google');
  assert.equal(classifySource('https://l.facebook.com/x', ''), 'Facebook');
  assert.equal(classifySource('', 'instagram'), 'Instagram');
  assert.equal(classifySource('https://kopje.co.za/a', '', 'kopje.co.za'), 'Direct');
  assert.equal(deviceFromUA('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'), 'mobile');
  assert.equal(deviceFromUA('Mozilla/5.0 (iPad; CPU OS 17_0)'), 'tablet');
  const now = Date.parse('2026-11-19T12:00:00Z');
  const s = summarize([{ path: '/', visitor: 'a', at: '2026-11-19T10:00:00Z', source: 'Google', device: 'mobile' }, { path: '/shop', visitor: 'a', at: '2026-11-19T10:01:00Z', device: 'mobile' }, { path: '/', visitor: 'b', at: '2026-09-01T10:00:00Z' }], 2, 30, now);
  assert.equal(s.views, 2); assert.equal(s.visitors, 1); assert.deepEqual(s.sources, [{ name: 'Google', visits: 1 }]); assert.equal(s.pagesPerVisitor, 2);
});

t('publish snapshot applies plan rules', () => {
  const s = { ...site, business: { ...site.business,
    apps: { ga4: { enabled: true, installedAt: '', config: { measurementId: 'G-ABC123' } }, slack: { enabled: true, installedAt: '', config: { webhookId: 'w1', endpoint: 'https://hooks.slack.com/…' } }, gtm: { enabled: true, installedAt: '', config: { containerId: 'GTM-ABCD12' } } },
    modules: { multilingual: true, popups: true }, i18n: { languages: ['af'], showSwitcher: true, translations: { af: { x: 'y' } } },
    popups: [{ id: 'a', active: true }, { id: 'b', active: false }] as any } };
  const free = publishSnapshot(s, 'free');
  assert.equal(free.settings.customHead, ''); assert.ok(!free.pages[0].blocks.some((b: any) => b.type === 'custom'));
  assert.ok(free.business!.apps.ga4 && !free.business!.apps.slack && !free.business!.apps.gtm, 'webhook apps never public; gtm needs Starter');
  assert.deepEqual(free.business!.i18n.languages, [], 'multilingual is Pro');
  assert.equal(free.business!.popups.length, 1); assert.equal(free.business!.modules.multilingual, false); assert.equal(free.settings.branding, true);
  const pro = publishSnapshot(s, 'pro');
  assert.deepEqual(pro.business!.i18n.languages, ['af']); assert.ok(pro.business!.apps.gtm); assert.equal(pro.settings.customHead, '<script>x</script>');
  assert.equal(moduleActive(s, 'developers', 'pro'), false, 'developers defaults off');
});

t('app config validation blocks injection', () => {
  const ga = appDef('ga4')!;
  assert.equal(validateAppConfig(ga, { measurementId: 'G-ABC"><script>' }).ok, false);
  assert.equal(validateAppConfig(appDef('slack')!, { url: 'https://evil.com/x' }).ok, false);
  assert.deepEqual(appMetaTags({ search_console: { enabled: true, installedAt: '', config: { token: '"><script>alert(1)</script>xxxxxxxxxx' } } }), {});
});

t('backup roundtrip', () => {
  const r = siteFromBackup(backupJson(site), 'u2');
  assert.notEqual(r.id, site.id); assert.equal(r.ownerId, 'u2'); assert.equal(r.status, 'draft'); assert.equal(r.customDomain, undefined); assert.match(r.name, /restored/);
  assert.throws(() => siteFromBackup('{"format":"other"}', 'u'), /isn’t an EWD/);
  assert.throws(() => siteFromBackup('nope', 'u'), /not JSON/);
});

t('popup eligibility', () => {
  const p: any = { id: 'x', active: true, pages: ['/shop'], devices: 'desktop', frequency: 'once', frequencyDays: 7 };
  const store = (v: string | null) => ({ getItem: () => v });
  assert.equal(popupEligible(p, 's', '/', false, store(null)), false);
  assert.equal(popupEligible(p, 's', '/shop', true, store(null)), false);
  assert.equal(popupEligible(p, 's', '/shop', false, store(null)), true);
  assert.equal(popupEligible(p, 's', '/shop', false, store('t:1')), false);
  assert.equal(popupEligible({ ...p, frequency: 'days', frequencyDays: 1 }, 's', '/shop', false, store('t:' + (Date.now() - 2 * 864e5))), true);
});

console.log(`\n${n} unit checks passed`);

// ---------- Generation engine ----------
import { localBrief } from '@/core/gen/brief';
import { localPlan, PlanSchema } from '@/core/gen/plan';
import { composeSite } from '@/core/gen/compose';
import { reviewSite } from '@/core/gen/quality';
import { builtinTemplate, instantiateTemplate } from '@/core/templates';
import { sampleContentLeft } from '@/core/templates/sample';
import { nextOnboardingStep, onboardingEmail } from '@/core/onboarding';
import { contrast as cr } from '@/core/gen/palette';
import { INDUSTRIES } from '@/core/gen/industries';

t('brief understands prompts', () => {
  const b = localBrief('A cosy Italian restaurant called "Nonna Rosa" in Kimberley with online reservations, dark moody vibe and gold accents');
  assert.equal(b.name, 'Nonna Rosa'); assert.equal(b.industry, 'restaurant'); assert.equal(b.location, 'Kimberley');
  assert.ok(b.features.includes('booking') && b.features.includes('menu')); assert.equal(b.colours.dark, true); assert.ok(b.colours.base);
  const vague = localBrief('a website please for my thing');
  assert.ok(vague.assumptions.length >= 2, 'assumptions recorded when details are missing');
});
t('every industry produces a valid, accessible, complete site', () => {
  for (const ind of INDUSTRIES) {
    const prompt = `${ind.keywords[0]} business in Durban`;
    const b = localBrief(prompt); const plan = localPlan(b, prompt);
    assert.ok(PlanSchema.safeParse(plan).success, ind.id + ' plan valid');
    const { site, report } = reviewSite(composeSite(b, plan, 'u', prompt), prompt);
    assert.ok(site.pages.length >= 4, ind.id + ' pages');
    for (const p of site.pages) { assert.equal(p.blocks[0].type, 'navbar'); assert.equal(p.blocks[p.blocks.length - 1].type, 'footer'); }
    assert.ok(cr(site.theme.text, site.theme.background) >= 7, ind.id + ' text contrast');
    assert.ok(cr(site.theme.primary, '#FFFFFF') >= 4.5, ind.id + ' primary contrast');
    assert.ok(!report.checks.some((c) => c.id === 'nav' && c.status === 'warn'));
    const json = JSON.stringify(site);
    assert.ok(!/lorem ipsum/i.test(json), ind.id + ' no filler');
    const visibleReviews = site.pages.flatMap((p) => p.blocks).filter((x) => x.type === 'testimonials' && !x.style.hidden);
    assert.equal(visibleReviews.length, 0, ind.id + ' no visible invented reviews');
    const contact = site.pages.flatMap((p) => p.blocks).find((x) => x.type === 'contact');
    assert.ok(!contact || (!contact.props.phone && !contact.props.email), ind.id + ' no invented contact details');
  }
});
t('different seeds give different designs', () => {
  const b = localBrief('Wedding photographer in the Garden Route');
  const designs = new Set(Array.from({ length: 8 }, (_, i) => { const p = localPlan(b, 's' + i); return p.direction + p.pages[0].sections.map((x) => x.intent).join(); }));
  assert.ok(designs.size >= 3, `only ${designs.size} distinct designs`);
});
t('quality review hides invented reviews and strips made-up contacts', () => {
  const b = localBrief('Law firm in Pretoria'); const s = composeSite(b, localPlan(b, 'q'), 'u', 'q');
  const home = s.pages[0];
  home.blocks.splice(2, 0, { id: 'tx', type: 'testimonials', props: { items: [{ id: 'a', quote: 'Best lawyers ever!', name: 'Jane Smith', role: 'CEO' }] }, style: {} } as any);
  const contact = s.pages.flatMap((p) => p.blocks).find((x) => x.type === 'contact')!; contact.props.phone = '+27 53 123 4567'; contact.props.email = 'info@fake.co.za';
  const { site, report } = reviewSite(s, 'Law firm in Pretoria');
  const tb = site.pages[0].blocks.find((x) => x.id === 'tx')!;
  assert.equal(tb.style.hidden, true); assert.equal(tb.props.items[0].name, 'Customer name');
  const c2 = site.pages.flatMap((p) => p.blocks).find((x) => x.type === 'contact')!;
  assert.equal(c2.props.phone, ''); assert.equal(c2.props.email, '');
  assert.equal(report.checks.find((c) => c.id === 'honesty')!.status, 'fixed');
  // details the user actually gave are kept
  const s3 = composeSite(b, localPlan(b, 'q'), 'u', 'q'); const ct = s3.pages.flatMap((p) => p.blocks).find((x) => x.type === 'contact')!; ct.props.email = 'hello@smithlaw.co.za';
  const kept = reviewSite(s3, 'Law firm in Pretoria, email hello@smithlaw.co.za').site.pages.flatMap((p) => p.blocks).find((x) => x.type === 'contact')!;
  assert.equal(kept.props.email, 'hello@smithlaw.co.za');
});
t('plan pricing: terms, welcome offer, premium sites and price lock', () => {
  assert.deepEqual([PLANS.starter.priceZAR, PLANS.pro.priceZAR, PLANS.business.priceZAR], [179, 349, 749]);
  assert.deepEqual([PLANS.starter.limits.sites, PLANS.pro.limits.sites, PLANS.business.limits.sites], [10, 15, 25]);
  assert.deepEqual([PLANS.starter.limits.premiumSites, PLANS.pro.limits.premiumSites, PLANS.business.limits.premiumSites], [1, 1, 2]);
  assert.deepEqual([PLANS.free.limits.aiCreditsPerMonth, PLANS.starter.limits.aiCreditsPerMonth, PLANS.pro.limits.aiCreditsPerMonth, PLANS.business.limits.aiCreditsPerMonth], [10, 100, 200, 400]);
  assert.deepEqual([PLANS.free.limits.storageMB, PLANS.starter.limits.storageMB, PLANS.pro.limits.storageMB, PLANS.business.limits.storageMB], [500, 2000, 25000, 100000]);
  assert.equal(planPrice('pro', 'month'), 349); assert.equal(planPrice('pro', 'year'), 3490); assert.equal(planPrice('pro', '2year'), 6701); assert.equal(planPrice('business', '3year'), 21571); assert.equal(planPrice('free', 'year'), 0);
  const { planMonthly, termSaving } = require('../../src/core/plans'); assert.equal(planMonthly('starter', 'year'), 149); assert.equal(termSaving('year'), 17); assert.equal(termSaving('3year'), 20);
  assert.deepEqual(checkoutAmounts('pro', 'month', true), { first: 174.5, renew: 349, saved: 174.5 });
  assert.deepEqual(checkoutAmounts('starter', '3year', false), { first: 5155, renew: 5155, saved: 0 });
  assert.deepEqual(checkoutAmounts('business', '3year', true), { first: 21196.5, renew: 21571, saved: 374.5 }, 'welcome offer is capped at half of one month');
  assert.deepEqual(checkoutAmounts('pro', '2year', true), { first: 6526.5, renew: 6701, saved: 174.5 });
  assert.ok(acceptedAmounts('starter').includes(149.5)); assert.ok(acceptedAmounts('starter').includes(149)); assert.ok(acceptedAmounts('starter').includes(1990)); assert.ok(acceptedAmounts('starter').includes(299)); assert.ok(acceptedAmounts('business').includes(53964)); // old subscribers renew fine
  { const { PLAN_ORDER } = require('../../src/core/plans'); const paid = PLAN_ORDER.filter((x: string) => x !== 'free'); for (const a of paid) for (const b of paid) if (a !== b) { const both = acceptedAmounts(a).filter((n: number) => acceptedAmounts(b).includes(n)); assert.deepEqual(both, [], `${a}/${b} share amounts ${both}`); } }
  assert.ok(!acceptedAmounts('business').includes(1)); assert.ok(!acceptedAmounts('pro').includes(299)); // tampered / wrong-plan amounts rejected
  assert.equal(sitePlan({ plan: 'pro', premiumSites: ['a'] }, 'a'), 'pro'); assert.equal(sitePlan({ plan: 'pro', premiumSites: ['a'] }, 'b'), 'free');
  assert.equal(sitePlan({ plan: 'pro', premiumSites: ['a', 'b'] }, 'b'), 'free'); // only 1 slot on Pro
  assert.equal(sitePlan({ plan: 'business', premiumSites: ['a', 'b'] }, 'b'), 'business'); assert.equal(sitePlan({ plan: 'free', premiumSites: ['a'] }, 'a'), 'free');
  assert.equal(normaliseEmail('J.O.H.N+promo@GoogleMail.com'), 'john@gmail.com'); assert.equal(normaliseEmail('j.ohn@ewd.co.za'), 'j.ohn@ewd.co.za');
  assert.ok(welcomeOpen(new Date(Date.now() - 47 * 3600e3).toISOString())); assert.ok(!welcomeOpen(new Date(Date.now() - 49 * 3600e3).toISOString()));
  assert.equal(AI_COST.editSite, 2);
});
t('domains: beginner input is understood', () => {
  const ok = (i: string) => { const r = parseDomain(i, 'ewdmarketing.co.za'); assert.ok(r.ok, i); return (r as any).value; };
  assert.deepEqual(ok('  https://WWW.JoesBakery.co.za/contact?x=1 '), { domain: 'joesbakery.co.za', apex: 'joesbakery.co.za', isRoot: true, sub: '' });
  assert.equal(ok('joesbakery.com').apex, 'joesbakery.com');
  assert.deepEqual(ok('shop.joesbakery.co.za'), { domain: 'shop.joesbakery.co.za', apex: 'joesbakery.co.za', isRoot: false, sub: 'shop' });
  const err = (i: string, re: RegExp) => { const r = parseDomain(i, 'ewdmarketing.co.za'); assert.ok(!r.ok && re.test(r.error), `${i} -> ${(r as any).error}`); };
  err('info@joesbakery.co.za', /email address/); err('joesbakery', /ending/); err('joes bakery.co.za', /spaces/);
  err('co.za', /business name/); err('mysite.ewdmarketing.co.za', /free EWD address/); err('', /Type the domain/);
});
t('domains: records, providers and hints', () => {
  const root = requiredRecords('joesbakery.co.za', 'tok');
  assert.deepEqual(root.map((r) => [r.type, r.host, r.value]), [['A', '@', '76.76.21.21'], ['CNAME', 'www', 'cname.vercel-dns.com'], ['TXT', '_ewd-verify', 'tok']]);
  assert.equal(root[2].fqdn, '_ewd-verify.joesbakery.co.za');
  const sub = requiredRecords('shop.joesbakery.co.za', 'tok');
  assert.deepEqual(sub.map((r) => [r.type, r.host, r.fqdn]), [['CNAME', 'shop', 'shop.joesbakery.co.za'], ['TXT', '_ewd-verify.shop', '_ewd-verify.shop.joesbakery.co.za']]);
  assert.equal(detectProvider(['ns55.domaincontrol.com', 'ns56.domaincontrol.com'])?.id, 'godaddy');
  assert.equal(detectProvider(['ada.ns.cloudflare.com'])?.id, 'cloudflare');
  assert.equal(detectProvider(['ns1.example.net']), null);
  assert.match(hintFor(root[0], ['104.21.3.4'])!, /DNS only/);
  assert.match(hintFor(root[0], ['160.153.0.1'])!, /old website/);
  assert.match(hintFor(root[0], [])!, /Not found yet/);
  const txt = instructionsText('joesbakery.co.za', root, providerById('cloudflare'));
  assert.match(txt, /A  ·  Name: @  ·  Value: 76\.76\.21\.21/); assert.match(txt, /grey cloud/);
});
t('AI plan repair: small slips are fixed, garbage falls back', () => {
  const draft = localBrief('A personal trainer in Durban offering group classes and 1:1 coaching');
  const fb = localPlan(draft, 'seed');
  const messy = { direction: 'bold', rationale: 'x'.repeat(900), design: { headingFont: 'Inter', bodyFont: 'Inter', radius: 'LG', buttonStyle: 'rounded', headingScale: 1.6, sectionSpacing: '1.1', mood: 'light',
    palette: { primary: '#F60', accent: 'ff3366', background: '#FFFFFF', surface: 'white', text: '#111' } },
    navCta: { label: 'Book your first free session with us today', path: '/book' },
    pages: [{ key: 'home', title: 'Home', path: '/', purpose: 'p'.repeat(300), sections: [{ intent: 'hero' }, { intent: 'testimonials' }, { intent: 'nonsense' }, 'faq'] }, { title: 'Contact', path: '/contact', purpose: 'Get in touch', sections: [] }] };
  const r = repairPlan(messy, fb);
  assert.ok(r.repaired);
  assert.equal(r.plan.design.palette.primary, '#ff6600'); assert.equal(r.plan.design.palette.accent, '#ff3366'); assert.equal(r.plan.design.palette.surface, fb.design.palette.surface);
  assert.equal(r.plan.design.radius, 'lg'); assert.equal(r.plan.design.buttonStyle, fb.design.buttonStyle); assert.equal(r.plan.design.headingScale, 1.3);
  assert.deepEqual(r.plan.pages[0].sections.map((x) => x.intent), ['hero', 'proof', 'faq']);
  assert.ok(r.plan.pages[1].sections.length > 0 && r.plan.navCta.label.length <= 30 && r.plan.rationale.length <= 400);
  assert.equal(repairPlan(null, fb).repaired, false); assert.equal(repairPlan({ pages: [] }, fb).plan, fb);
  const b = repairBrief({ industry: 'GYM', objectives: [], features: ['booking', 'teleport'], colours: { base: 'abc' } }, draft);
  assert.equal(b.industry, 'gym'); assert.equal(repairBrief({ industry: 'spaceship' }, draft).industry, draft.industry); assert.deepEqual(b.features, ['booking']); assert.equal(b.colours.base, '#aabbcc'); assert.deepEqual(b.objectives, draft.objectives);
  assert.equal(hex('nope', '#000000'), '#000000');
});
t('sample template content is detected until replaced', () => {
  const tpl = builtinTemplate('meridian')!;
  const s0 = instantiateTemplate(tpl, { ownerId: 'u1', name: 'Test Co' } as any);
  const before = sampleContentLeft(s0, tpl);
  assert.ok(before.testimonials >= 1 && before.stats >= 1 && before.logos >= 1, JSON.stringify(before));
  for (const p of s0.pages) for (const b of p.blocks) {
    if (b.type === 'testimonials') (b.props as any).items = [{ quote: 'Our own real customer said this lovely thing.', name: 'Real', role: 'Client' }];
    if (b.type === 'stats') (b.props as any).items = [{ value: '7', label: 'Real years' }];
    if (b.type === 'logos') (b.props as any).items = [{ name: 'Real Client Ltd' }];
  }
  assert.equal(sampleContentLeft(s0, tpl).total, 0);
});
t('onboarding emails: right email, right time, never twice, opt-out respected', () => {
  const now = Date.parse('2026-11-20T12:00:00Z'); const d = (n: number) => new Date(now - n * 864e5).toISOString();
  const base = { sent: [] as any[], optOut: false, sites: 0, published: 0, plan: 'free' };
  assert.equal(nextOnboardingStep({ ...base, createdAt: d(0.01) }, now), 'welcome');
  assert.equal(nextOnboardingStep({ ...base, createdAt: d(3) }, now), null, 'no late welcome');
  assert.equal(nextOnboardingStep({ ...base, createdAt: d(2.5), sent: ['welcome'], sites: 1 }, now), 'publish');
  assert.equal(nextOnboardingStep({ ...base, createdAt: d(2.5), sent: ['welcome', 'publish'], sites: 1 }, now), null);
  assert.equal(nextOnboardingStep({ ...base, createdAt: d(4.5), sent: ['welcome'] }, now), 'help');
  assert.equal(nextOnboardingStep({ ...base, createdAt: d(6), sent: ['welcome'], sites: 1, published: 1 }, now), 'domain');
  assert.equal(nextOnboardingStep({ ...base, createdAt: d(6), sent: ['welcome'], sites: 1, published: 1, plan: 'pro' }, now), null, 'paid users skip upgrade tip');
  assert.equal(nextOnboardingStep({ ...base, createdAt: d(6), sent: ['welcome'], sites: 1, published: 1, optOut: true }, now), null, 'opt-out respected');
  assert.equal(nextOnboardingStep({ ...base, createdAt: d(30), sent: ['welcome'], sites: 1 }, now), null, 'stops after 3 weeks');
  const m = onboardingEmail('domain', { name: 'Thandi Mokoena', appUrl: 'https://app.x', unsubscribeUrl: 'https://app.x/u' });
  assert.ok(m.text.startsWith('Hi Thandi,') && m.html.includes('https://app.x/u') && m.text.includes('https://app.x/dashboard/billing') && !m.text.includes('<b>'));
  assert.ok(!onboardingEmail('welcome', { name: '', appUrl: 'https://app.x', unsubscribeUrl: 'u' }).html.includes('Unsubscribe'), 'welcome is a service email');
});
t('generator hints: honoured by the built-in engine, composed for Claude, cleaned', () => {
  const { composePrompt, applyHintsToBrief, cleanHints } = require('../../src/core/gen/hints');
  const prompt = 'A dental practice in Cape Town called "Smile Studio"';
  const hints = { category: 'Professional services', type: 'booking', style: 'luxury', pages: 3, base: '#112233', accent: '#aabbcc', dark: true, include: ['newsletter'], tone: 'Warm', notes: 'Open Mon-Fri 8-5' };
  const b = applyHintsToBrief(localBrief(composePrompt(prompt, hints)), hints);
  assert(b.style === 'luxury' && b.colours.base === '#112233' && b.colours.accent === '#aabbcc' && b.colours.dark, 'style/colours applied');
  assert(b.features.includes('booking') && b.features.includes('newsletter'), 'type + include features applied');
  const plan = localPlan(b, prompt, hints.pages);
  assert(plan.pages.length === 3 && plan.pages.some((p: any) => p.title.toLowerCase().includes('contact')), `3 pages incl. contact, got ${plan.pages.map((p: any) => p.title)}`);
  assert(plan.direction === 'luxury', 'direction is the chosen style');
  const text = composePrompt(prompt, hints);
  assert(/Design style: Luxury/.test(text) && /about 3 pages/.test(text) && /Open Mon-Fri/.test(text) && /#112233/.test(text), 'composed for Claude');
  assert(composePrompt(prompt) === prompt && composePrompt(prompt, {}) === prompt, 'no hints → unchanged prompt');
  const c = cleanHints({ style: 'nope', pages: 99, base: 'red', type: 'business' } as any);
  assert(c === undefined, 'invalid hints dropped');
  assert(localPlan(localBrief(prompt), prompt).pages.length >= 4, 'default plan unchanged');
});

t('domain shop: names, alternatives, phone and owner details', () => {
  const { toSld, sldError, candidates, registryPhone, registrantErrors } = require('../../src/core/domain-shop');
  assert.equal(toSld("Joe's Bakery & Cafe"), 'joes-bakery-and-cafe');
  assert.equal(toSld(' https://www.JoesBakery.co.za/contact '), 'joesbakery');
  const { tldOf, priceFor, SHOP_TLDS } = require('../../src/core/domain-shop');
  assert.equal(toSld('joesbakery.com'), 'joesbakery');
  assert.equal(tldOf('joes.co.za'), 'co.za'); assert.equal(tldOf('joes.com'), 'com'); assert.equal(tldOf('joes.org'), null);
  assert.deepEqual(SHOP_TLDS, ['co.za', 'org.za', 'com']); assert.equal(tldOf('church.org.za'), 'org.za'); assert.equal(priceFor('org.za'), 149); assert.equal(priceFor('com'), 329); assert.equal(priceFor('co.za'), 129);
  assert.equal(sldError('a'), 'A domain name needs at least 2 letters or numbers.');
  assert.equal(sldError('joes-bakery'), null);
  assert(sldError('-bad') !== null && sldError('') !== null, 'bad names rejected');
  assert.deepEqual(candidates('joes'), ['joes', 'joessa', 'thejoes', 'joes-online']);
  assert.equal(registryPhone('082 123 4567'), '+27.821234567');
  assert.equal(registryPhone('+27 82 123 4567'), '+27.821234567');
  assert.equal(registryPhone('27821234567'), '+27.821234567');
  assert.equal(registryPhone('12345'), null);
  const good = { name: 'Thandi Mokoena', email: 'thandi@joes.co.za', phone: '0821234567', address1: '12 Main Road', city: 'Kimberley', province: 'Northern Cape', postalCode: '8301' };
  assert.deepEqual(registrantErrors(good), {});
  const bad = registrantErrors({ ...good, postalCode: '83', province: 'Atlantis', email: 'nope' });
  assert(bad.postalCode && bad.province && bad.email && !bad.name, 'field errors');
});

console.log(`${n} unit checks passed (incl. generation engine)`);

// Live visitor count: only the owner's email may see it.
assert.equal(canSeeLive('ewdmarketingteam@gmail.com'), true);
assert.equal(canSeeLive(' EWDMarketingTeam@Gmail.com '), true);
assert.equal(canSeeLive('someone@gmail.com'), false);
assert.equal(canSeeLive(undefined), false);
assert.deepEqual(topPages([{ path: '/' }, { path: '/pricing' }, { path: '/' }]), [{ path: '/', n: 2 }, { path: '/pricing', n: 1 }]);

// Names show with capitals; names typed with capitals are left alone.
import { displayName } from '@/core/names';
assert.equal(displayName('ethan'), 'Ethan');
assert.equal(displayName('ethan dooling'), 'Ethan Dooling');
assert.equal(displayName("mary-anne o'neil"), "Mary-Anne O'Neil");
assert.equal(displayName('McDonald'), 'McDonald');
assert.equal(displayName(''), '');

// Owner dashboard leaves out your own and test accounts.
import { computeAdminStats, excludedEmails } from '@/core/admin';
{
  const users = [
    { id: 'a', email: 'ewdmarketingteam@gmail.com', name: 'ethan', plan: 'business' as const, createdAt: '2026-11-20T00:00:00Z' },
    { id: 'b', email: 'adriaangie@gmail.com', name: 'Adriaan', plan: 'free' as const, createdAt: '2026-11-26T00:00:00Z' },
    { id: 'c', email: 'extra@test.com', name: 'X', plan: 'pro' as const, createdAt: '2026-11-26T00:00:00Z' },
  ];
  const st = computeAdminStats({ users, sites: [{ ownerId: 'a', status: 'published' }, { ownerId: 'b', status: 'draft' }], published: 1, ai: [], enquiries30: 0, visits30: 0, now: new Date('2026-11-28T00:00:00Z'), exclude: excludedEmails('Extra@Test.com') });
  assert.equal(st.users, 1); assert.equal(st.excluded, 2); assert.equal(st.paid, 0); assert.equal(st.estMonthlyRevenue, 0);
  assert.equal(st.sites, 1); assert.equal(st.published, 0);
}
