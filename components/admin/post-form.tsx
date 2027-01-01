'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import type { Post } from '@/lib/types';
import RichEditor from './rich-editor';

type Props = {
  initial?: Post | null;
  categories: string[];
  tags: string[];
};

function today(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export default function PostForm({ initial, categories, tags }: Props) {
  const router = useRouter();

  const [title, setTitle] = useState(initial?.title || '');
  const [content, setContent] = useState(initial?.content || '');
  const [date, setDate] = useState(initial?.date || today());
  const [category, setCategory] = useState(initial?.category || '');
  const [selectedTags, setSelectedTags] = useState<string[]>(initial?.tags || []);
  const [categoryOptions, setCategoryOptions] = useState<string[]>(categories);
  const [tagOptions, setTagOptions] = useState<string[]>(tags);
  const [newCategory, setNewCategory] = useState('');
  const [newTag, setNewTag] = useState('');
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [titleEn, setTitleEn] = useState(initial?.titleEn || '');
  const [contentEn, setContentEn] = useState(initial?.contentEn || '');
  const [showEnglish, setShowEnglish] = useState(Boolean(initial?.contentEn));
  const [englishRev, setEnglishRev] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [translation, setTranslation] = useState(initial?.translation || 'none');

  const allCategories = useMemo(
    () => Array.from(new Set([...categoryOptions, ...(category ? [category] : [])])),
    [categoryOptions, category],
  );
  const allTags = useMemo(() => Array.from(new Set([...tagOptions, ...selectedTags])), [tagOptions, selectedTags]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const addCategory = () => {
    const value = newCategory.trim();
    if (!value) return;
    if (!allCategories.includes(value)) setCategoryOptions((prev) => [...prev, value]);
    setCategory(value);
    setNewCategory('');
  };

  const addTag = () => {
    const value = newTag.trim().replace(/^#/, '');
    if (!value) return;
    if (!allTags.includes(value)) setTagOptions((prev) => [...prev, value]);
    setSelectedTags((prev) => (prev.includes(value) ? prev : [...prev, value]));
    setNewTag('');
  };

  const submit = async (draft: boolean) => {
    if (!title.trim()) {
      setMessage({ kind: 'error', text: '先写个标题吧' });
      return;
    }
    if (!content.trim() || content === '<p></p>') {
      setMessage({ kind: 'error', text: '正文还是空的' });
      return;
    }

    setSaving(true);
    setMessage({ kind: 'info', text: autoTranslate ? '正在保存并翻译为英文…' : '正在保存…' });

    const payload = {
      title,
      content,
      titleEn,
      contentEn,
      date,
      category,
      tags: selectedTags,
      draft,
      autoTranslate,
    };

    try {
      const res = await fetch(initial ? `/api/posts/${initial.id}` : '/api/posts', {
        method: initial ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        post?: Post;
        error?: string;
        translationError?: string | null;
      };
      if (!res.ok || !json.post) throw new Error(json.error || '保存失败');

      setTranslation(json.post.translation);
      setTitleEn(json.post.titleEn);
      setContentEn(json.post.contentEn);

      if (json.translationError) {
        setMessage({ kind: 'error', text: `已保存，但英文翻译失败：${json.translationError}` });
        setSaving(false);
        return;
      }

      setMessage({ kind: 'ok', text: draft ? '已存为草稿' : '已发布' });
      setSaving(false);
      router.push('/admin/posts');
      router.refresh();
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : '保存失败' });
      setSaving(false);
    }
  };

  const retranslate = async () => {
    if (!initial) {
      setMessage({ kind: 'info', text: '先保存一次，再点重新翻译' });
      return;
    }
    setMessage({ kind: 'info', text: '正在重新翻译…' });
    try {
      const res = await fetch(`/api/posts/${initial.id}/translate`, { method: 'POST' });
      const json = (await res.json().catch(() => ({}))) as { post?: Post; error?: string };
      if (!res.ok || !json.post) throw new Error(json.error || '翻译失败');
      setTitleEn(json.post.titleEn);
      setContentEn(json.post.contentEn);
      setTranslation('ok');
      setEnglishRev((v) => v + 1);
      setMessage({ kind: 'ok', text: '英文已更新' });
    } catch (error) {
      setTranslation('failed');
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : '翻译失败' });
    }
  };

  return (
    <div>
      {message ? (
        <div className={`notice ${message.kind === 'error' ? 'notice-error' : message.kind === 'ok' ? 'notice-ok' : ''}`}>
          {message.kind === 'info' ? <span className="progress-dot" /> : null}
          {message.text}
        </div>
      ) : null}

      <div className="admin-grid">
        <div>
          <input
            className="input input-title"
            placeholder="标题"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: 10,
              margin: '20px 0 8px',
            }}
          >
            <label style={{ fontSize: 12.5, color: 'var(--text-3)', letterSpacing: '0.02em' }}>正文</label>
            <span className="muted">支持粘贴截图、拖拽图片进来，图片会自动上传</span>
          </div>

          <RichEditor value={content} onChange={setContent} placeholder="开始写这一篇…" />

          <div className="save-bar">
            <button className="btn" type="button" onClick={() => submit(false)} disabled={saving}>
              {saving ? '保存中…' : initial ? '保存修改' : '发布'}
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => submit(true)} disabled={saving}>
              存为草稿
            </button>
            {initial ? (
              <a className="btn btn-ghost" href={`/notes/${initial.id}`} target="_blank" rel="noreferrer">
                预览
              </a>
            ) : null}
            <span className="status muted">字数 {content.replace(/<[^>]+>/g, '').trim().length}</span>
          </div>
        </div>

        <aside className="side">
          <div className="admin-card">
            <h3>发布设置</h3>
            <div className="field">
              <label>日期</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>

            <div className="field">
              <label>分类</label>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">不分类</option>
                {allCategories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <div className="row-inline" style={{ marginTop: 8 }}>
                <input
                  className="input"
                  placeholder="新分类名"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCategory();
                    }
                  }}
                />
                <button className="btn btn-ghost btn-sm" type="button" onClick={addCategory}>
                  添加
                </button>
              </div>
            </div>

            <div className="field">
              <label>标签</label>
              <div className="tag-editor">
                {allTags.length === 0 ? <span className="muted">还没有标签</span> : null}
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className="tag-toggle"
                    data-active={selectedTags.includes(tag) ? 'true' : 'false'}
                    onClick={() => toggleTag(tag)}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
              <div className="row-inline" style={{ marginTop: 10 }}>
                <input
                  className="input"
                  placeholder="新标签，回车添加"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                />
                <button className="btn btn-ghost btn-sm" type="button" onClick={addTag}>
                  添加
                </button>
              </div>
            </div>
          </div>

          <div className="admin-card">
            <h3>英文版本</h3>
            <label className="switch">
              <input type="checkbox" checked={autoTranslate} onChange={(e) => setAutoTranslate(e.target.checked)} />
              保存时用中文自动生成英文
            </label>
            <div className="hint">打开后保存会用中文覆盖英文，读者点右上角 EN 即可读到英文版；一旦手动改过英文，这个开关会自动关闭。</div>

            <div style={{ marginTop: 14 }}>
              <button className="btn btn-ghost btn-sm" type="button" onClick={retranslate}>
                重新翻译
              </button>
              <button
                className="btn btn-ghost btn-sm"
                type="button"
                style={{ marginLeft: 8 }}
                onClick={() => setShowEnglish((v) => !v)}
              >
                {showEnglish ? '收起英文' : '手动查看/修改英文'}
              </button>
              <div className="hint">
                翻译状态：
                {translation === 'ok' ? '已有英文' : translation === 'failed' ? '上次翻译失败' : '还没有英文'}
              </div>
            </div>

            {showEnglish ? (
              <div style={{ marginTop: 12 }}>
                <div className="field">
                  <label>英文标题</label>
                  <input
                    className="input"
                    value={titleEn}
                    onChange={(e) => {
                      setTitleEn(e.target.value);
                      setAutoTranslate(false);
                    }}
                    placeholder="English title"
                  />
                </div>
                <label style={{ display: 'block', marginBottom: 7, fontSize: 12.5, color: 'var(--text-3)' }}>英文正文</label>
                <RichEditor
                  key={englishRev}
                  value={contentEn}
                  onChange={(html) => {
                    setContentEn(html);
                    setAutoTranslate(false);
                  }}
                  placeholder="English content"
                  minHeight={220}
                />
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
