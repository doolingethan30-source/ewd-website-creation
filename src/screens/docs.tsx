'use client';
import { Check, Circle } from 'lucide-react';
import type { ReactNode } from 'react';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { Badge } from '@/ui/kit';
import { MarketingFooter, MarketingNav } from './marketing-chrome';

const ENV: [string, string, string][] = [
  ['NEXT_PUBLIC_SUPABASE_URL', 'Supabase → Project settings → API', 'Switches the app from demo mode to live mode'],
  ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'Supabase → Project settings → API', 'Public key; safe in the browser (RLS protects data)'],
  ['SUPABASE_SERVICE_ROLE_KEY', 'Supabase → Project settings → API', 'Server only — publishing, forms, webhooks'],
  ['ANTHROPIC_API_KEY', 'console.anthropic.com', 'Claude for site generation & AI editing'],
  ['ANTHROPIC_MODEL', 'optional', 'Defaults to claude-sonnet-5-5'],
  ['NEXT_PUBLIC_ROOT_DOMAIN', 'your domain', 'e.g. ewdmarketing.co.za — sites live at slug.ewdmarketing.co.za'],
  ['NEXT_PUBLIC_APP_URL', 'your domain', 'e.g. https://app.ewdmarketing.co.za'],
  ['STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET', 'dashboard.stripe.com', 'Card subscriptions + store checkout'],
  ['STRIPE_PRICE_STARTER / _PRO / _BUSINESS', 'Stripe → Products', 'Recurring price IDs for each plan'],
  ['PAYFAST_MERCHANT_ID / _KEY / _PASSPHRASE', 'payfast.co.za → Settings', 'ZAR subscriptions; set PAYFAST_SANDBOX=1 to test'],
  ['PAYSTACK_SECRET_KEY', 'paystack.com → Settings → API Keys & Webhooks', 'ZAR subscriptions via Paystack; webhook URL: /api/billing/paystack/webhook'],
  ['NEXT_PUBLIC_BILLING_PROVIDER', 'paystack or payfast', 'Which provider takes payment for EWD plans (default payfast)'],
  ['EWD_VERCEL_TOKEN / EWD_VERCEL_PROJECT_ID / EWD_VERCEL_TEAM_ID', 'vercel.com → Settings → Tokens', 'Adds custom domains & provisions SSL automatically'],
  ['RESEND_API_KEY / EMAIL_FROM', 'resend.com → API keys', 'Sends receipts, booking confirmations, campaigns & automations'],
  ['TWILIO_* or BULKSMS_TOKEN_*', 'twilio.com or bulksms.com', 'SMS booking reminders and SMS automation steps'],
  ['MEMBER_SESSION_SECRET', 'any long random string', 'Signs site-member sessions and encrypts each site’s PayFast details — set once, never change'],
  ['CRON_SECRET', 'any long random string', 'Protects /api/cron (automation waits, cart recovery, reminders)'],
];

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="relative border-l border-line pb-10 pl-8 last:pb-0 dark:border-line-dark">
      <span className="absolute -left-4 top-0 flex h-8 w-8 items-center justify-center rounded-full bg-denim text-sm font-semibold text-white dark:bg-salt dark:text-denim">{n}</span>
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="prose-sm mt-2 space-y-2 text-[15px] text-ink-soft dark:text-denim-100">{children}</div>
    </div>
  );
}
const Code = ({ children }: { children: string }) => <pre className="overflow-x-auto rounded-xl bg-denim-950 p-4 font-mono text-xs leading-relaxed text-salt">{children}</pre>;

