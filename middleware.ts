import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { RESERVED_SLUGS as RESERVED } from './src/core/slugs';

const ROOT = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'ewdmarketing.co.za';
const APP_HOST = process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).host : `app.${ROOT}`;

export async function middleware(req: NextRequest) {
  const host = (req.headers.get('host') || '').toLowerCase().replace(/:\d+$/, '');
  const { pathname } = req.nextUrl;

  const isPlatformHost = host === ROOT || host === APP_HOST || host === 'localhost' || host.endsWith('.vercel.app') || host === `www.${ROOT}`;

  // 1. Published sites on {slug}.ewdmarketing.co.za
  if (host.endsWith(`.${ROOT}`) && !isPlatformHost) {
    const sub = host.slice(0, -(ROOT.length + 1));
    if (!RESERVED.has(sub)) return NextResponse.rewrite(new URL(`/s/${sub}${pathname === '/' ? '' : pathname}`, req.url));
  }
  // 2. Published sites on verified custom domains (looked up by domain in /s/[slug])
  if (!isPlatformHost && !host.endsWith(`.${ROOT}`)) {
    return NextResponse.rewrite(new URL(`/s/${host}${pathname === '/' ? '' : pathname}`, req.url));
  }

  // 3. Published sites never run on the app's own address: their custom code would share the app's
  //    origin (and its sign-in cookies). /s/{slug} on the app host goes to the site's own address.
  if (pathname.startsWith('/s/') && host !== 'localhost' && !host.endsWith('.vercel.app')) {
    const [, , slug, ...rest] = pathname.split('/');
    if (slug) {
      const target = slug.includes('.') ? `https://${slug}` : `https://${slug}.${ROOT}`;
      return NextResponse.redirect(`${target}/${rest.join('/')}${req.nextUrl.search}`, 307);
    }
  }

  // 4. App: keep the Supabase session fresh and protect private routes.
  const res = NextResponse.next({ request: req });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return res;
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
    },
  });
  // Refresh the session (account or guest). No sign-up walls here: visitors can build as guests;
  // account-only actions are enforced by the API routes and database policies.
  await sb.auth.getUser();
  return res;
}

export const config = {
  matcher: ['/((?!_next/|api/|favicon|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)'],
};
