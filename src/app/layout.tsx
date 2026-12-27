import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Archivo } from 'next/font/google';
import PointerEffects from '@/components/PointerEffects';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import '@/styles/globals.css';

const archivo = Archivo({
  subsets: ['latin', 'latin-ext'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://novacelikco.com'),
  title: {
    default: 'NovaCelik | Energy efficiency for industry in Thailand',
    template: '%s | NovaCelik',
  },
  description:
    'NovaCelik helps factories, buildings and infrastructure in Thailand use less energy, with audits, monitoring, HVAC optimization, automation and renewables.',
  icons: { icon: '/brand/icon.svg' },
  openGraph: {
    siteName: 'NovaCelik',
    type: 'website',
    images: [{ url: '/images/bangkok-dusk.jpg', width: 2400, height: 1520 }],
  },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <a
          href="#main-content"
          className="sr-only z-50 rounded-lg bg-cobalt px-4 py-3 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main-content">{children}</main>
        <SiteFooter />
        <PointerEffects />
      </body>
    </html>
  );
}
