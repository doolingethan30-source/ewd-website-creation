'use client';
import type { ReactNode } from 'react';
import { AccountScreen, BillingScreen, DomainsScreen, FormsScreen, MediaScreen, TeamScreen } from './account';
import { LoginScreen, SignupScreen } from './auth';
import { DashboardScreen } from './dashboard';
import { BusinessHubScreen } from './biz/Hub';
import { SetupDocsScreen } from './docs';
import EditorScreen from './EditorScreen';
import { LandingScreen, PricingScreen } from './marketing';
import { TemplatesScreen } from './templates';
import { TemplateAdminScreen } from './template-admin';
import NewSiteScreen from './new-site';
import { PublishedSiteScreen } from './published';
import { PrivacyScreen, TermsScreen } from './legal';
import { OwnerDashboardScreen } from './owner';
import { HelpScreen } from './help';

/** Path → screen table, used by the hash-routed preview build. Next.js uses app/ routes. */
export function matchRoute(path: string): ReactNode {
  const p = path.split('?')[0].replace(/\/+$/, '') || '/';
  const seg = p.split('/').filter(Boolean);
  const exact: Record<string, () => ReactNode> = {
    '/': () => <LandingScreen />,
    '/templates': () => <TemplatesScreen />,
    '/pricing': () => <PricingScreen />,
    '/login': () => <LoginScreen />,
    '/signup': () => <SignupScreen />,
    '/docs/setup': () => <SetupDocsScreen />,
    '/dashboard': () => <DashboardScreen />,
    '/dashboard/forms': () => <FormsScreen />,
    '/dashboard/media': () => <MediaScreen />,
    '/dashboard/domains': () => <DomainsScreen />,
    '/dashboard/billing': () => <BillingScreen />,
    '/dashboard/settings': () => <AccountScreen />,
    '/dashboard/team': () => <TeamScreen />,
    '/new': () => <NewSiteScreen />,
    '/terms': () => <TermsScreen />,
    '/privacy': () => <PrivacyScreen />,
    '/help': () => <HelpScreen />,
  };
  if (exact[p]) return exact[p]();
  // Template ids contain hyphens, which the hash router turns into path segments — rejoin them.
  if (seg[0] === 'templates' && seg[1]) return <TemplatesScreen templateId={seg.slice(1).join('-')} />;
  if (p === '/admin/templates') return <TemplateAdminScreen />;
  if (p === '/admin') return <OwnerDashboardScreen />;
  if (seg[0] === 'new' && seg[1]) return <NewSiteScreen key={seg.slice(1).join('-')} templateId={seg.slice(1).join('-')} />;
  if (seg[0] === 'editor' && seg[1]) return <EditorScreen key={seg[1]} siteId={seg[1]} />;
  if (seg[0] === 'dashboard' && seg[1] === 'sites' && seg[2]) return <BusinessHubScreen key={seg[2]} siteId={seg[2]} tab={seg[3] ?? 'overview'} />;
  if (seg[0] === 's' && seg[1]) return <PublishedSiteScreen key={seg[1]} slug={seg[1]} path={'/' + seg.slice(2).join('/')} />;
  return <LandingScreen />;
}
