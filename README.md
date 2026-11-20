# EWD Website Creation

> **v2 — business platform.** On top of the AI builder, EWD now includes an online store, bookings, CRM, invoicing, marketing automation, events, a CMS with collections, courses with members, and team permissions. See [Business platform](#business-platform).

An AI-powered website builder: describe a business and get a complete, multi-page, **fully editable** website. It comes with a drag-and-drop visual editor, an AI assistant, publishing to subdomains and custom domains, a blog, a store, SEO tools, analytics and subscription billing.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · Supabase (auth, Postgres, storage) · Claude API · Stripe + PayFast · Three.js

---

## Quick start

```bash
npm install
cp .env.example .env.local    # leave blank for demo mode
npm run dev                   # http://localhost:3000
```

**Demo mode** runs automatically when the Supabase keys are empty. Data is stored in the browser and AI uses a built-in rule-based engine. Click **"Explore the demo account"** on the sign-in page to load 3 sample sites, analytics and form submissions.

Other scripts:

| Command | What it does |
|---|---|
| `npm run build && npm start` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run preview:build` | Builds the whole app as one self-contained HTML file (`dist-preview/index.html`) in demo mode, with hash routing. This is the build behind the live preview. |

## Going live (step by step)

1. **Supabase:** create a project. Run `supabase/setup.sql` in the SQL editor (migrations 0001–0009 in order; existing databases run only the newer files, e.g. `0008_site_payments.sql`, `0009_paystack.sql`). It creates every table, the RLS policies, the plan-limit triggers, the atomic AI-credit function and the `media` storage bucket. Under Auth → URL configuration, add `https://YOUR_APP/auth/callback`.
2. **Keys:** fill in `.env.local` (see `.env.example`). Setting `NEXT_PUBLIC_SUPABASE_URL` + `ANON_KEY` switches the app from demo to live mode.
3. **Claude:** set `ANTHROPIC_API_KEY`. The model defaults to `claude-sonnet-5-5`; override it with `ANTHROPIC_MODEL`.
4. **Stripe:** create 3 recurring prices (Starter / Pro / Business) and set the `STRIPE_PRICE_*` variables. Add a webhook pointing at `/api/billing/stripe/webhook` with the events `checkout.session.completed`, `customer.subscription.updated` and `customer.subscription.deleted`.
5. **PayFast:** set the merchant ID, key and passphrase. Use `PAYFAST_SANDBOX=1` while testing. The ITN URL `/api/billing/payfast/itn` is sent with each checkout; it checks the signature, validates with PayFast's server and checks the amount.
6. **Deploy (Vercel recommended):**
   - Add the domains `app.ewdmarketing.co.za` and wildcard `*.ewdmarketing.co.za`, plus the DNS record `*.ewdmarketing.co.za CNAME cname.vercel-dns.com`.
   - Set `VERCEL_TOKEN`, `VERCEL_PROJECT_ID` (and `VERCEL_TEAM_ID` if needed). Customer domains are then added to the project automatically and SSL is issued once DNS verifies.

## Template library

The library holds **54 art-directed templates** across 18 categories, with 3 or more per category. Each template has its own:

- type pairing (34 different heading fonts)
- palette and imagery
- navigation and hero style
- section composition and motion
- business tools: bookings, store, events, menus, listings, courses

Templates are real, editable sites, not screenshots.

- **Format.** A template is plain JSON (`TemplateDef` in `src/core/templates/types.ts`): theme, global styles, pages and blocks, products, posts, and business data.
  - Tokens such as `{{name}}`, `{{location}}` and `{{date:+30:18:00}}` are filled in when a template is used.
  - `art:<kind>:<seed>` image references render as illustrations in the template's own palette.
- **Built-in templates** live in `src/core/templates/catalog/*.ts`. They are written with small helpers that output that same JSON.
- **Marketplace** (`/templates`):
  - category navigation, search, style, feature and free/premium filters, sorting
  - Featured, Popular and Recently added rows
  - live thumbnails, and full-screen previews with desktop, tablet and mobile views and page switching
- **Use a template** (`/new/<id>`):
  - creates a new editable site with every page, section, product, booking service, event and collection
  - the template itself is never modified
  - works for guests, no account needed
  - an optional AI brief adapts the copy while keeping the design
- **Premium templates** are free to use and edit. Publishing one needs Starter or higher. This is shown clearly up front, and nobody is charged automatically.
- **Template manager** (`/admin/templates`, administrators only):
  - edit details: name, description, category, industries, styles, features, Premium, Featured
  - publish or unpublish
  - **Edit design** opens a working copy in the visual editor; **Save as template** writes it back
  - create a template from any site
  - duplicate, hide or restore built-ins, delete custom templates
  - JSON import and export

  Everything is stored in the `templates` table, so the library changes without a deploy.
- **Make an administrator:** `update public.profiles set is_admin = true where email = 'you@example.com';`. In demo mode the demo account is an administrator.
- **Validation:** `validateTemplate()` checks links, fonts, categories and business data before anything is published.
- **Adding more templates:** add a file under `catalog/` (or use the manager), run `npm run typecheck`, and the template appears in the marketplace.

## Build first, sign up later (guest mode)

Visitors can describe, generate, edit, add pages, upload images and preview on every device **without an account**.

- **How guests work:** in production each visitor gets a Supabase *anonymous user* (`signInAnonymously`), so guest projects are protected by the same row-level security as real accounts. Nobody else can read them. In demo mode a guest lives in this browser's storage.
- **Enable it:** Supabase → Authentication → Sign In / Providers → turn on **Allow anonymous sign-ins**. Turn on CAPTCHA (Turnstile or hCaptcha) under Attack Protection so bots can't mass-create guests.
- **Guest limits** (`GUEST_LIMITS` in `src/core/plans.ts` and the `guest` row in `plan_limits`): 1 site, 6 pages, 25 AI credits, 25 MB media. Guests can't publish, connect domains, invite a team or buy a plan.
- **Retention:** guest projects are kept for 30 days of inactivity. The cron job then removes them via `stale_guests()`.
- **When an account is needed:** saving permanently, publishing, domains, team, billing and the form inbox. Hitting one of these opens the sign-up modal, and the action resumes after sign-up.
- **Transfer:**
  - Signing up upgrades the anonymous user in place: same id, so nothing moves and nothing is lost.
  - Signing in to an existing account sends the guest's token to `/api/guest/claim`. The server verifies the token is an anonymous user, moves its sites, media and components to the signed-in account, then deletes the guest.
- **Social sign-in:** set `NEXT_PUBLIC_AUTH_PROVIDERS=google,github` (or any Supabase provider) and configure each one in Supabase Auth. Buttons appear automatically.
- **Free publishing:** Free accounts publish 1 site to `name.ewdmarketing.co.za` with HTTPS. The site is fully indexable and shows a slim EWD bar at the top. Any paid plan removes the bar and unlocks custom domains.
- **DNS:** point a wildcard `*.ewdmarketing.co.za` record at Vercel and add the wildcard domain to the project. Vercel issues the SSL certificates.

## Business platform

| Area | What works | Where |
|---|---|---|
| **AI art direction** | Six design directions (luxury, editorial, bold, minimal, warm, tech) set type pairing, palette, rhythm, motion and layout variants. The assistant handles requests like “redesign my homepage”, “make it more luxurious”, “improve typography & spacing”, “add an animated hero” and “optimise for mobile”. Content and ids are always preserved. | `src/core/design.ts`, `ai-local.ts`, `ai-prompts.ts` |
| **Editor** | Design library (22 pre-styled sections) and 30 block types: bento, marquee, countdown, booking, events, collections, courses, member login, newsletter, search. Per-section motion (entrance + stagger), background colour/image/video + overlay, pixel padding, width, dividers, anchors and CSS classes. Global styles (type scale, spacing, button style), scoped custom CSS and live-site custom JS (Pro). Accessibility & SEO audit with auto-fix, members-only pages, blog categories/tags/authors/scheduling, and JSON backup/restore. | `src/editor/*` |
| **Store** | Categories, variants (own price + stock), stock tracking, compare-at prices, digital products (private file links delivered after payment), subscription items (first period charged), discount codes, gift cards, shipping & collection methods, VAT inclusive/exclusive, checkout, orders with status workflow, abandoned-cart capture + recovery, sales reports and CSV export. | Hub → Store / Orders |
| **Bookings** | Appointments with staff & working hours, fixed-schedule classes with capacity, restaurant tables, hotel rooms per night. Includes live availability, deposits, confirmation emails, 24h email/SMS reminders and self-service reschedule/cancel within your rules. | Hub → Bookings, `booking` block |
| **CRM** | Contacts are created automatically from forms, orders, bookings, RSVPs, sign-ups and members. Each has tags, notes, an activity timeline and loyalty points (Bronze/Silver/Gold). Also: sales pipeline (drag between stages), quotes → invoices with VAT, payment tracking, and email/SMS to a single contact. | Hub → Customers & CRM |
| **Marketing** | Email campaigns to opted-in segments (POPIA-friendly) and a no-code automation builder: triggers (contact, form, tag, order paid, cart abandoned, booking, RSVP, member) plus steps (email, SMS, wait, tag, deal, points, notify). Also a message log, social profiles with share links, and marketing analytics. | Hub → Marketing |
| **Events / CMS / Learning** | Events with ticket types, RSVPs, attendee list and check-in. Collections (properties, menus, projects, team…) with filters and item enquiries. Courses with lessons and per-member progress. Members-only content is stripped from the public snapshot and served only to signed-in members. | Hub → Events / Content / Courses & members |
| **Team** | Admin / editor / staff / viewer roles, enforced with Postgres RLS (`site_role_ok`). | Dashboard → Team |
| **SEO** | Adds JSON-LD structured data (LocalBusiness/Store, Product, Event, FAQPage, BlogPosting) to published pages. | `src/core/seo.ts` |

One engine (`src/core/biz/engine.ts`) implements every visitor action — checkout, bookings, RSVP, newsletter, members, automations. In production it runs on the server (`/api/site/action`, `/api/biz`, `/api/cron`) with Supabase, Resend, Twilio/BulkSMS and Stripe/PayFast. In demo mode the same code runs in the browser: emails and SMS go to the message log instead of being sent, and a “Simulate payment” button stands in for the payment provider.

## Architecture

```
app/                     Next.js routes (thin wrappers) + API routes
  api/ai/{generate,edit}   Claude → validated JSON (zod) → editable site / edit ops
  api/publish              snapshots site → published_sites (service role)
  api/domains[/verify]     custom domains: TXT ownership + CNAME/A routing + Vercel SSL
  api/forms/submit         public form endpoint (rate-limited, honeypot)
  api/analytics/*          cookie-less page views (daily-rotating hash)
  api/billing/*            Stripe checkout/portal/webhook, PayFast checkout/ITN
  api/store/checkout       server-priced Stripe Checkout for site products
  s/[slug]/[[...path]]     SSR published sites (+ sitemap.xml, robots.txt)
middleware.ts            {slug}.ewdmarketing.co.za and custom domains → /s/…, session refresh, route guard
src/core/                framework-free domain model: types, block registry, templates,
                         AI prompts/spec, edit ops (applyOps), plans
src/data/                Repo interface → supabase-repo (live) | local-repo (demo)
src/render/              SiteRenderer: one renderer for editor, preview and live sites
                         (container queries = true responsive in device frames)
src/editor/              zustand store (undo/redo), canvas (dnd-kit), inspector, sidebar
                         panels, AI panel, media picker, publish & version dialogs
src/screens/             all screens (shared by Next.js and the preview build)
src/three/FlowWave.tsx   Three.js hero scene
supabase/migrations/     schema + RLS
preview/                 Vite single-file hash-routed preview build
```

### How the AI stays safe for your content
- **Generation:** Claude returns a JSON *spec* made of the same block types the editor uses. The spec is validated with zod and turned into normal editable blocks. Images become replaceable artwork tokens. Nothing is ever a screenshot or locked HTML.
- **Editing:** Claude receives a compact outline with stable IDs and returns a list of **operations** (`update_props`, `insert_block`, `update_theme`…). Only blocks named in an operation are touched. Operations that point at IDs which don't exist are dropped on the server. Each AI edit is one undo step and is saved as a version.

### Security & tenant isolation
- Every table uses RLS. Users can only read and write rows they own. Published snapshots are the only data visible to the public.
- Plan limits (sites, pages per site) are enforced by a **database trigger**. AI credits are charged by a `security definer` function that only the service role can call.
- The service-role key is used only in server routes. Store prices come from the published snapshot, never from the browser.
- Custom code and the custom-code block are removed at publish time for plans that don't include them. Custom-code blocks run in sandboxed iframes.

## Plans (edit `src/core/plans.ts` + `plan_limits` table)

| | Free | Starter | Pro | Business |
|---|---|---|---|---|
| Price (ZAR/mo) | 0 | 149 | 349 | 899 |
| Sites | 1 | 3 | 10 | 50 |
| AI credits / mo | 15 | 150 | 600 | 3 000 |
| Custom domains | 0 | 1 | 10 | 50 |

AI cost: generating a site = 10 credits; each edit = 1 credit.

## Flow Wave scene

`src/three/FlowWave.tsx` has an **original** flow-wave shader, because the Flow Wave scene you mentioned wasn't included in the brief. To use your own, replace `FLOW_WAVE_SETTINGS`, `VERTEX_SHADER` and `FRAGMENT_SHADER` in that file. The responsive sizing, DPR cap, pause-when-offscreen behaviour and `prefers-reduced-motion` fallback (a single still frame) all keep working.

## What needs configuring for production

| Feature | Needs |
|---|---|
| Accounts, data, publishing | Supabase keys + migrations 0001–0009; enable Anonymous sign-ins; set `is_admin` for template managers |
| AI generation/editing | `ANTHROPIC_API_KEY` |
| Emails (receipts, confirmations, campaigns, automations) | `RESEND_API_KEY`, `EMAIL_FROM` |
| SMS reminders/steps | Twilio or BulkSMS keys |
| Card payments for orders/deposits/tickets | `STRIPE_SECRET_KEY` (+ webhook) or PayFast merchant keys |
| Scheduled automations, cart recovery, reminders | `CRON_SECRET` + Vercel Cron (`vercel.json`) |
| Custom domains + SSL | Wildcard DNS + `VERCEL_TOKEN` |
| Member sessions | `MEMBER_SESSION_SECRET` |

## Known limits / next steps
- **Payouts:** shop, deposit and ticket payments go to the platform's own Stripe/PayFast account. Paying out to individual merchants needs Stripe Connect or per-site PayFast credentials.
- **Subscription products** charge the first period at checkout. Automatic renewals need Stripe Billing.
- **Layout:** the editor is section-based, with precise spacing, width and alignment controls. Free x/y positioning of individual elements is not implemented.
- **Agency client portals** are built from members-only pages plus collections. Real-time file sharing between clients and agency staff isn't built yet.
- **Restaurants:** online ordering uses the store (menu items as products). Delivery dispatch/tracking isn't included.
- **Email:** campaign open and click tracking isn't implemented yet.
- The rate limiter keeps counts in memory per instance. Use Upstash/Redis for multi-region deployments.
