import { env, isDemo } from './env';

/**
 * Open a published website at its own address, in a new tab. Never inside the app: a site's custom code
 * must not run on the app's origin, where it could reach the signed-in session.
 * Local development and the demo keep the in-app preview route.
 */
export function openLiveSite(nav: { navigate: (path: string) => void }, host: string, slug: string, path = '/') {
  const local = typeof window === 'undefined' || /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.hostname.endsWith('.vercel.app');
  if (isDemo || env.staticPreview || local) return nav.navigate(`/s/${slug}${path === '/' ? '' : path}`);
  window.open(`https://${host}${path}`, '_blank', 'noopener');
}
