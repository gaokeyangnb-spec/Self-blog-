'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import type { Lang } from '@/lib/i18n';

export default function LangToggle({ lang, title }: { lang: Lang; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next: Lang = lang === 'zh' ? 'en' : 'zh';

  const switchLang = () => {
    document.cookie = `blog_lang=${next}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <button className="icon-btn" type="button" onClick={switchLang} title={title} aria-label={title} style={{ opacity: pending ? 0.5 : 1 }}>
      {lang === 'zh' ? 'EN' : '中文'}
    </button>
  );
}
