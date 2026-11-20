import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { themeInitScript } from '@/lib/theme-script';
import Providers from './providers/Providers';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: { default: 'EWD Website Creation — AI website builder', template: '%s · EWD Website Creation' },
  description: 'Describe your business and EWD builds a complete, editable, multi-page website. Drag-and-drop editor, AI assistant, custom domains, SEO, blog and e-commerce.',
  icons: { icon: [{ url: '/favicon.png', sizes: '32x32', type: 'image/png' }, { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' }], apple: '/apple-touch-icon.png' },
  openGraph: { type: 'website', siteName: 'EWD Website Creation', images: ['/brand/og-image.jpg'] },
};

export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#0A0D0C' }, { media: '(prefers-color-scheme: dark)', color: '#0A0D0C' }] };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap" />
      </head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
