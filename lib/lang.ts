import { cookies } from 'next/headers';
import type { Lang } from './i18n';

export const LANG_COOKIE = 'blog_lang';

export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return store.get(LANG_COOKIE)?.value === 'en' ? 'en' : 'zh';
}
