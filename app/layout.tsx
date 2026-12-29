import type { Metadata } from 'next';
import './globals.css';
import ThemeScript from '@/components/theme-script';
import { getMeta } from '@/lib/store';
import { getLang } from '@/lib/lang';
import { htmlLang } from '@/lib/i18n';

export async function generateMetadata(): Promise<Metadata> {
  const meta = await getMeta();
  return {
    metadataBase: new URL('https://blog.tcfnow.com'),
    title: { default: meta.siteTitle, template: `%s · ${meta.siteTitle}` },
    description: meta.siteSubtitle,
    openGraph: { title: meta.siteTitle, description: meta.siteSubtitle, type: 'website' },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={htmlLang(lang)} suppressHydrationWarning>
      <body>
        <ThemeScript />
        {children}
      </body>
    </html>
  );
}
