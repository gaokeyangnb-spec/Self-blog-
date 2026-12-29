import Link from 'next/link';
import { PostList } from '@/components/post-list';
import { getMeta, getPosts } from '@/lib/store';
import { getLang } from '@/lib/lang';
import { t, siteName, siteSlogan } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [posts, meta, lang] = await Promise.all([getPosts(), getMeta(), getLang()]);

  const usedCategories = meta.categories
    .map((name) => ({ name, count: posts.filter((p) => p.category === name).length }))
    .filter((item) => item.count > 0);

  return (
    <>
      <section className="hero">
        <h1>{siteName(meta, lang)}</h1>
        <p>{siteSlogan(meta, lang)}</p>
      </section>

      {usedCategories.length > 0 ? (
        <div className="filters">
          <span className="chip" data-active="true">
            {t('filterAll', lang)}
          </span>
          {usedCategories.map(({ name, count }) => (
            <Link key={name} href={`/categories/${encodeURIComponent(name)}`} className="chip">
              {name}
              <span className="chip-count">{count}</span>
            </Link>
          ))}
        </div>
      ) : null}

      <PostList posts={posts} lang={lang} />

      <div style={{ height: 40 }} />
    </>
  );
}
