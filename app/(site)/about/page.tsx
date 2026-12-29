import Link from 'next/link';
import { getMeta } from '@/lib/store';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const [meta, lang] = await Promise.all([getMeta(), getLang()]);
  const html = lang === 'en' ? meta.about.en : meta.about.zh;

  return (
    <>
      <div className="page-title">
        <h1>{t('aboutMe', lang)}</h1>
      </div>
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      <Link href="/" className="back-link">
        ← {t('backHome', lang)}
      </Link>
      <div style={{ height: 48 }} />
    </>
  );
}
