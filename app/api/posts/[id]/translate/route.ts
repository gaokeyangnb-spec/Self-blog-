import { NextResponse } from 'next/server';
import { isAuthed } from '@/lib/auth';
import { getPost, patchPost } from '@/lib/store';
import { translateFields } from '@/lib/translate';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthed())) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const { id } = await params;
  const post = await getPost(id);
  if (!post) return NextResponse.json({ error: '文章不存在' }, { status: 404 });

  try {
    const { titleEn, contentEn } = await translateFields(post.title, post.content);
    const updated = await patchPost(post.id, { titleEn, contentEn, translation: 'ok' });
    return NextResponse.json({ post: updated });
  } catch (error) {
    await patchPost(post.id, { translation: 'failed' });
    const message = error instanceof Error ? error.message : '翻译失败';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
