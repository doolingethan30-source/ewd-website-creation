import 'server-only';

/** Optional: register custom domains on the Vercel project so SSL is issued automatically.
 *  Vercel reserves VERCEL_* names, so ours are EWD_VERCEL_*. The project ID falls back to Vercel's own system variable. */
const TOKEN = () => process.env.EWD_VERCEL_TOKEN || process.env.VERCEL_API_TOKEN || '';
const PROJECT = () => process.env.EWD_VERCEL_PROJECT_ID || process.env.VERCEL_PROJECT_ID || '';
const TEAM = () => process.env.EWD_VERCEL_TEAM_ID || process.env.VERCEL_TEAM_ID || '';
const base = () => `https://api.vercel.com/v10/projects/${PROJECT()}/domains${TEAM() ? `?teamId=${TEAM()}` : ''}`;
export const vercelConfigured = () => !!(TOKEN() && PROJECT());
const headers = () => ({ Authorization: `Bearer ${TOKEN()}`, 'Content-Type': 'application/json' });

export async function vercelAddDomain(domain: string, redirectTo?: string) {
  if (!vercelConfigured()) return { ok: false, skipped: true };
  const res = await fetch(base(), { method: 'POST', headers: headers(), body: JSON.stringify(redirectTo ? { name: domain, redirect: redirectTo, redirectStatusCode: 308 } : { name: domain }) });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok || j?.error?.code === 'domain_already_in_use', data: j };
}

export async function vercelDomainStatus(domain: string): Promise<{ verified: boolean; misconfigured: boolean } | null> {
  if (!vercelConfigured()) return null;
  const team = TEAM() ? `?teamId=${TEAM()}` : '';
  const [d, c] = await Promise.all([
    fetch(`https://api.vercel.com/v9/projects/${PROJECT()}/domains/${domain}${team}`, { headers: headers() }).then((r) => r.json()).catch(() => null),
    fetch(`https://api.vercel.com/v6/domains/${domain}/config${team}`, { headers: headers() }).then((r) => r.json()).catch(() => null),
  ]);
  return { verified: !!d?.verified, misconfigured: !!c?.misconfigured };
}

export async function vercelRemoveDomain(domain: string) {
  if (!vercelConfigured()) return;
  const team = TEAM() ? `?teamId=${TEAM()}` : '';
  await fetch(`https://api.vercel.com/v9/projects/${PROJECT()}/domains/${domain}${team}`, { method: 'DELETE', headers: headers() }).catch(() => {});
}
