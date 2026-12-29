const ENDPOINT = 'https://api.mymemory.translated.net/get';
const EMAIL = process.env.BLOG_TRANSLATE_EMAIL || '';
const MAX_BYTES = 450;

function byteLength(text: string): number {
  return Buffer.byteLength(text, 'utf8');
}

export class TranslateError extends Error {}

async function requestChunk(text: string): Promise<string> {
  const params = new URLSearchParams({ q: text, langpair: 'zh-CN|en' });
  if (EMAIL) params.set('de', EMAIL);
  const url = `${ENDPOINT}?${params.toString()}`;

  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(20000), cache: 'no-store' });
  } catch {
    throw new TranslateError('翻译服务连接失败，请稍后重试');
  }
  if (!res.ok) throw new TranslateError(`翻译服务返回 ${res.status}`);

  const data = (await res.json().catch(() => null)) as
    | { responseStatus?: number | string; responseData?: { translatedText?: string }; quotaFinished?: boolean; responseDetails?: string }
    | null;

  if (!data) throw new TranslateError('翻译服务返回内容无法解析');
  const details = String(data.responseDetails || '');
  if (data.quotaFinished || details.toUpperCase().includes('MYMEMORY WARNING')) {
    throw new TranslateError('今天的免费翻译额度已用完，可以明天再试，或手动填写英文');
  }
  if (String(data.responseStatus) !== '200') {
    throw new TranslateError(`翻译失败：${details || data.responseStatus}`);
  }
  const translated = (data.responseData?.translatedText || '').trim();
  if (!translated) throw new TranslateError('翻译结果为空');
  return translated;
}

function splitIntoChunks(text: string): string[] {
  const sentences = text.match(/[^。！？!?；;\n]+[。！？!?；;]?|\n+/g) || [text];
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (byteLength(current + sentence) > MAX_BYTES && current) {
      chunks.push(current);
      current = sentence;
    } else {
      current += sentence;
    }
    while (byteLength(current) > MAX_BYTES) {
      const pieces = current.match(/[\s\S]{1,120}/g) || [current];
      let buffer = '';
      for (const piece of pieces) {
        if (byteLength(buffer + piece) > MAX_BYTES && buffer) {
          chunks.push(buffer);
          buffer = piece;
        } else {
          buffer += piece;
        }
      }
      current = buffer;
    }
  }
  if (current.trim()) chunks.push(current);
  return chunks.filter((c) => c.trim());
}

export async function translateText(text: string): Promise<string> {
  const cleaned = text.trim();
  if (!cleaned) return '';
  if (!/[\u4e00-\u9fff]/.test(cleaned)) return cleaned;

  const chunks = splitIntoChunks(cleaned);
  const out: string[] = [];
  for (const chunk of chunks) {
    const leading = chunk.match(/^\s*/)?.[0] ?? '';
    const trailing = chunk.match(/\s*$/)?.[0] ?? '';
    const translated = await requestChunk(chunk.trim());
    out.push(`${out.length === 0 ? leading : ' '}${translated}${trailing}`);
    await new Promise((r) => setTimeout(r, 120));
  }
  return out.join('').replace(/\s+\n/g, '\n').trim();
}

const cache = new Map<string, string>();

async function translateNode(text: string): Promise<string> {
  const cached = cache.get(text);
  if (cached) return cached;
  const translated = await translateText(text);
  cache.set(text, translated);
  return translated;
}

export async function translateHtml(html: string): Promise<string> {
  if (!html.trim()) return '';
  const tokens = html.split(/(<[^>]*>)/g);
  const output: string[] = [];
  for (const token of tokens) {
    if (!token) continue;
    if (token.startsWith('<')) {
      output.push(token);
      continue;
    }
    const core = token.trim();
    if (!core || !/[\u4e00-\u9fff]/.test(core)) {
      output.push(token);
      continue;
    }
    const leading = token.match(/^\s*/)?.[0] ?? '';
    const trailing = token.match(/\s*$/)?.[0] ?? '';
    const translated = await translateNode(core);
    output.push(`${leading}${translated}${trailing}`);
  }
  return output.join('');
}

export async function translateFields(title: string, content: string): Promise<{ titleEn: string; contentEn: string }> {
  const titleEn = await translateText(title);
  const contentEn = await translateHtml(content);
  return { titleEn, contentEn };
}
