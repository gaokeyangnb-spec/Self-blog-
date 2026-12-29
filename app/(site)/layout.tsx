import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';
import { getMeta } from '@/lib/store';
import { getLang } from '@/lib/lang';
import { siteName } from '@/lib/i18n';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [meta, lang] = await Promise.all([getMeta(), getLang()]);
  const title = siteName(meta, lang);
  return (
    <>
      <SiteHeader title={title} lang={lang} />
      <main className="container">{children}</main>
      <SiteFooter title={title} lang={lang} />
    </>
  );
}
