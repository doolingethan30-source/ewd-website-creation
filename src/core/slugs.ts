/**
 * Subdomains customers can never claim. They belong to the platform or to the main domain's own
 * services (the agency website, cPanel, email) when sites share ewdmarketing.co.za.
 * Keep in sync with supabase/migrations/0006_reserved_slugs.sql.
 */
export const RESERVED_SLUGS = new Set([
  'app', 'www', 'api', 'admin', 'cname', 'dashboard', 'login', 'signup', 'auth', 'help', 'support', 'docs', 'status', 'blog', 'billing',
  'mail', 'webmail', 'email', 'smtp', 'imap', 'pop', 'pop3', 'mx', 'autodiscover', 'autoconfig', 'cpanel', 'whm', 'webdisk', 'cpcalendars', 'cpcontacts',
  'ftp', 'sftp', 'ns', 'ns1', 'ns2', 'dns', 'cdn', 'static', 'assets', 'media', 'files', 'img', 'images', 'dev', 'staging', 'test', 'preview',
  'send', 'bounce', 'em', 'resend', 'rsend', 'kairos', 'locked', '_domainconnect', 'ewd', 'ewdmarketing', 'sites', 'store', 'shop-admin', 'secure', 'account', 'accounts',
]);

export const isReservedSlug = (slug: string) => RESERVED_SLUGS.has(slug.toLowerCase()) || slug.startsWith('_') || slug.startsWith('xn--');
