import Link from 'next/link';
import { PostList } from '@/components/post-list';
import { getPosts } from '@/lib/store';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function TagPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const tag = decodeURIComponent(name);
  const [posts, lang] = await Promise.all([getPosts(), getLang()]);
  const filtered = posts.filter((p) => p.tags.includes(tag));

  return (
    <>
      <div className="page-title">
        <h1>#{tag}</h1>
        <p>{t('notesCount', lang).replace('{n}', String(filtered.length))}</p>
      </div>
      <div style={{ height: 24 }} />
      <PostList posts={filtered} lang={lang} />
      <Link href="/tags" className="back-link">
        ← {t('tags', lang)}
      </Link>
      <div style={{ height: 48 }} />
    </>
  );
}
