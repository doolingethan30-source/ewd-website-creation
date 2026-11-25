'use client';
import type { ReactNode } from 'react';
import { Link } from '@/lib/nav';
import { MarketingFooter, MarketingNav } from './marketing-chrome';

/** Business details used on the legal pages. Update these if anything changes. */
export const LEGAL = {
  company: 'EWD Digital Marketing Services',
  product: 'EWD Website Creation',
  owner: 'Ethan Dooling',
  location: 'Kimberley, Northern Cape, South Africa',
  email: 'hello@ewdmarketing.co.za',
  updated: '25 November 2026',
};

function Page({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <div className="lg-ambient min-h-screen text-ink">
      <MarketingNav />
      <main className="mx-auto max-w-[760px] px-5 pb-24 pt-32 sm:px-8">
        <h1 className="t-display text-[40px] leading-tight sm:text-[52px]">{title}</h1>
        <p className="mt-3 text-sm text-ink-faint dark:text-stealth-400">Last updated {LEGAL.updated}</p>
        <div className="mt-6 text-[16px] leading-relaxed text-ink-muted dark:text-stealth-300">{intro}</div>
        <div className="legal mt-10 space-y-9 text-[15.5px] leading-relaxed text-ink-muted dark:text-stealth-300 [&_h2]:mb-3 [&_h2]:text-[20px] [&_h2]:font-semibold [&_h2]:text-ink dark:[&_h2]:text-white [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_a]:underline [&_a]:underline-offset-2">{children}</div>
      </main>
      <MarketingFooter />
    </div>
  );
}

const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;

export function TermsScreen() {
  return (
    <Page title="Terms of Service" intro={<>These terms govern your use of {LEGAL.product} (“EWD”, “we”, “us”), a website builder operated by {LEGAL.company} in {LEGAL.location}. By creating an account or using EWD you agree to them. If you don’t agree, please don’t use the service.</>}>
      <section><h2>1. Your account</h2><ul>
        <li>You must give accurate details and keep your password safe. You are responsible for everything done through your account, including by team members you invite.</li>
        <li>You must be at least 18, or have a parent or guardian’s permission, and be able to enter into a binding agreement.</li>
        <li>Guest projects (built without an account) are deleted after 30 days of inactivity unless you create an account.</li>
      </ul></section>
      <section><h2>2. Plans, billing and cancellation</h2><ul>
        <li>The Free plan costs nothing. Paid plans (Starter, Pro, Business) are billed in South African rand, monthly or yearly, through PayFast. Current prices are on our <Link href="/pricing">pricing page</Link>.</li>
        <li>Paid plans renew automatically at the end of each billing period until you cancel. You can cancel at any time; you keep your paid features until the end of the period you’ve paid for, after which your account returns to the Free plan.</li>
        <li>We don’t charge you without you choosing a plan. Payments already made are not refundable, except where South African law (including the Consumer Protection Act) gives you a right to a refund.</li>
        <li>If we change prices, we’ll tell you by email at least 30 days before the change affects your next payment.</li>
        <li>AI credits reset every month and do not carry over. Fair-use limits for each plan are shown in your dashboard.</li>
      </ul></section>
      <section><h2>3. Your content and your websites</h2><ul>
        <li>You own the content you create or upload — text, images, products and data. You give us permission to host, copy and display it only so we can run your website and the service.</li>
        <li>You are responsible for your websites and what they say, including prices, claims, reviews and the legal pages your own business needs (for example your privacy policy and refund terms).</li>
        <li>Templates come with sample text, figures, reviews and logos. They are examples only: replace them with your own true information before publishing.</li>
        <li>AI-generated text and designs can contain mistakes. Check everything before you publish it.</li>
      </ul></section>
      <section><h2>4. Payments on your website</h2>
        <p>If your website sells products, takes booking deposits or sells tickets, payments go straight to your own PayFast account. EWD is not a party to those sales and never holds your customers’ money. You are responsible for delivering what you sell, refunds to your customers, and any taxes due.</p>
      </section>
      <section><h2>5. Acceptable use</h2><p>You may not use EWD to:</p><ul>
        <li>break any law, or publish content that is fraudulent, defamatory, hateful, sexually explicit, or that infringes someone else’s rights (including trademarks and copyright);</li>
        <li>impersonate another person or business, run phishing or scam pages, or collect people’s details without their permission;</li>
        <li>send spam, distribute malware, or try to break, overload or get around the security or limits of the service.</li>
      </ul><p>We may remove content or suspend accounts that break these rules. Where reasonable, we’ll tell you first and give you a chance to fix the problem.</p></section>
      <section><h2>6. Domains</h2><p>You keep ownership of any domain you connect. You are responsible for paying your domain registrar and for the DNS changes needed to connect it. Free addresses on ewdmarketing.co.za remain ours and may not be transferred.</p></section>
      <section><h2>7. Availability and changes</h2><p>We work hard to keep EWD running and your sites online, but we can’t promise the service will always be uninterrupted or error-free. We may improve, change or remove features over time; if we remove something important on a paid plan, we’ll give you reasonable notice.</p></section>
      <section><h2>8. Liability</h2><p>To the extent allowed by law, EWD is provided “as is”, and we are not liable for indirect or consequential losses such as lost profits, revenue or data. Our total liability to you for any claim is limited to the amount you paid us in the 12 months before the claim. Nothing in these terms limits rights you have under the Consumer Protection Act that cannot legally be excluded.</p></section>
      <section><h2>9. Closing your account</h2><p>You can delete your account at any time in Settings — this permanently removes your websites and data. We may close accounts that seriously or repeatedly break these terms. Download any backups you need before deleting.</p></section>
      <section><h2>10. General</h2><p>These terms are governed by the laws of the Republic of South Africa. We may update them; if a change is significant we’ll notify you by email or in your dashboard before it takes effect. Questions? Contact us at {mail}.</p></section>
    </Page>
  );
}

