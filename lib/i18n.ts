export type Lang = 'zh' | 'en';

const dict = {
  home: { zh: '首页', en: 'Home' },
  categories: { zh: '分类', en: 'Categories' },
  tags: { zh: '标签', en: 'Tags' },
  about: { zh: '关于', en: 'About' },
  allNotes: { zh: '全部笔记', en: 'Notes' },
  total: { zh: '篇', en: 'notes' },
  empty: { zh: '这里还什么都没有。', en: 'Nothing here yet.' },
  categoryLabel: { zh: '分类', en: 'Category' },
  tagLabel: { zh: '标签', en: 'Tags' },
  newer: { zh: '更新一篇', en: 'Newer' },
  older: { zh: '更早一篇', en: 'Older' },
  backHome: { zh: '返回首页', en: 'Back to home' },
  readMore: { zh: '阅读', en: 'Read' },
  untranslated: {
    zh: '本篇暂无英文版本，以下为中文原文。',
    en: 'This note has not been translated into English yet. The Chinese original is shown below.',
  },
  filterAll: { zh: '全部', en: 'All' },
  themeLight: { zh: '切换到浅色模式', en: 'Switch to light mode' },
  themeDark: { zh: '切换到深色模式', en: 'Switch to dark mode' },
  langSwitch: { zh: 'EN', en: '中文' },
  langSwitchTitle: { zh: '切换为英文', en: 'Switch to Chinese' },
  notFound: { zh: '这一页不见了。', en: 'This page does not exist.' },
  draft: { zh: '草稿', en: 'Draft' },
  notesCount: { zh: '共 {n} 篇', en: '{n} notes' },
  aboutMe: { zh: '关于我', en: 'About' },
  tagIndexDesc: { zh: '按标签浏览', en: 'Browse by tag' },
  categoryIndexDesc: { zh: '按分类浏览', en: 'Browse by category' },
  noTranslationShort: { zh: '暂无英文', en: 'No English' },
} as const;

export type TKey = keyof typeof dict;

export function t(key: TKey, lang: Lang): string {
  const entry = dict[key];
  return entry ? entry[lang] : key;
}

export function formatDate(date: string, lang: Lang): string {
  const [y, m, d] = date.split('-');
  if (!y || !m || !d) return date;
  if (lang === 'en') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[Number(m) - 1] || m} ${Number(d)}, ${y}`;
  }
  return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`;
}

export function formatDateShort(date: string): string {
  return date.replace(/-/g, '.');
}

export function htmlLang(lang: Lang): string {
  return lang === 'en' ? 'en' : 'zh-CN';
}

export function siteName(meta: { siteTitle: string; siteTitleEn?: string }, lang: Lang): string {
  return lang === 'en' && meta.siteTitleEn ? meta.siteTitleEn : meta.siteTitle;
}

export function siteSlogan(meta: { siteSubtitle: string; siteSubtitleEn?: string }, lang: Lang): string {
  return lang === 'en' && meta.siteSubtitleEn ? meta.siteSubtitleEn : meta.siteSubtitle;
}
