import { NextResponse } from 'next/server';
import { isAuthed } from '@/lib/auth';
import { createPost, getPosts, patchPost, plainExcerpt } from '@/lib/store';
import { translateFields } from '@/lib/translate';
import type { PostInput } from '@/lib/types';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const includeDrafts = url.searchParams.get('all') === '1' && (await isAuthed());
  const posts = await getPosts(includeDrafts);
  return NextResponse.json({ posts });
}

export async function POST(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: '未登录' }, { status: 401 });

  let body: PostInput;
  try {
    body = (await req.json()) as PostInput;
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  if (!body.title?.trim()) return NextResponse.json({ error: '请填写标题' }, { status: 400 });
  if (!body.content?.trim()) return NextResponse.json({ error: '正文不能为空' }, { status: 400 });

  let post = await createPost({
    ...body,
    excerpt: plainExcerpt(body.content, 120),
  });

  let translationError: string | null = null;

  if (body.autoTranslate) {
    try {
      const { titleEn, contentEn } = await translateFields(post.title, post.content);
      post = (await patchPost(post.id, { titleEn, contentEn, translation: 'ok' })) || post;
    } catch (error) {
      translationError = error instanceof Error ? error.message : '翻译失败';
      post = (await patchPost(post.id, { translation: 'failed' })) || post;
    }
  }

  return NextResponse.json({ post, translationError });
}
