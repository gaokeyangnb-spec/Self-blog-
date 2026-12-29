import { NextResponse } from 'next/server';
import { isAuthed } from '@/lib/auth';
import { deletePost, getPost, plainExcerpt, updatePost, patchPost } from '@/lib/store';
import { translateFields } from '@/lib/translate';
import type { PostInput } from '@/lib/types';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPost(id);
  if (!post) return NextResponse.json({ error: '文章不存在' }, { status: 404 });
  if (post.draft && !(await isAuthed())) return NextResponse.json({ error: '文章不存在' }, { status: 404 });
  return NextResponse.json({ post });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthed())) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const { id } = await params;

  let body: PostInput;
  try {
    body = (await req.json()) as PostInput;
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  if (!body.title?.trim()) return NextResponse.json({ error: '请填写标题' }, { status: 400 });
  if (!body.content?.trim()) return NextResponse.json({ error: '正文不能为空' }, { status: 400 });

  let post = await updatePost(id, { ...body, excerpt: plainExcerpt(body.content, 120) });
  if (!post) return NextResponse.json({ error: '文章不存在' }, { status: 404 });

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

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthed())) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const { id } = await params;
  const ok = await deletePost(id);
  if (!ok) return NextResponse.json({ error: '文章不存在' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