export function PrivacyScreen() {
  return (
    <Page title="Privacy Policy" intro={<>This policy explains how {LEGAL.company} (“EWD”, “we”) collects and uses personal information when you use {LEGAL.product}, in line with South Africa’s Protection of Personal Information Act (POPIA). Our Information Officer is {LEGAL.owner}, reachable at {mail}.</>}>
      <section><h2>1. Information we collect</h2><ul>
        <li><b>Account details:</b> your name, email address and password (stored securely as a hash), your plan and billing status.</li>
        <li><b>Website content:</b> the text, images, products, bookings and other content you add to your websites.</li>
        <li><b>Payment information:</b> payments are processed by PayFast. We receive confirmation of payment and a subscription reference — we never see or store your card details.</li>
        <li><b>Usage information:</b> technical data needed to run and secure the service, such as log entries and the AI features you use.</li>
      </ul></section>
      <section><h2>2. Visitors to websites built with EWD</h2>
        <p>When people visit a website built on EWD, the website owner is responsible for that visitor information and we process it on their behalf (we are their “operator” under POPIA). This includes contact-form messages, orders, bookings and newsletter sign-ups sent to the site owner. Our visitor statistics are privacy-friendly: no tracking cookies are used and IP addresses are not stored — visits are counted with an anonymous code that changes every day. Website owners can add their own tools (for example Google Analytics); their own privacy policy then applies.</p>
      </section>
      <section><h2>3. How we use information</h2><ul>
        <li>to create and run your account and websites, and to provide the features you choose;</li>
        <li>to process subscriptions and send receipts and important service messages;</li>
        <li>to generate content with AI when you ask us to;</li>
        <li>to keep the service secure, prevent abuse and fix problems;</li>
        <li>to comply with the law.</li>
      </ul><p>We do not sell your personal information, and we only send marketing emails if you’ve agreed to receive them (you can unsubscribe at any time).</p></section>
      <section><h2>4. Service providers</h2><p>We share information only with trusted providers who help us run EWD, under agreements that require them to protect it:</p><ul>
        <li><b>Supabase</b> — database, login and file storage</li>
        <li><b>Vercel</b> — website hosting</li>
        <li><b>Anthropic</b> — AI content generation (only the text you send to the AI)</li>
        <li><b>PayFast</b> — payments</li>
        <li><b>Resend</b> and, where used, an SMS provider — sending emails and messages</li>
      </ul><p>Some of these providers store data on servers outside South Africa. Where that happens we rely on providers that offer protection comparable to POPIA, as the Act requires.</p></section>
      <section><h2>5. How long we keep it</h2><p>We keep your information while your account is active. Guest projects are deleted after 30 days of inactivity. When you delete your account, your websites and personal information are deleted from our systems, except records we must keep by law (such as invoices), which we keep for the period the law requires.</p></section>
      <section><h2>6. Security</h2><p>We protect your information with encryption in transit, access controls, hashed passwords and encrypted storage of sensitive settings such as payment credentials. No system is perfectly secure; if a breach affects your information, we will notify you and the Information Regulator as POPIA requires.</p></section>
      <section><h2>7. Your rights</h2><p>You can ask us to tell you what information we hold about you, correct it, delete it, or object to how we use it. Most of this you can do yourself in your dashboard; otherwise email {mail}. If you’re not satisfied with our response, you may complain to the Information Regulator of South Africa (inforegulator.org.za).</p></section>
      <section><h2>8. Cookies</h2><p>EWD uses the cookies and browser storage needed to keep you signed in and remember your preferences. On the EWD app and our own marketing pages (never on the websites our customers publish), we also ask whether you allow advertising cookies from Meta (Facebook and Instagram) and Google. If you say yes, they tell us which of our ads led to a visit, a sign-up or a purchase, including the plan and amount. We never send them your name, email, password or anything you build. If you say no, these cookies are not loaded. To change your choice, clear this site’s data in your browser and you will be asked again.</p></section>
      <section><h2>9. Changes</h2><p>We may update this policy. If the changes are significant we’ll let you know by email or in your dashboard. Questions about privacy? Contact {mail}.</p></section>
    </Page>
  );
}
