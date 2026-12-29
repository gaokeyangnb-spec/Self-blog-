import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPost, getPosts, neighborPosts } from '@/lib/store';
import { getLang } from '@/lib/lang';
import { formatDate, t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) return { title: '404' };
  return { title: post.title, description: post.excerpt };
}

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, all, lang] = await Promise.all([getPost(id), getPosts(), getLang()]);

  if (!post || post.draft) notFound();

  const title = lang === 'en' && post.titleEn ? post.titleEn : post.title;
  const hasEnglish = Boolean(post.contentEn.trim());
  const html = lang === 'en' && hasEnglish ? post.contentEn : post.content;
  const { newer, older } = neighborPosts(all, post.id);

  return (
    <article>
      <header className="post-head">
        <h1>{title}</h1>
        <div className="post-meta">
          <time dateTime={post.date}>{formatDate(post.date, lang)}</time>
          {post.category ? (
            <>
              <span className="dot" />
              <Link href={`/categories/${encodeURIComponent(post.category)}`} style={{ color: 'var(--accent)' }}>
                {post.category}
              </Link>
            </>
          ) : null}
        </div>
        {lang === 'en' && !hasEnglish ? <div className="lang-note">{t('untranslated', 'en')}</div> : null}
      </header>

      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />

      {post.tags.length > 0 ? (
        <div className="post-tags">
          {post.tags.map((tag) => (
            <Link key={tag} href={`/tags/${encodeURIComponent(tag)}`} className="mini-tag">
              #{tag}
            </Link>
          ))}
        </div>
      ) : null}

      <nav className="post-nav">
        {newer ? (
          <Link href={`/notes/${newer.id}`}>
            <span className="label">← {t('newer', lang)}</span>
            <span className="title">{lang === 'en' && newer.titleEn ? newer.titleEn : newer.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {older ? (
          <Link href={`/notes/${older.id}`} className="next">
            <span className="label">{t('older', lang)} →</span>
            <span className="title">{lang === 'en' && older.titleEn ? older.titleEn : older.title}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>

      <Link href="/" className="back-link">
        ← {t('backHome', lang)}
      </Link>
      <div style={{ height: 48 }} />
    </article>
  );
}
