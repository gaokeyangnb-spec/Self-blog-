import Link from 'next/link';
import { getMeta, getPosts } from '@/lib/store';
import { getLang } from '@/lib/lang';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function TagsPage() {
  const [posts, meta, lang] = await Promise.all([getPosts(), getMeta(), getLang()]);
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
  }
  const tags = Array.from(new Set([...meta.tags, ...counts.keys()])).filter((tag) => counts.get(tag));

  return (
    <>
      <div className="page-title">
        <h1>{t('tags', lang)}</h1>
        <p>{t('tagIndexDesc', lang)}</p>
      </div>
      {tags.length === 0 ? (
        <div className="empty">{t('empty', lang)}</div>
      ) : (
        <div className="chip-cloud">
          {tags.map((tag) => (
            <Link key={tag} href={`/tags/${encodeURIComponent(tag)}`} className="chip">
              #{tag}
              <span className="chip-count">{counts.get(tag)}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
