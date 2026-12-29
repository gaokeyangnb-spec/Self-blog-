import Link from 'next/link';
import { getMeta, getPosts } from '@/lib/store';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function CategoriesPage() {
  const [posts, meta, lang] = await Promise.all([getPosts(), getMeta(), getLang()]);
  const categories = meta.categories.filter((c) => posts.some((p) => p.category === c));

  return (
    <>
      <div className="page-title">
        <h1>{t('categories', lang)}</h1>
        <p>{t('categoryIndexDesc', lang)}</p>
      </div>
      {categories.length === 0 ? (
        <div className="empty">{t('empty', lang)}</div>
      ) : (
        <div className="grid-cats">
          {categories.map((category) => (
            <Link key={category} href={`/categories/${encodeURIComponent(category)}`} className="cat-card">
              <span className="name">{category}</span>
              <span className="count">{posts.filter((p) => p.category === category).length}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
