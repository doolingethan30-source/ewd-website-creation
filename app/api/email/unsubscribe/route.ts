import { unsubscribe, verifyUnsubscribe } from '@/server/onboarding';

export const runtime = 'nodejs';

const page = (title: string, body: string) => new Response(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0A0D0C;font-family:Inter,Segoe UI,Arial,sans-serif;color:#fff;padding:24px"><div style="max-width:440px;text-align:center"><div style="color:#39FF7A;font-weight:700;letter-spacing:.04em;font-size:13px">EWD WEBSITE CREATION</div><h1 style="font-size:26px;margin:14px 0 8px">${title}</h1><p style="color:#c9cfcc;line-height:1.6">${body}</p><p><a href="/dashboard" style="color:#39FF7A">Back to EWD</a></p></div></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8' } });

/** One-click unsubscribe from EWD tip emails (account and payment emails still arrive). */
export async function GET(req: Request) {
  const id = verifyUnsubscribe(new URL(req.url).searchParams.get('t') ?? '');
  if (!id) return page('Link not valid', 'This unsubscribe link is invalid or incomplete. Reply to any EWD email and we’ll remove you by hand.');
  const ok = await unsubscribe(id);
  return ok ? page('You’re unsubscribed', 'You won’t get any more tip emails from EWD. Important account and payment emails will still reach you.') : page('Something went wrong', 'Please try again in a minute, or reply to any EWD email and we’ll remove you by hand.');
}
