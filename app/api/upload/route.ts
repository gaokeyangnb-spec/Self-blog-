import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { isAuthed } from '@/lib/auth';
import { uploadsRoot } from '@/lib/store';

const ALLOWED: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};

const MAX_SIZE = 12 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await isAuthed())) return NextResponse.json({ error: '未登录' }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: '上传格式错误' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: '没有收到文件' }, { status: 400 });

  const ext = ALLOWED[file.type] || `.${file.name.split('.').pop()?.toLowerCase() || 'jpg'}`;
  if (!Object.values(ALLOWED).includes(ext)) {
    return NextResponse.json({ error: '只支持 jpg / png / webp / gif 图片' }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: '图片不能超过 12MB' }, { status: 400 });
  }

  const name = `${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const dir = uploadsRoot();
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));

  return NextResponse.json({ url: `/uploads/${name}` });
}
