import { NextResponse } from 'next/server';
import { SESSION_COOKIE, checkPassword, createToken, sessionCookieOptions } from '@/lib/auth';

export async function POST(req: Request) {
  let password = '';
  try {
    const body = (await req.json()) as { password?: string };
    password = body.password || '';
  } catch {
    return NextResponse.json({ error: '请求格式错误' }, { status: 400 });
  }

  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.json({ error: '密码不正确' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createToken(), sessionCookieOptions);
  return res;
}
