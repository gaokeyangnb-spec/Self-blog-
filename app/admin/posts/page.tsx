import Link from 'next/link';
import { getPosts } from '@/lib/store';
import PostTable from '@/components/admin/post-table';

export const dynamic = 'force-dynamic';

export default async function AdminPostsPage() {
  const posts = await getPosts(true);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 600 }}>全部笔记</h2>
          <div className="muted" style={{ marginTop: 4 }}>
            共 {posts.length} 篇 · 草稿 {posts.filter((p) => p.draft).length} 篇
          </div>
        </div>
        <Link href="/admin/new" className="btn">
          写新笔记
        </Link>
      </div>
      <PostTable posts={posts} />
      <div style={{ height: 40 }} />
    </div>
  );
}
