import Link from 'next/link';
import type { Lang } from '@/lib/i18n';
import { formatDateShort, t } from '@/lib/i18n';
import type { Post } from '@/lib/types';

export function PostList({ posts, lang }: { posts: Post[]; lang: Lang }) {
  if (posts.length === 0) {
    return <div className="empty">{t('empty', lang)}</div>;
  }

  const years = Array.from(new Set(posts.map((p) => p.date.slice(0, 4))));

  return (
    <div>
      {years.map((year) => (
        <section key={year}>
          <div className="year-label">{year}</div>
          <ul className="post-list">
            {posts
              .filter((p) => p.date.startsWith(year))
              .map((post) => {
                const title = lang === 'en' && post.titleEn ? post.titleEn : post.title;
                const excerpt = lang === 'en' && post.contentEn ? post.contentEn : post.content;
                const plain = excerpt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                return (
                  <li key={post.id}>
                    <Link href={`/notes/${post.id}`} className="post-item">
                      <span className="date">{formatDateShort(post.date)}</span>
                      <h2>{title}</h2>
                      {plain ? <p className="excerpt">{plain}</p> : null}
                      <div className="row">
                        {post.category ? <span className="cat-label">{post.category}</span> : null}
                        {post.tags.slice(0, 4).map((tag) => (
                          <span key={tag} className="mini-tag">
                            #{tag}
                          </span>
                        ))}
                        {post.draft ? <span className="badge">{t('draft', lang)}</span> : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}
