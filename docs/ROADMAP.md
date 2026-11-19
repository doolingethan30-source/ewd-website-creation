# EWD Website Creation — Feature Inventory & Roadmap

_Last updated: 19 Nov 2026 — keep this file current; it is the progress record between sessions._

Legend: ✅ working end-to-end · 🟡 partial · ⬜ missing · 🔌 needs an external service/credentials · 🏗 needs extra infrastructure

## 1. Audit (before this phase)

| Area | Status | Notes |
|---|---|---|
| AI site generator (Claude server, local fallback in demo) | ✅ 🔌 | `ANTHROPIC_API_KEY` for real AI; credit metering per plan |
| AI editing assistant (precise block edits) | ✅ 🔌 | `/api/ai/edit`, keeps unrelated blocks |
| Template library (54 templates, 18 categories), marketplace, admin | ✅ | variations via theme/AI adapt |
| Drag-and-drop editor, 30 block types, responsive overrides, layers | ✅ | |
| Global styles, fonts, colours, animations, video backgrounds, dividers | ✅ | |
| Custom CSS / JS / head code (plan-gated) | ✅ | |
| Reusable components, undo/redo, version history, duplicate site | ✅ | |
| Guest-first building + transfer on sign-up | ✅ | |
| Publishing on subdomains, custom domains (DNS verify + Vercel SSL) | ✅ 🔌 | `VERCEL_TOKEN` for domain/SSL automation |
| Store: physical/digital/subscription products, variants, stock, categories | ✅ | subscriptions charged per order (no recurring billing yet) |
| Cart, checkout, coupons, gift cards, shipping/collection, VAT, loyalty points | ✅ | |
| Payments: Stripe + PayFast (site checkout and platform billing) | ✅ 🔌 | keys per environment |
| Abandoned-cart capture + reminders | ✅ | |
| Bookings: appointments, classes, tables, rooms, staff, hours, deposits, reschedule/cancel, reminders | ✅ | single location |
| Events: tickets, free/paid, RSVPs, check-in | ✅ | no waitlists, no seating |
| CRM: contacts, activity, deals pipeline, invoices/quotes, payments, tags | ✅ | |
| Marketing: campaigns, automations (journeys), outbox | ✅ 🔌 | email via Resend, SMS via Twilio/BulkSMS |
| CMS: blog (categories, tags, authors, scheduling, members-only), dynamic collections | ✅ | |
| Courses, lessons, progress, members login | ✅ | |
| Analytics: views, visitors, top pages, form submissions | 🟡 | no sources/devices/conversions/export |
| SEO: page meta, noindex, sitemap, robots, structured data | 🟡 | no redirects, canonical, site-level settings, audit |
| Team roles & permissions, tenant isolation (RLS) | ✅ | |
| Pop-ups / lightboxes | ⬜ | gallery lightbox only |
| Product reviews | ⬜ | |
| Restaurant: menus/modifiers, kitchen workflow, ordering hours | ⬜ | menu can be built from products/collections |
| Multilingual sites | ⬜ | |
| Developer platform: API keys, REST API, webhooks, docs | ⬜ | |
| App/integration marketplace | ⬜ | |
| Modules enable/disable per site | ⬜ | |
| Hotel PMS (rates calendar, channel manager) | 🟡 🔌 | rooms bookable; no rate plans/OTA sync |
| Forums / community / member directory | ⬜ | |
| Paid membership plans / recurring billing | ⬜ 🔌 | needs Stripe Billing / PayFast subscriptions per site |
| Domain search & registration, transfers | ⬜ 🔌 | needs registrar API (e.g. Vercel Domains, OpenSRS) |
| Uptime & security monitoring | ⬜ 🏗 | needs scheduled probes |
| Social scheduling, Google/Meta Ads, Google Business Profile | ⬜ 🔌 | OAuth apps required |
| Print-on-demand, dropshipping, POS, multichannel | ⬜ 🔌 | partner APIs |
| Mobile management app / branded apps | ⬜ 🏗 | PWA first, then Expo |

