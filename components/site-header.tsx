import Link from 'next/link';
import type { Lang } from '@/lib/i18n';
import { t } from '@/lib/i18n';
import ThemeToggle from './theme-toggle';
import LangToggle from './lang-toggle';

export default function SiteHeader({ title, lang }: { title: string; lang: Lang }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand">
          {title}
        </Link>
        <nav className="site-nav">
          <Link href="/">{t('home', lang)}</Link>
          <Link href="/categories">{t('categories', lang)}</Link>
          <Link href="/tags">{t('tags', lang)}</Link>
          <Link href="/about">{t('about', lang)}</Link>
        </nav>
        <div className="header-actions">
          <LangToggle lang={lang} title={t('langSwitchTitle', lang)} />
          <ThemeToggle labels={{ dark: t('themeDark', lang), light: t('themeLight', lang) }} />
        </div>
      </div>
    </header>
  );
}
