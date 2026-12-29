import { NextResponse } from 'next/server';
import { isAuthed } from '@/lib/auth';
import { getMeta, saveMeta } from '@/lib/store';
import type { Meta } from '@/lib/types';

export async function GET() {
  return NextResponse.json({ meta: await getMeta() });
}

export async function PUT(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: '未登录' }, { status: 401 });

  let body: Partial<Meta>;
  try {
    body = (await req.json()) as Partial<Meta>;
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  const patch: Partial<Meta> = {};
  if (typeof body.siteTitle === 'string') patch.siteTitle = body.siteTitle;
  if (typeof body.siteSubtitle === 'string') patch.siteSubtitle = body.siteSubtitle;
  if (typeof body.siteTitleEn === 'string') patch.siteTitleEn = body.siteTitleEn;
  if (typeof body.siteSubtitleEn === 'string') patch.siteSubtitleEn = body.siteSubtitleEn;
  if (body.about && typeof body.about === 'object') {
    patch.about = { zh: String(body.about.zh || ''), en: String(body.about.en || '') };
  }
  if (Array.isArray(body.categories)) patch.categories = body.categories.map(String).filter(Boolean);
  if (Array.isArray(body.tags)) patch.tags = body.tags.map(String).filter(Boolean);

  const meta = await saveMeta(patch);
  return NextResponse.json({ meta });
}
