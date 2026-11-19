/**
 * Browser-side DNS lookups over HTTPS (Cloudflare's public JSON API). Used by demo mode so the
 * domain wizard still gives real answers without a server. Returns null when the lookup can't run.
 */
import { PLATFORM_A_RECORD, PLATFORM_CNAME, describeDomain, hintFor, requiredRecords, type RecordCheck } from '@/core/domains';

const TYPES = { A: 1, NS: 2, CNAME: 5, TXT: 16, AAAA: 28 } as const;

export async function doh(name: string, type: keyof typeof TYPES): Promise<string[] | null> {
  try {
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`, { headers: { accept: 'application/dns-json' } });
    if (!res.ok) return null;
    const j = await res.json();
    return ((j.Answer ?? []) as { type: number; data: string }[])
      .filter((a) => a.type === TYPES[type])
      .map((a) => (type === 'TXT' ? a.data.replace(/^"|"$/g, '').replace(/"\s*"/g, '') : a.data.replace(/\.$/, '')));
  } catch {
    return null;
  }
}

export async function dohCheck(domain: string, token: string): Promise<{ checks: RecordCheck[]; aaaa: string[]; routed: boolean; owned: boolean } | null> {
  const records = requiredRecords(domain, token);
  const checks: RecordCheck[] = [];
  for (const rec of records) {
    let found: string[] | null;
    let ok = false;
    if (rec.type === 'TXT') { found = await doh(rec.fqdn, 'TXT'); ok = !!found?.some((v) => v.trim() === token); }
    else if (rec.type === 'A') { found = await doh(rec.fqdn, 'A'); ok = !!found?.length && found.every((ip) => ip === PLATFORM_A_RECORD); }
    else {
      const c = await doh(rec.fqdn, 'CNAME');
      found = c?.length ? c : await doh(rec.fqdn, 'A');
      ok = !!c?.some((x) => x === PLATFORM_CNAME || x.endsWith('vercel-dns.com')) || (!c?.length && !!found?.length && found!.every((ip) => ip === PLATFORM_A_RECORD));
    }
    if (found === null) return null;
    checks.push({ id: rec.id, ok, found, hint: ok ? undefined : hintFor(rec, found) });
  }
  const d = describeDomain(domain);
  const aaaa = (await doh(d.isRoot ? d.apex : d.domain, 'AAAA')) ?? [];
  const required = checks.filter((c) => !records.find((x) => x.id === c.id)?.optional && c.id !== 'verify');
  return { checks, aaaa, routed: required.every((c) => c.ok), owned: !!checks.find((c) => c.id === 'verify')?.ok };
}
