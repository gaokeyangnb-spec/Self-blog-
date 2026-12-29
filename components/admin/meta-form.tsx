'use client';

import { useState } from 'react';
import type { Meta } from '@/lib/types';
import RichEditor from './rich-editor';

export default function MetaForm({ meta }: { meta: Meta }) {
  const [siteTitle, setSiteTitle] = useState(meta.siteTitle);
  const [siteSubtitle, setSiteSubtitle] = useState(meta.siteSubtitle);
  const [siteTitleEn, setSiteTitleEn] = useState(meta.siteTitleEn);
  const [siteSubtitleEn, setSiteSubtitleEn] = useState(meta.siteSubtitleEn);
  const [aboutZh, setAboutZh] = useState(meta.about.zh);
  const [aboutEn, setAboutEn] = useState(meta.about.en);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/meta', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteTitle, siteSubtitle, siteTitleEn, siteSubtitleEn, about: { zh: aboutZh, en: aboutEn } }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || '保存失败');
      setMessage({ kind: 'ok', text: '已保存' });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof Error ? error.message : '保存失败' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {message ? <div className={`notice ${message.kind === 'ok' ? 'notice-ok' : 'notice-error'}`}>{message.text}</div> : null}

      <div className="admin-card">
        <h3>站点信息</h3>
        <div className="field">
          <label>站点标题</label>
          <input className="input" value={siteTitle} onChange={(e) => setSiteTitle(e.target.value)} />
        </div>
        <div className="field">
          <label>一句话介绍</label>
          <input className="input" value={siteSubtitle} onChange={(e) => setSiteSubtitle(e.target.value)} />
        </div>
        <div className="field">
          <label>站点标题（英文）</label>
          <input className="input" value={siteTitleEn} onChange={(e) => setSiteTitleEn(e.target.value)} placeholder="Kyle Gao" />
        </div>
        <div className="field">
          <label>一句话介绍（英文）</label>
          <input className="input" value={siteSubtitleEn} onChange={(e) => setSiteSubtitleEn(e.target.value)} />
        </div>
      </div>

      <div className="admin-card">
        <h3>关于页 · 中文</h3>
        <RichEditor value={aboutZh} onChange={setAboutZh} placeholder="介绍一下自己…" minHeight={200} />
      </div>

      <div className="admin-card">
        <h3>关于页 · 英文</h3>
        <RichEditor value={aboutEn} onChange={setAboutEn} placeholder="About me in English" minHeight={200} />
      </div>

      <div className="save-bar">
        <button className="btn" type="button" onClick={save} disabled={saving}>
          {saving ? '保存中…' : '保存'}
        </button>
      </div>
      <div style={{ height: 40 }} />
    </div>
  );
}
