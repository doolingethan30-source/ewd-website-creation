/**
 * Custom-domain logic shared by the browser and the server: understanding what the user typed,
 * which DNS records they need, and plain-language guidance for the company that runs their DNS.
 * Pure functions only — no network access here.
 */

/** Where every custom domain points. Vercel issues the SSL certificate once these resolve. */
export const PLATFORM_A_RECORD = '76.76.21.21';
export const PLATFORM_CNAME = 'cname.vercel-dns.com';

/** Two-part public suffixes we see most (South Africa first). Anything else is treated as a single-label TLD. */
const MULTI_SUFFIXES = new Set([
  'co.za', 'org.za', 'net.za', 'web.za', 'gov.za', 'ac.za', 'edu.za', 'nom.za', 'law.za', 'school.za',
  'co.uk', 'org.uk', 'me.uk', 'ltd.uk', 'plc.uk', 'com.au', 'net.au', 'org.au', 'co.nz', 'org.nz',
  'com.na', 'co.bw', 'co.zw', 'co.ke', 'or.ke', 'com.ng', 'co.mz', 'co.ls', 'co.sz', 'co.zm', 'co.tz', 'co.ug',
  'com.br', 'com.mx', 'co.in', 'co.jp', 'com.sg', 'com.my', 'com.ph',
]);

export interface ParsedDomain {
  /** What we store and connect: the bare domain for root domains, the full host for subdomains. */
  domain: string;
  /** Registrable domain, e.g. joesbakery.co.za */
  apex: string;
  /** True for joesbakery.co.za / www.joesbakery.co.za (we connect both); false for shop.joesbakery.co.za. */
  isRoot: boolean;
  /** Subdomain label(s) for non-root domains, e.g. "shop". Empty for root domains. */
  sub: string;
}

export type ParseResult = { ok: true; value: ParsedDomain } | { ok: false; error: string };

/** Turn whatever a beginner types ("https://www.JoesBakery.co.za/contact ") into a clean domain, or a friendly error. */
export function parseDomain(input: string, rootDomain?: string): ParseResult {
  let d = (input || '').trim().toLowerCase();
  if (!d) return { ok: false, error: 'Type the domain you own, like joesbakery.co.za' };
  if (d.includes('@')) return { ok: false, error: 'That looks like an email address. Type only the part after the @, like joesbakery.co.za' };
  d = d.replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '').replace(/\.+$/, '');
  if (/\s/.test(d)) return { ok: false, error: 'Domains can’t contain spaces. Try something like joesbakery.co.za' };
  if (!d.includes('.')) return { ok: false, error: `Add the ending too, like ${d}.co.za or ${d}.com` };
  if (!/^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d)) return { ok: false, error: 'That doesn’t look like a domain. Use letters, numbers and hyphens, like joes-bakery.co.za' };
  if (rootDomain && (d === rootDomain || d.endsWith('.' + rootDomain))) return { ok: false, error: `That’s your free EWD address — it already works. Enter a domain you bought yourself.` };
  const labels = d.split('.');
  const two = labels.slice(-2).join('.');
  const apexLen = MULTI_SUFFIXES.has(two) ? 3 : 2;
  if (labels.length < apexLen) return { ok: false, error: `Add your business name before .${two}, like joesbakery.${two}` };
  const apex = labels.slice(-apexLen).join('.');
  const subLabels = labels.slice(0, -apexLen);
  const isRoot = subLabels.length === 0 || (subLabels.length === 1 && subLabels[0] === 'www');
  return { ok: true, value: { domain: isRoot ? apex : d, apex, isRoot, sub: isRoot ? '' : subLabels.join('.') } };
}

export function describeDomain(domain: string) {
  const p = parseDomain(domain);
  return p.ok ? p.value : { domain, apex: domain.replace(/^www\./, ''), isRoot: !domain.startsWith('www.') && domain.split('.').length <= 2, sub: '' };
}

export type RecordId = 'root' | 'www' | 'sub' | 'verify';
export interface DnsRecord {
  id: RecordId;
  type: 'A' | 'CNAME' | 'TXT';
  /** Short name most DNS panels expect ("@", "www", "_ewd-verify"). */
  host: string;
  /** Full name, for panels that want it and for DNS lookups. */
  fqdn: string;
  value: string;
  /** One-line explanation in plain language. */
  purpose: string;
  /** Records the site works without (shown, but not blocking). */
  optional?: boolean;
}

