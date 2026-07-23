import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from './providers';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';

export const metadata: Metadata = {
  title: 'Jothidam — Tamil Astrology, Computed',
  description:
    'Authentic Tamil (Vedic) astrology computed from real astronomical ephemerides: rasi & navamsa charts, Vimshottari dasa, yogas, doshas, porutham, panchangam and muhurtham.',
  manifest: '/manifest.webmanifest',
  applicationName: 'Jothidam',
  appleWebApp: { capable: true, title: 'Jothidam', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  themeColor: '#0a0713',
  width: 'device-width',
  initialScale: 1,
};

// Applied before first paint so there is no theme flash.
const themeScript = `
(function(){try{var t=localStorage.getItem('jothidam-theme');if(t==='light')document.documentElement.classList.add('light');var l=localStorage.getItem('jothidam-lang');if(l==='en'||l==='ta')document.documentElement.lang=l;}catch(e){}})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ta" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <div className="starfield" aria-hidden="true" />
        <Providers>
          <div className="relative flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
