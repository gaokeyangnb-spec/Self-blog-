import { getMeta } from '@/lib/store';
import PostForm from '@/components/admin/post-form';

export const dynamic = 'force-dynamic';

export default async function NewPostPage() {
  const meta = await getMeta();
  return <PostForm categories={meta.categories} tags={meta.tags} />;
}