/** The records a user must add. Root domains get both the bare domain and www. */
export function requiredRecords(domain: string, verificationToken: string): DnsRecord[] {
  const d = describeDomain(domain);
  const verifyHost = d.isRoot ? '_ewd-verify' : `_ewd-verify.${d.sub}`;
  const verify: DnsRecord = { id: 'verify', type: 'TXT', host: verifyHost, fqdn: `${verifyHost}.${d.apex}`, value: verificationToken, purpose: 'Proves the domain is yours, so nobody else can connect it.' };
  if (!d.isRoot) return [
    { id: 'sub', type: 'CNAME', host: d.sub, fqdn: d.domain, value: PLATFORM_CNAME, purpose: `Points ${d.domain} to your EWD website.` },
    verify,
  ];
  return [
    { id: 'root', type: 'A', host: '@', fqdn: d.apex, value: PLATFORM_A_RECORD, purpose: `Points ${d.apex} to your EWD website.` },
    { id: 'www', type: 'CNAME', host: 'www', fqdn: `www.${d.apex}`, value: PLATFORM_CNAME, purpose: `Makes www.${d.apex} work too (visitors are sent to ${d.apex}).`, optional: true },
    verify,
  ];
}

/** Hostnames we register on the platform for a connected domain. */
export function platformHosts(domain: string): string[] {
  const d = describeDomain(domain);
  return d.isRoot ? [d.apex, `www.${d.apex}`] : [d.domain];
}

// ---------------------------------------------------------------- DNS providers

export interface DnsProvider {
  id: string;
  name: string;
  /** Substrings of nameserver hostnames that identify this provider. */
  ns: string[];
  url?: string;
  /** Where to find DNS settings, in order. Kept general because dashboards change. */
  steps: string[];
  /** Provider-specific gotchas. */
  tips: string[];
  /** How this panel labels the root of the domain. */
  rootLabel?: string;
}

const COMMON_TIPS = [
  'If a record with the same name and type already exists (often left by your old website or a “parked” page), edit it instead of adding a second one.',
  'Remove any AAAA records for @ or www — they can send some visitors to your old website.',
];

export const DNS_PROVIDERS: DnsProvider[] = [
  { id: 'godaddy', name: 'GoDaddy', ns: ['domaincontrol.com'], url: 'https://dcc.godaddy.com/control/portfolio',
    steps: ['Sign in to GoDaddy and open your Domain Portfolio.', 'Click your domain, then open the DNS tab.', 'Use “Add New Record” for each record below — or edit the existing one with the same type and name.'],
    tips: ['GoDaddy usually already has an A record for @ pointing to a “Parked” page — edit that one and change its value.', 'GoDaddy usually already has a CNAME for www pointing to @ — edit it and change the value.', 'Leave the TTL on the default (1 hour).'] },
  { id: 'cloudflare', name: 'Cloudflare', ns: ['cloudflare.com'], url: 'https://dash.cloudflare.com',
    steps: ['Sign in to Cloudflare and choose your domain.', 'Go to DNS → Records.', 'Click “Add record” for each record below.'],
    tips: ['Important: set the Proxy status to “DNS only” (grey cloud) for the A and CNAME records. The orange cloud stops EWD from issuing your SSL certificate.'] },
  { id: 'domainsza', name: 'Domains.co.za', ns: ['domains.co.za'], url: 'https://www.domains.co.za',
    steps: ['Sign in to your Domains.co.za client area.', 'Open your domain and find DNS Management (or the cPanel Zone Editor if you have hosting with them).', 'Add each record below.'], tips: [] },
  { id: 'afrihost', name: 'Afrihost', ns: ['afrihost'], url: 'https://clientzone.afrihost.com',
    steps: ['Sign in to the Afrihost ClientZone.', 'Open your domain or hosting product and look for DNS settings (DNS Records / Zone Editor).', 'Add each record below.'], tips: [] },
  { id: 'xneelo', name: 'xneelo', ns: ['host-h.net', 'xneelo'], url: 'https://xneelo.co.za',
    steps: ['Sign in to the xneelo Control Panel.', 'Open your domain and choose DNS / Manage DNS.', 'Add each record below.'], tips: [] },
  { id: 'hostafrica', name: 'HostAfrica', ns: ['hostafrica'], url: 'https://my.hostafrica.com',
    steps: ['Sign in to your HostAfrica client area.', 'Open Domains → your domain → DNS Management (or cPanel → Zone Editor).', 'Add each record below.'], tips: [] },
  { id: 'hostinger', name: 'Hostinger', ns: ['dns-parking.com', 'hostinger'], url: 'https://hpanel.hostinger.com',
    steps: ['Sign in to hPanel.', 'Go to Domains → your domain → DNS / Nameservers.', 'Add each record below.'], tips: [] },
  { id: 'namecheap', name: 'Namecheap', ns: ['registrar-servers.com'], url: 'https://ap.www.namecheap.com/domains/list',
    steps: ['Sign in and open Domain List.', 'Click “Manage” next to your domain, then open Advanced DNS.', 'Use “Add New Record” for each record below.'],
    tips: ['Namecheap often adds a URL Redirect record and a CNAME for www — delete or edit those so they don’t clash.'] },
  { id: 'wix', name: 'Wix', ns: ['wixdns.net'], url: 'https://manage.wix.com/account/domains',
    steps: ['Sign in to Wix and open Domains.', 'Click the ⋯ next to your domain and choose “Manage DNS records”.', 'Edit the A record for the root and the CNAME for www, then add the TXT record.'],
    tips: ['Your domain is still connected to a Wix site. Changing these records moves visitors to your EWD site.'] },
  { id: 'squarespace', name: 'Squarespace Domains', ns: ['googledomains.com', 'squarespacedns'], url: 'https://account.squarespace.com/domains',
    steps: ['Sign in to Squarespace and open Domains.', 'Choose your domain, then DNS → DNS Settings.', 'Add each record below under Custom records.'], tips: [] },
  { id: 'route53', name: 'Amazon Route 53', ns: ['awsdns'], url: 'https://console.aws.amazon.com/route53',
    steps: ['Open Route 53 → Hosted zones → your domain.', 'Click “Create record” for each record below (leave the name empty for @).'], tips: [] },
  { id: 'cpanel', name: 'your web host (cPanel)', ns: [],
    steps: ['Sign in to your hosting cPanel.', 'Open Domains → Zone Editor, then click “Manage” next to your domain.', 'Use “+ Add Record” for each record below.'], tips: [] },
];

