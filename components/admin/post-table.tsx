'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Post } from '@/lib/types';

export default function PostTable({ posts }: { posts: Post[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const remove = async (post: Post) => {
    if (!window.confirm(`确定删除《${post.title}》吗？删除后无法恢复。`)) return;
    setBusy(post.id);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${post.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || '删除失败');
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败');
    } finally {
      setBusy(null);
    }
  };

  const translate = async (post: Post) => {
    setBusy(post.id);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${post.id}/translate`, { method: 'POST' });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || '翻译失败');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : '翻译失败');
    } finally {
      setBusy(null);
    }
  };

  if (posts.length === 0) {
    return (
      <div className="admin-card">
        <div className="empty">还没有笔记，去写第一篇吧。</div>
      </div>
    );
  }

  return (
    <div className="admin-card">
      {error ? <div className="notice notice-error">{error}</div> : null}
      <ul className="admin-list">
        {posts.map((post) => (
          <li key={post.id}>
            <div className="info">
              <Link href={`/admin/edit/${post.id}`}>{post.title}</Link>
              <div className="sub">
                <span>{post.date}</span>
                {post.category ? <span className="cat-label">{post.category}</span> : null}
                {post.tags.slice(0, 3).map((tag) => (
                  <span key={tag}>#{tag}</span>
                ))}
                {post.draft ? <span className="badge">草稿</span> : null}
                <span className={`badge ${post.translation === 'ok' ? 'badge-accent' : ''}`}>
                  {post.translation === 'ok' ? '有英文' : post.translation === 'failed' ? '翻译失败' : '无英文'}
                </span>
              </div>
            </div>
            <Link href={`/admin/edit/${post.id}`} className="btn btn-ghost btn-sm">
              编辑
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={busy === post.id}
              onClick={() => translate(post)}
            >
              {busy === post.id ? '处理中' : '翻译'}
            </button>
            <button type="button" className="btn btn-danger btn-sm" disabled={busy === post.id} onClick={() => remove(post)}>
              删除
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
