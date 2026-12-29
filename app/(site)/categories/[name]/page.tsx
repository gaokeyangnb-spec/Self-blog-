import Link from 'next/link';
import { PostList } from '@/components/post-list';
import { getPosts } from '@/lib/store';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const category = decodeURIComponent(name);
  const [posts, lang] = await Promise.all([getPosts(), getLang()]);
  const filtered = posts.filter((p) => p.category === category);

  return (
    <>
      <div className="page-title">
        <h1>
          {t('categoryLabel', lang)} · {category}
        </h1>
        <p>{t('notesCount', lang).replace('{n}', String(filtered.length))}</p>
      </div>
      <div style={{ height: 24 }} />
      <PostList posts={filtered} lang={lang} />
      <Link href="/categories" className="back-link">
        ← {t('categories', lang)}
      </Link>
      <div style={{ height: 48 }} />
    </>
  );
}