export const GENERIC_PROVIDER: DnsProvider = {
  id: 'other', name: 'your domain company', ns: [],
  steps: ['Sign in where you bought your domain (or wherever your DNS is managed).', 'Find the DNS settings — usually called DNS, DNS Management, DNS Records or Zone Editor.', 'Add each record below.'],
  tips: ['Not sure where that is? Check your email for the receipt you got when you bought the domain — it names the company.'],
};

export function detectProvider(nameservers: string[]): DnsProvider | null {
  const ns = nameservers.map((n) => n.toLowerCase());
  return DNS_PROVIDERS.find((p) => p.ns.some((s) => ns.some((n) => n.includes(s)))) ?? null;
}
export const providerById = (id?: string | null) => DNS_PROVIDERS.find((p) => p.id === id) ?? GENERIC_PROVIDER;
export const tipsFor = (p: DnsProvider) => [...p.tips, ...COMMON_TIPS];

// ---------------------------------------------------------------- checking results

export interface RecordCheck { id: RecordId; ok: boolean; found: string[]; hint?: string }

/** Cloudflare's proxy ranges begin with these — a sign the orange cloud is on. */
const CLOUDFLARE_PREFIXES = ['104.16.', '104.17.', '104.18.', '104.19.', '104.20.', '104.21.', '172.64.', '172.65.', '172.66.', '172.67.', '188.114.'];

/** Explain a failed record in plain language, based on what DNS actually returned. */
export function hintFor(rec: DnsRecord, found: string[]): string | undefined {
  if (!found.length) return rec.type === 'TXT' ? 'Not found yet. Check the name is exactly as shown, then wait a few minutes.' : 'Not found yet. New records can take a few minutes (sometimes a few hours) to show up.';
  if (rec.type === 'A' && found.some((ip) => CLOUDFLARE_PREFIXES.some((p) => ip.startsWith(p)))) return 'Cloudflare’s proxy is on. Switch this record to “DNS only” (grey cloud).';
  if (rec.type === 'A') return `Still pointing to ${found.join(', ')} — probably your old website or a parked page. Edit that record and change it to ${rec.value}.`;
  if (rec.type === 'CNAME') return `Pointing to ${found.join(', ')} instead. Change it to ${rec.value}.`;
  return `Found a different value (${found[0].slice(0, 40)}). Make sure you copied the full value.`;
}

/** Copy-paste instructions someone can email to whoever looks after their domain. */
export function instructionsText(domain: string, records: DnsRecord[], provider: DnsProvider) {
  const lines = [
    `Please add these DNS records for ${describeDomain(domain).apex} so it shows my new EWD website:`, '',
    ...records.map((r) => `${r.type}  ·  Name: ${r.host}  ·  Value: ${r.value}${r.optional ? '  (recommended)' : ''}`), '',
    'If a record with the same name and type already exists, please edit it instead of adding a new one, and remove any AAAA records for @ and www.',
    provider.id === 'cloudflare' ? 'Please set the A and CNAME records to “DNS only” (grey cloud).' : '',
    'Thank you!',
  ];
  return lines.filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
}