## 2. Phased roadmap

**Phase 1 — Grow & extend (this session)**
1. Module registry: every business feature can be switched on/off per site and gated by plan.
2. App marketplace: install/configure/remove integrations, with permissions and plan pricing. Real integrations: GA4, Google Tag Manager, Meta Pixel, TikTok Pixel, Microsoft Clarity, Hotjar, WhatsApp chat, Google Search Console & Meta domain verification, Slack/Zapier/Make via signed webhooks.
3. SEO suite: site-level SEO, enforced redirects, robots rules, canonical URLs, business structured data, a technical audit with fix-it recommendations.
4. Pop-ups: triggers (delay, scroll, exit intent), page targeting, frequency, newsletter capture, coupon reveal.
5. Commerce: moderated product reviews, menu modifiers priced on the server, ordering hours, kitchen order board, event waitlists, guest-list CSV.
6. Developer platform: hashed scoped API keys, REST API v1, signed webhooks with a delivery log, developer docs.
7. Multilingual: languages, translation manager, `/xx/` URLs, language switcher, hreflang, AI translation (server).
8. Analytics: traffic sources, devices, conversions, CSV export, insights. Site backup export/import.

**Phase 2 — Hospitality & memberships**: hotel rate plans + availability calendar + front desk; staff calendars across multiple locations; recurring appointments; paid membership plans with Stripe Billing/PayFast subscriptions; forums, member directory, community notifications.

**Phase 3 — Marketing reach**: social scheduling (Meta/LinkedIn/X OAuth), Google Business Profile, Google & Meta Ads reporting, email template designer, A/B tests.

**Phase 4 — Infrastructure**: domain search/registration via registrar API, uptime & security monitoring (cron probes + alerts), image CDN optimisation, storage quotas dashboard.

**Phase 5 — Mobile & ecosystem**: installable PWA management app with push notifications, Expo shell for branded customer apps, third-party app SDK for the marketplace, POS and print-on-demand partner integrations.

## 3. Progress log

### Phase 1 — complete (19 Nov 2026)

| Feature | Where | Notes |
|---|---|---|
| Module registry (enable/disable + plan pricing per feature) | `src/core/modules.ts`, Hub → Apps → Features & modules | Enforced in the dashboard, the published snapshot (`src/core/publish.ts`) and the API |
| App marketplace (17 apps) | `src/core/apps.ts`, Hub → Apps | GA4, GTM, Clarity, Hotjar, Meta Pixel, TikTok Pixel, Google Ads, WhatsApp, tawk.to, Search Console, Bing, Meta domain, Slack, Zapier, Make, Stripe, PayFast. Config is pattern-validated; webhook URLs stay private |
| SEO suite | `src/core/seo.ts`, Hub → SEO | Audit + score, page meta editor, title template, indexing switch, robots rules, 301/302 + wildcard redirects (server + client), business schema, social profiles, canonical + hreflang, product review ratings in schema |
| Pop-ups / lightboxes | `src/render/growth.tsx`, Marketing → Pop-ups | load / delay / scroll / exit triggers, page + device targeting, frequency, newsletter → CRM, coupon reveal, link |
| Product reviews | engine `submitReview`, Store → Reviews | Moderation, replies, verified-buyer badge, auto-sync to live site, review automation trigger |
| Restaurant | Store → product add-ons, Settings, Hub → Kitchen | Modifier groups priced on the server, dietary tags, ordering hours enforced at checkout, kitchen board with ready notifications |
| Events | Events tab | Waitlists + notify, online events with joining link, guest-list CSV export |
| Developer platform | `src/core/api.ts`, `app/api/v1/[...path]`, Hub → Developers | Hashed scoped API keys, REST API v1, signed webhooks (HMAC-SHA256) with SSRF guard + delivery log, API explorer, reference docs |
| Multilingual | `src/core/i18n.ts`, Hub → Languages | 18 languages, translation manager, `/xx/` URLs, switcher, hreflang, multilingual sitemap, AI translation via Claude (server only) |
| Analytics | `src/core/analytics.ts` | Traffic sources, devices, pages per visitor, insights from real numbers, CSV export |
| Backups | `src/core/backup.ts`, Overview | JSON backup download + restore as new site |
| Database | `supabase/migrations/0005_platform.sql` | New record kinds; API keys & webhook secrets unreadable from the browser; analytics columns |

