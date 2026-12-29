import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Meta, Post, PostInput } from './types';

const DATA_DIR = process.env.BLOG_DATA_DIR || path.join(process.cwd(), 'data');
const POSTS_FILE = path.join(DATA_DIR, 'posts.json');
const META_FILE = path.join(DATA_DIR, 'meta.json');

export const defaultMeta: Meta = {
  siteTitle: '高科洋的博客',
  siteSubtitle: '写点想写的，留住想留的。',
  siteTitleEn: 'Kyle Gao',
  siteSubtitleEn: 'Notes on life, language and the road ahead.',
  about: {
    zh: '<p>2004 年出生于浙江绍兴，现居杭州，是一名软件工程师。</p><p>这里记录我的思考与随记。</p><p>如果可以，我想变成一个卓越的人，为此我永远坚持下去。</p>',
    en: '<p>Born in Shaoxing, Zhejiang in 2004, now living in Hangzhou. I work as a software engineer.</p><p>This site keeps my notes and thoughts.</p><p>If possible, I want to become an exceptional person — and I will keep going for that.</p>',
  },
  categories: [],
  tags: [],
};

export function dataDir() {
  return DATA_DIR;
}

export function uploadsRoot() {
  return path.join(DATA_DIR, 'uploads');
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

let queue: Promise<unknown> = Promise.resolve();

function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function makeId() {
  return crypto.randomBytes(5).toString('hex');
}

function normalizePost(raw: Partial<Post>): Post {
  return {
    id: raw.id || makeId(),
    title: raw.title || '无标题',
    titleEn: raw.titleEn || '',
    content: raw.content || '',
    contentEn: raw.contentEn || '',
    excerpt: raw.excerpt || plainExcerpt(raw.content || ''),
    category: raw.category || '',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    date: raw.date || (raw.createdAt || new Date().toISOString()).slice(0, 10),
    draft: Boolean(raw.draft),
    translation: raw.translation || 'none',
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export function plainExcerpt(html: string, len = 120) {
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > len ? `${text.slice(0, len)}…` : text;
}

export async function getPosts(includeDrafts = false): Promise<Post[]> {
  const raw = await readJson<Partial<Post>[]>(POSTS_FILE, []);
  return raw
    .map(normalizePost)
    .filter((p) => includeDrafts || !p.draft)
    .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
}

export async function getPost(id: string): Promise<Post | null> {
  const posts = await getPosts(true);
  return posts.find((p) => p.id === id) || null;
}

async function readMetaRaw(): Promise<Meta> {
  const raw = await readJson<Partial<Meta>>(META_FILE, {});
  return {
    siteTitle: raw.siteTitle || defaultMeta.siteTitle,
    siteSubtitle: raw.siteSubtitle || defaultMeta.siteSubtitle,
    siteTitleEn: raw.siteTitleEn || '',
    siteSubtitleEn: raw.siteSubtitleEn || '',
    about: {
      zh: raw.about?.zh || defaultMeta.about.zh,
      en: raw.about?.en || defaultMeta.about.en,
    },
    categories: Array.isArray(raw.categories) ? raw.categories : [],
    tags: Array.isArray(raw.tags) ? raw.tags : [],
  };
}

export async function getMeta(): Promise<Meta> {
  return readMetaRaw();
}

export async function saveMeta(patch: Partial<Meta>): Promise<Meta> {
  return serialize(async () => {
    const current = await readMetaRaw();
    const next: Meta = {
      ...current,
      ...patch,
      about: { ...current.about, ...(patch.about || {}) },
      categories: patch.categories ?? current.categories,
      tags: patch.tags ?? current.tags,
    };
    if ('siteTitle' in patch || 'siteSubtitle' in patch) {
      next.siteTitle = (patch.siteTitle ?? current.siteTitle).trim() || defaultMeta.siteTitle;
      next.siteSubtitle = (patch.siteSubtitle ?? current.siteSubtitle).trim();
    }
    if ('siteTitleEn' in patch || 'siteSubtitleEn' in patch) {
      next.siteTitleEn = (patch.siteTitleEn ?? current.siteTitleEn).trim();
      next.siteSubtitleEn = (patch.siteSubtitleEn ?? current.siteSubtitleEn).trim();
    }
    await writeJson(META_FILE, next);
    return next;
  });
}

async function rememberTaxonomy(category: string, tags: string[]) {
  const meta = await readMetaRaw();
  const categories = [...meta.categories];
  if (category && !categories.includes(category)) categories.push(category);
  const allTags = [...meta.tags];
  for (const tag of tags) {
    if (tag && !allTags.includes(tag)) allTags.push(tag);
  }
  if (categories.length !== meta.categories.length || allTags.length !== meta.tags.length) {
    await writeJson(META_FILE, { ...meta, categories, tags: allTags });
  }
}

function buildPost(input: PostInput, base?: Post): Post {
  const now = new Date().toISOString();
  const title = (input.title ?? base?.title ?? '').trim();
  const content = input.content ?? base?.content ?? '';
  const tags = Array.from(
    new Set(
      (input.tags ?? base?.tags ?? [])
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  );
  return {
    id: base?.id || makeId(),
    title: title || '无标题',
    titleEn: input.titleEn ?? base?.titleEn ?? '',
    content,
    contentEn: input.contentEn ?? base?.contentEn ?? '',
    excerpt: (input.excerpt ?? base?.excerpt ?? '').trim() || plainExcerpt(content),
    category: (input.category ?? base?.category ?? '').trim(),
    tags,
    date: (input.date || base?.date || now.slice(0, 10)).slice(0, 10),
    draft: input.draft ?? base?.draft ?? false,
    translation: base?.translation ?? 'none',
    createdAt: base?.createdAt || now,
    updatedAt: now,
  };
}

export async function createPost(input: PostInput): Promise<Post> {
  return serialize(async () => {
    const posts = await getPosts(true);
    const post = buildPost(input);
    posts.push(post);
    await writeJson(POSTS_FILE, posts);
    await rememberTaxonomy(post.category, post.tags);
    return post;
  });
}

export async function updatePost(id: string, input: PostInput): Promise<Post | null> {
  return serialize(async () => {
    const posts = await getPosts(true);
    const index = posts.findIndex((p) => p.id === id);
    if (index === -1) return null;
    const next = buildPost(input, posts[index]);
    posts[index] = next;
    await writeJson(POSTS_FILE, posts);
    await rememberTaxonomy(next.category, next.tags);
    return next;
  });
}

export async function patchPost(id: string, patch: Partial<Post>): Promise<Post | null> {
  return serialize(async () => {
    const posts = await getPosts(true);
    const index = posts.findIndex((p) => p.id === id);
    if (index === -1) return null;
    const next: Post = { ...posts[index], ...patch, updatedAt: new Date().toISOString() };
    posts[index] = next;
    await writeJson(POSTS_FILE, posts);
    return next;
  });
}

export async function deletePost(id: string): Promise<boolean> {
  return serialize(async () => {
    const posts = await getPosts(true);
    const next = posts.filter((p) => p.id !== id);
    if (next.length === posts.length) return false;
    await writeJson(POSTS_FILE, next);
    return true;
  });
}

export function neighborPosts(posts: Post[], id: string) {
  const index = posts.findIndex((p) => p.id === id);
  return {
    newer: index > 0 ? posts[index - 1] : null,
    older: index >= 0 && index < posts.length - 1 ? posts[index + 1] : null,
  };
}