export function SetupDocsScreen() {
  const status = [
    ['Database, auth & storage (Supabase)', repo.mode === 'supabase'],
    ['Static preview build', env.staticPreview],
  ] as const;
  return (
    <div className="min-h-screen bg-salt text-ink dark:bg-denim-950 dark:text-salt">
      <MarketingNav />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-32">
        <Badge tone="accent">Setup guide</Badge>
        <h1 className="mt-4 t-display text-[52px] leading-[1.03]">Run EWD locally & go live</h1>
        <p className="mt-4 text-lg text-ink-muted dark:text-denim-300">EWD runs in <b>demo mode</b> with no credentials (data in your browser, built-in AI engine). Add the keys below to switch on real accounts, Claude, publishing, domains and payments.</p>
        <div className="mt-6 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
          <div className="text-sm font-semibold">This environment</div>
          <ul className="mt-3 space-y-2 text-sm">{status.map(([l, ok]) => <li key={l} className="flex items-center gap-2">{ok ? <Check className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-denim-300" />}{l}<span className="text-ink-faint">— {ok ? 'on' : 'off'}</span></li>)}</ul>
        </div>
        <div className="mt-12">
          <Step n={1} title="Install & run">
            <p>Requires Node 20+.</p>
            <Code>{`npm install\ncp .env.example .env.local   # leave blank for demo mode\nnpm run dev                  # http://localhost:3000`}</Code>
          </Step>
          <Step n={2} title="Create the Supabase project">
            <p>Create a project at supabase.com, then paste all of <code>supabase/setup.sql</code> into the SQL editor and press Run (it contains migrations 0001–0009 in order). Existing databases only need the newer files, e.g. <code>0008_site_payments.sql</code> and <code>0009_paystack.sql</code>. It creates every table, row-level-security policy, plan-limit trigger and the public <code>media</code> storage bucket.</p>
            <p>To manage the <b>template library</b>, make yourself an administrator: <code>update public.profiles set is_admin = true where email = 'you@example.com';</code> then open <b>Template manager</b> in the dashboard.</p>
            <p>For <b>guest mode</b> (build first, sign up later) turn on <b>Authentication → Allow anonymous sign-ins</b> (leave CAPTCHA off until EWD adds Turnstile support — the app doesn't send CAPTCHA tokens yet). Guest projects are private, limited (1 site, 25 AI credits, 25 MB) and kept for 30 days. Add social sign-in by setting <code>NEXT_PUBLIC_AUTH_PROVIDERS=google,github</code> after configuring those providers in Supabase.</p>
            <p>In Authentication → URL configuration, add <code>{'{APP_URL}'}/auth/callback</code> as a redirect URL.</p>
          </Step>
          <Step n={3} title="Add your keys">
            <div className="overflow-x-auto rounded-xl border border-line bg-white dark:border-line-dark dark:bg-denim-900">
              <table className="w-full text-left text-xs"><thead className="bg-salt text-ink-faint dark:bg-denim-800"><tr><th className="px-3 py-2">Variable</th><th className="px-3 py-2">Where</th><th className="px-3 py-2">Purpose</th></tr></thead>
                <tbody>{ENV.map(([k, w, p]) => <tr key={k} className="border-t border-line dark:border-line-dark"><td className="px-3 py-2 font-mono">{k}</td><td className="px-3 py-2">{w}</td><td className="px-3 py-2">{p}</td></tr>)}</tbody></table>
            </div>
          </Step>
          <Step n={4} title="Payments">
            <p><b>Stripe:</b> create three recurring prices, set the price IDs, and point a webhook at <code>/api/billing/stripe/webhook</code> (events: checkout.session.completed, customer.subscription.updated, customer.subscription.deleted).</p>
            <p><b>PayFast:</b> set merchant ID/key/passphrase. The ITN (notify) URL <code>/api/billing/payfast/itn</code> is sent automatically with each checkout and is signature- and server-validated.</p>
          </Step>
          <Step n={5} title="Business tools: email, SMS & scheduled jobs">
            <p>Orders, bookings, RSVPs, campaigns and automations run on the server engine (<code>/api/site/action</code>, <code>/api/biz</code>). Without an email/SMS provider, messages are logged as “not configured” in each site’s Message log — nothing fails silently.</p>
            <p>Automation waits, abandoned-cart recovery and 24-hour booking reminders run from <code>/api/cron</code>. <code>vercel.json</code> schedules it every 15 minutes; set <code>CRON_SECRET</code> in Vercel.</p>
            <p>Shop orders, booking deposits and paid tickets use Stripe Checkout when <code>STRIPE_SECRET_KEY</code> is set, otherwise PayFast. Payments currently settle to the platform account; per-merchant payouts (Stripe Connect / per-site PayFast) are the next step for multi-merchant use.</p>
          </Step>
          <Step n={6} title="Deploy to Vercel with subdomains & custom domains">
            <Code>{`vercel deploy --prod\n# Domains: add  app.ewdmarketing.co.za  and  *.ewdmarketing.co.za  (wildcard)\n# DNS: *.ewdmarketing.co.za  CNAME  cname.vercel-dns.com`}</Code>
            <p>The middleware routes <code>{'{slug}'}.{env.rootDomain}</code> and any verified custom domain to the published site. With <code>VERCEL_TOKEN</code> set, connecting a domain registers it on your Vercel project, and SSL is issued automatically once DNS verifies.</p>
          </Step>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
