import { notFound } from 'next/navigation';
import { getMeta, getPost } from '@/lib/store';
import PostForm from '@/components/admin/post-form';

export const dynamic = 'force-dynamic';

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, meta] = await Promise.all([getPost(id), getMeta()]);
  if (!post) notFound();
  return <PostForm initial={post} categories={meta.categories} tags={meta.tags} />;
}
