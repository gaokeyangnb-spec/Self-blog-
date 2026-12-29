import type { Lang } from '@/lib/i18n';

export default function SiteFooter({ title, lang }: { title: string; lang: Lang }) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <span>
          © {year} {title}
        </span>
        <span>{lang === 'en' ? 'Written in Chinese, readable in English.' : '用中文写，也能用英文读。'}</span>
      </div>
    </footer>
  );
}
