/**
 * Welcome / onboarding emails for new EWD customers. Each email is sent at most once,
 * only while it's still useful (e.g. the "publish" nudge is skipped if the site is already live).
 */
export type OnboardingStep = 'welcome' | 'publish' | 'domain' | 'help';

export interface OnboardingState {
  createdAt: string;
  sent: OnboardingStep[];
  optOut: boolean;
  sites: number;
  published: number;
  plan: string;
}

const DAY = 864e5;

/** The next email this customer should get right now, or null. */
export function nextOnboardingStep(s: OnboardingState, now = Date.now()): OnboardingStep | null {
  const age = now - new Date(s.createdAt).getTime();
  if (age < 0 || age > 21 * DAY) return null; // only for customers who joined in the last 3 weeks
  const has = (x: OnboardingStep) => s.sent.includes(x);
  if (!has('welcome')) return age < 2 * DAY ? 'welcome' : null;
  if (s.optOut) return null; // the welcome email is a service message; the tips that follow can be switched off
  if (!has('publish') && age >= 2 * DAY && s.sites > 0 && s.published === 0) return 'publish';
  if (!has('help') && age >= 4 * DAY && s.sites === 0) return 'help';
  if (!has('domain') && age >= 5 * DAY && s.published > 0 && s.plan === 'free') return 'domain';
  return null;
}

export interface OnboardingEmail { subject: string; text: string; html: string }

const shell = (title: string, paras: string[], cta: { label: string; url: string }, unsub?: string) => `<!doctype html><html><body style="margin:0;background:#0A0D0C;padding:32px 16px;font-family:Inter,Segoe UI,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" style="max-width:560px;background:#121615;border:1px solid #232a27;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td style="padding:32px">
<div style="font-size:14px;font-weight:700;color:#39FF7A;letter-spacing:.04em">EWD WEBSITE CREATION</div>
<h1 style="margin:16px 0 12px;font-size:24px;line-height:1.25;color:#ffffff">${title}</h1>
${paras.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#c9cfcc">${p}</p>`).join('')}
<p style="margin:24px 0 8px"><a href="${cta.url}" style="display:inline-block;background:#39FF7A;color:#0A0D0C;font-weight:700;font-size:15px;text-decoration:none;padding:12px 22px;border-radius:999px">${cta.label}</a></p>
<p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#8C9592">Questions? Just reply to this email — a real person reads every reply.<br>— Ethan, EWD Website Creation</p>
</td></tr></table>
${unsub ? `<p style="margin:16px 0 0;font-size:12px;color:#6b7470">Don’t want tips from EWD? <a href="${unsub}" style="color:#8C9592">Unsubscribe</a></p>` : ''}
</td></tr></table></body></html>`;

const strip = (s: string) => s.replace(/<[^>]+>/g, '');

export function onboardingEmail(step: OnboardingStep, o: { name: string; appUrl: string; unsubscribeUrl: string }): OnboardingEmail {
  const hi = o.name ? `Hi ${o.name.split(' ')[0]},` : 'Hi there,';
  const help = `${o.appUrl}/help`;
  const mk = (subject: string, title: string, paras: string[], cta: { label: string; url: string }, tips = true): OnboardingEmail => ({
    subject,
    html: shell(title, [hi, ...paras], cta, tips ? o.unsubscribeUrl : undefined),
    text: [hi, '', ...paras.map(strip).flatMap((p) => [p, '']), `${cta.label}: ${cta.url}`, '', 'Questions? Just reply to this email.', '— Ethan, EWD Website Creation', ...(tips ? ['', `Unsubscribe from tips: ${o.unsubscribeUrl}`] : [])].join('\n'),
  });
  switch (step) {
    case 'welcome':
      return mk('Welcome to EWD — your website is 10 minutes away', 'Welcome to EWD 👋', [
        'Thanks for joining EWD Website Creation. Here’s the quickest way to get your business online:',
        '<b>1.</b> Describe your business in one sentence, or pick a template.<br><b>2.</b> Change the words, photos and colours — click anything to edit it.<br><b>3.</b> Press <b>Publish</b>. Your site goes live for free on your own ewdmarketing.co.za address.',
        `Stuck anywhere? The <a href="${help}" style="color:#39FF7A">help centre</a> has short step-by-step guides.`,
      ], { label: 'Build my website', url: `${o.appUrl}/new` }, false);
    case 'publish':
      return mk('Your website is one click from going live', 'You’re almost there', [
        'Your website is saved, but it isn’t live yet — so nobody can find it.',
        'Open it, check your details (phone, email, address) and press <b>Publish</b>. It’s free, takes seconds, and you can keep changing things afterwards.',
      ], { label: 'Open my website', url: `${o.appUrl}/dashboard` });
    case 'help':
      return mk('Need a hand getting started?', 'Can we help?', [
        'You created your EWD account a few days ago but haven’t built a website yet.',
        'The fastest way: type something like <i>“A hair salon in Kimberley with online bookings”</i> and EWD builds a complete website for you to edit. Or reply to this email and tell me what your business does — I’ll point you in the right direction.',
      ], { label: 'Build my website', url: `${o.appUrl}/new` });
    case 'domain':
      return mk('Make your website look even more professional', 'Your site is live 🎉 What’s next?', [
        'Congratulations on going live! Two things make a big difference for customers:',
        '<b>Your own domain</b> — like <i>yourbusiness.co.za</i> instead of an ewdmarketing.co.za address. Our step-by-step wizard connects it for you.<br><b>No EWD banner</b> — paid plans remove it and add more AI credits, online bookings and a shop.',
        'Paid plans start at R299/month, and new accounts get 50% off their first payment in their first 48 hours.',
      ], { label: 'See plans', url: `${o.appUrl}/dashboard/billing` });
  }
}