Tests: `tests/e2e_platform.py` (9 flows), `tests/unit/core.test.ts` (15 checks), plus all earlier suites.

### AI generation engine v2 — complete (19 Nov 2026)

| Stage | Where | What it does |
|---|---|---|
| 1. Understand | `src/core/gen/brief.ts` | Structured brief: name, industry (16), location, audience, objectives, personality, style, colours, features, offerings, tone, recorded assumptions |
| 2. Direct & plan | `src/core/gen/plan.ts`, `palette.ts`, `design.ts` | 11 art directions, WCAG-checked palette engine, seeded compositions per direction, industry sitemaps (4–6 pages) with section intents |
| 3. Build | `src/core/gen/compose.ts`, `industries.ts`, `data.ts` | Industry copy library, starter business data (bookings, events, menu, listings, products, courses, posts), variants without repeats, rhythm, motion, tablet/mobile rules, SEO |
| Claude path | `app/api/ai/generate` (stages `strategy` + `page`), `src/core/gen/prompts.ts`, `src/server/photos.ts` | Agency-role prompts, credits charged once with a signed ticket, page-by-page writing, optional real photography via `PEXELS_API_KEY` |
| 4. Self-review | `src/core/gen/quality.ts` | Contrast, fonts, navigation, conversion, variety, honesty (no invented reviews/figures/contacts), filler, headlines, images & alt, SEO, responsive, headings |
| Rendered check | `src/screens/render-check.tsx` | Renders every page at 390/768/1280 px, measures overflow, fixes and re-verifies |
| Reliability | `src/core/gen/pipeline.ts` | Real progress, saved job, resume without new credits, per-page retry and fallback so a site is never incomplete |
| Editing | `src/core/ai-local.ts`, `ai-prompts.ts` | Hero replacement, conversion optimisation, complete page redesign, better mobile — content preserved |

Tests: `tests/e2e_gen.py`, generation checks in `tests/unit/core.test.ts` (all 16 industries).

### Next: Phase 2 — Hospitality & memberships
Start with hotel rate plans + availability calendar (rooms already bookable), then paid membership plans on Stripe Billing / PayFast subscriptions, then forums & member directory.

## Pricing & domains (Nov 2026)

| Item | Status |
|---|---|
| New prices: Starter R199, Pro R449, Business R1,199 / month | Done |
| Real annual billing (PayFast frequency 6, Stripe `_ANNUAL` prices), 2 months free | Done |
| Founding price lock — renewals at earlier prices still accepted | Done |
| Guided domain wizard: own/buy choice, forgiving input, provider detection (GoDaddy, Cloudflare, Domains.co.za, Afrihost, xneelo, HostAfrica, Hostinger, Namecheap, Wix, Squarespace, Route 53, cPanel), copy buttons, live per-record checks with plain-language fixes, auto re-check, email-the-instructions | Done |
| Root domains connect bare + www (www redirects) | Done |
| Next: buy domains inside EWD via registrar reseller API (Domains.co.za or Openprovider) | Planned — after launch |
| Next: one-click DNS via Domain Connect (needs approval from each DNS provider) | Planned |
| Next: Cloudflare Turnstile CAPTCHA on sign-up and guest sign-in (then enable it in Supabase) | Planned — soon after launch |
