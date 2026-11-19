# Launch guide — EWD Website Creation on ewdmarketing.co.za

**Result**
- `ewdmarketing.co.za` and `www` — your agency site, unchanged, still on GoDaddy cPanel.
- `app.ewdmarketing.co.za` — the EWD platform (dashboard, editor, sign-up, billing).
- `anything.ewdmarketing.co.za` — your customers' free websites (e.g. `kopje-goods.ewdmarketing.co.za`), with HTTPS.
- Customers on paid plans can connect their own domains.

Time: about 2 hours, mostly waiting for DNS. Do the steps in order.

---

## 1. Supabase — a NEW project (15 min)
Use a fresh project just for EWD (don't reuse ChurchServe/EquityFlow — table names would clash).
1. supabase.com → **New project** → name `ewd-website-creation`, region **West EU (London)** or closest, strong DB password.
2. **SQL Editor → New query** → paste all of `supabase/setup.sql` → **Run**. It should finish with “Success”.
3. **Authentication → URL Configuration**
   - Site URL: `https://app.ewdmarketing.co.za`
   - Redirect URLs: `https://app.ewdmarketing.co.za/auth/callback`
4. **Authentication → Sign In / Providers** → turn on **Allow anonymous sign-ins** (this powers “build first, sign up later”). Leave **CAPTCHA off** for now — the app doesn't send CAPTCHA tokens yet, so turning it on blocks all sign-ins. (Planned: Turnstile support.)
5. **Project Settings → API** → copy the Project URL, `anon` key and `service_role` key into `ewd-vercel-environment.txt`.

## 2. Code on GitHub (5 min)
Create an empty **private** repo, e.g. `doolingethan30-source/ewd-website-creation`, and tell Claude its name — Claude can push the code for you. (Or upload the project yourself; skip `node_modules`.)

## 3. Vercel (15 min)
1. vercel.com → sign in with GitHub → **Add New → Project** → import `ewd-website-creation`. Framework: Next.js (auto).
2. Before deploying, open **Environment Variables** and add every line from `ewd-vercel-environment.txt`.
3. **Deploy**. When it’s done you get a `*.vercel.app` link — open it to check it loads.
4. Plan: switch the team to **Pro**. The free Hobby plan is for non-commercial use and only runs crons daily; EWD’s automations, cart recovery and reminders run every 15 minutes.
5. **Settings → General** → copy the Project ID (and Team ID) into the env vars; **Account Settings → Tokens** → create a token → `EWD_VERCEL_TOKEN`. Redeploy.

## 4. Domains in Vercel (5 min)
Project → **Settings → Domains** → add:
1. `app.ewdmarketing.co.za`
2. `*.ewdmarketing.co.za`
Vercel will show the DNS records it wants. Then on your team’s **Domains** page → `ewdmarketing.co.za` → **Enable Vercel DNS** (keep your GoDaddy nameservers — don't change them).

## 5. GoDaddy DNS (10 min + waiting)
GoDaddy → My Products → `ewdmarketing.co.za` → **DNS** → **Add New Record**. Leave the existing `@`, `www` and email records exactly as they are.

| Type | Name | Value | Why |
|---|---|---|---|
| CNAME | `app` | the value Vercel shows (usually `cname.vercel-dns.com`) | the platform |
| CNAME | `*` | `cname.vercel-dns-0.com` (or what Vercel shows) | customer websites |
| NS | `_acme-challenge` | `ns1.vercel-dns.com` | lets Vercel issue the wildcard HTTPS certificate |
| NS | `_acme-challenge` | `ns2.vercel-dns.com` | (second nameserver) |

Wait until Vercel shows ✅ for both domains (10 min to a few hours). Check `https://app.ewdmarketing.co.za` opens with a padlock.

> Your agency site keeps working. One thing to watch: if GoDaddy ever renews the agency site's SSL using a DNS check, the `_acme-challenge` delegation can block it. cPanel AutoSSL normally checks over HTTP, so this is unlikely — just confirm the padlock on ewdmarketing.co.za after its next renewal.

## 6. PayFast (15 min)
1. In PayFast set a **passphrase** (Settings → Developer settings) and put it in `PAYFAST_PASSPHRASE`.
2. Keep `PAYFAST_SANDBOX=1` with your **sandbox** merchant ID/key first.
3. Test: sign up on `app.ewdmarketing.co.za`, choose a paid plan, pay with the sandbox card. Your plan should upgrade within a minute (PayFast calls `/api/billing/payfast/itn`).
4. Then replace with live merchant ID/key, set `PAYFAST_SANDBOX=0`, redeploy.

## 7. Email with Resend (15 min, recommended)
resend.com → **Domains → Add** `send.ewdmarketing.co.za` → add the records Resend lists in GoDaddy DNS (they go on the `send` subdomain, so your existing email is untouched) → Verify. Put the API key in `RESEND_API_KEY`. Optional: Supabase → Authentication → SMTP → use Resend so sign-up emails come from your domain.

## 8. Make yourself admin (1 min)
Sign up on `app.ewdmarketing.co.za` with your email, then in Supabase SQL Editor:
```sql
update public.profiles set is_admin = true, plan = 'business' where email = 'YOUR-EMAIL';
```
You now see **Template manager**, and your account has all features.

## 9. Go-live checklist
- [ ] Build a site as a guest without signing up, then sign up — the site moves to the account.
- [ ] Publish it → opens at `yourslug.ewdmarketing.co.za` with HTTPS.
- [ ] Contact form → appears in Form inbox and CRM; email arrives (if Resend set).
- [ ] Paid plan in sandbox upgrades the account.
- [ ] AI: generate a site from a prompt (uses your Anthropic credit).
- [ ] Cron: Vercel → Project → **Cron Jobs** shows `/api/cron` succeeding.
- [ ] Switch PayFast to live.

## Before customers sell products or take deposits
Right now, payments on customers' websites (store, booking deposits, tickets) go through **your** PayFast account. That's fine for your own sites and testing, but customers must be paid into their own accounts. Next build step: **“Connect your PayFast”** per site (their merchant ID/key/passphrase stored server-side), so money goes straight to each business. Until then, keep paid store/booking checkout for your own or trusted sites.
