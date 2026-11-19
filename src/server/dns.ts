import 'server-only';
import { Resolver } from 'node:dns/promises';
import { PLATFORM_A_RECORD, PLATFORM_CNAME, describeDomain, detectProvider, hintFor, requiredRecords, type RecordCheck } from '@/core/domains';

type RType = 'A' | 'AAAA' | 'CNAME' | 'TXT' | 'NS';
/** "Doesn't exist" answers — the record really isn't there. Anything else means the lookup itself failed. */
const ABSENT = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN', 'ENONAME']);
const DOH_TYPES: Record<RType, number> = { A: 1, NS: 2, CNAME: 5, TXT: 16, AAAA: 28 };

function resolver(servers?: string[]) {
  const r = new Resolver({ timeout: 4000, tries: 2 });
  if (servers) r.setServers(servers);
  return r;
}

async function viaResolver(r: Resolver, name: string, type: RType): Promise<string[]> {
  switch (type) {
    case 'A': return r.resolve4(name);
    case 'AAAA': return r.resolve6(name);
    case 'CNAME': return r.resolveCname(name);
    case 'NS': return r.resolveNs(name);
    case 'TXT': return (await r.resolveTxt(name)).map((p) => p.join(''));
  }
}

async function viaDoh(name: string, type: RType): Promise<string[]> {
  const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`, { headers: { accept: 'application/dns-json' }, cache: 'no-store' });
  if (!res.ok) throw new Error('doh ' + res.status);
  const j = await res.json();
  if (j.Status === 3) return []; // NXDOMAIN
  return ((j.Answer ?? []) as { type: number; data: string }[]).filter((a) => a.type === DOH_TYPES[type])
    .map((a) => (type === 'TXT' ? a.data.replace(/^"|"$/g, '').replace(/"\s*"/g, '') : a.data.replace(/\.$/, '')));
}

/**
 * Look up a record, trying public resolvers (fresh answers), then the platform resolver, then DNS over HTTPS.
 * Returns [] when the record doesn't exist and null when DNS couldn't be reached at all — so we never tell
 * a customer their domain is missing just because a lookup failed.
 */
export async function lookup(name: string, type: RType): Promise<string[] | null> {
  for (const attempt of [() => viaResolver(resolver(['1.1.1.1', '8.8.8.8']), name, type), () => viaResolver(resolver(), name, type)]) {
    try { return await attempt(); } catch (e: any) { if (ABSENT.has(e?.code)) return []; }
  }
  try { return await viaDoh(name, type); } catch { return null; }
}

/** Is DNS actually reachable? Some networks answer "not found" for everything when blocked. */
async function dnsReachable() {
  const r = await lookup('cloudflare.com', 'NS');
  return !!r?.length;
}

export async function lookupNameservers(apex: string) {
  let ns = await lookup(apex, 'NS');
  if (ns && !ns.length && !(await dnsReachable())) ns = null;
  return { nameservers: ns ?? [], registered: ns === null ? null : ns.length > 0, provider: ns ? detectProvider(ns) : null };
}

/** Check every required record against live DNS and explain anything that's wrong. */
export async function checkRecords(domain: string, token: string) {
  const platformIp = process.env.PLATFORM_A_RECORD || PLATFORM_A_RECORD;
  const records = requiredRecords(domain, token);
  const checks: RecordCheck[] = [];
  let unreachable = false;
  for (const rec of records) {
    let found: string[] = [];
    let ok = false;
    if (rec.type === 'TXT') {
      const r = await lookup(rec.fqdn, 'TXT'); if (r === null) unreachable = true;
      found = r ?? []; ok = found.some((v) => v.trim() === token);
    } else if (rec.type === 'A') {
      const r = await lookup(rec.fqdn, 'A'); if (r === null) unreachable = true;
      found = r ?? []; ok = found.length > 0 && found.every((ip) => ip === platformIp);
    } else {
      const cname = (await lookup(rec.fqdn, 'CNAME')) ?? [];
      // Some panels "flatten" CNAMEs into A records — accept those if they land on the platform.
      const ips = cname.length ? [] : await lookup(rec.fqdn, 'A');
      if (!cname.length && ips === null) unreachable = true;
      found = cname.length ? cname : ips ?? [];
      ok = cname.some((c) => c.replace(/\.$/, '') === PLATFORM_CNAME || c.replace(/\.$/, '').endsWith('vercel-dns.com')) || (!!ips?.length && ips.every((ip) => ip === platformIp));
    }
    checks.push({ id: rec.id, ok, found, hint: ok ? undefined : unreachable ? 'We couldn’t reach DNS just now — we’ll try again shortly.' : hintFor(rec, found) });
  }
  if (!unreachable && checks.every((c) => !c.found.length) && !(await dnsReachable())) {
    unreachable = true;
    for (const c of checks) c.hint = 'We couldn’t reach DNS just now — we’ll try again shortly.';
  }
  // Leftover IPv6 records send some visitors to the old website.
  const d = describeDomain(domain);
  const aaaa = (await lookup(d.isRoot ? d.apex : d.domain, 'AAAA')) ?? [];
  const required = checks.filter((c) => !records.find((x) => x.id === c.id)?.optional && c.id !== 'verify');
  return { records, checks, aaaa, unreachable, routed: required.every((c) => c.ok), owned: !!checks.find((c) => c.id === 'verify')?.ok };
}
