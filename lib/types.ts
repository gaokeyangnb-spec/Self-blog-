export type TranslationState = 'none' | 'ok' | 'failed';

export interface Post {
  id: string;
  title: string;
  titleEn: string;
  content: string;
  contentEn: string;
  excerpt: string;
  category: string;
  tags: string[];
  date: string;
  draft: boolean;
  translation: TranslationState;
  createdAt: string;
  updatedAt: string;
}

export interface About {
  zh: string;
  en: string;
}

export interface Meta {
  siteTitle: string;
  siteSubtitle: string;
  siteTitleEn: string;
  siteSubtitleEn: string;
  about: About;
  categories: string[];
  tags: string[];
}

export interface PostInput {
  title: string;
  titleEn?: string;
  content: string;
  contentEn?: string;
  excerpt?: string;
  category?: string;
  tags?: string[];
  date?: string;
  draft?: boolean;
  autoTranslate?: boolean;
  keepEnglish?: boolean;
}
