import 'server-only';

/** Optional: register custom domains on the Vercel project so SSL is issued automatically. */
const base = () => `https://api.vercel.com/v10/projects/${process.env.VERCEL_PROJECT_ID}/domains${process.env.VERCEL_TEAM_ID ? `?teamId=${process.env.VERCEL_TEAM_ID}` : ''}`;
export const vercelConfigured = () => !!(process.env.VERCEL_TOKEN && process.env.VERCEL_PROJECT_ID);
const headers = () => ({ Authorization: `Bearer ${process.env.VERCEL_TOKEN}`, 'Content-Type': 'application/json' });

export async function vercelAddDomain(domain: string, redirectTo?: string) {
  if (!vercelConfigured()) return { ok: false, skipped: true };
  const res = await fetch(base(), { method: 'POST', headers: headers(), body: JSON.stringify(redirectTo ? { name: domain, redirect: redirectTo, redirectStatusCode: 308 } : { name: domain }) });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok || j?.error?.code === 'domain_already_in_use', data: j };
}

export async function vercelDomainStatus(domain: string): Promise<{ verified: boolean; misconfigured: boolean } | null> {
  if (!vercelConfigured()) return null;
  const team = process.env.VERCEL_TEAM_ID ? `?teamId=${process.env.VERCEL_TEAM_ID}` : '';
  const [d, c] = await Promise.all([
    fetch(`https://api.vercel.com/v9/projects/${process.env.VERCEL_PROJECT_ID}/domains/${domain}${team}`, { headers: headers() }).then((r) => r.json()).catch(() => null),
    fetch(`https://api.vercel.com/v6/domains/${domain}/config${team}`, { headers: headers() }).then((r) => r.json()).catch(() => null),
  ]);
  return { verified: !!d?.verified, misconfigured: !!c?.misconfigured };
}

export async function vercelRemoveDomain(domain: string) {
  if (!vercelConfigured()) return;
  const team = process.env.VERCEL_TEAM_ID ? `?teamId=${process.env.VERCEL_TEAM_ID}` : '';
  await fetch(`https://api.vercel.com/v9/projects/${process.env.VERCEL_PROJECT_ID}/domains/${domain}${team}`, { method: 'DELETE', headers: headers() }).catch(() => {});
}
