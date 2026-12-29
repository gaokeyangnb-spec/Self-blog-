'use client';

import Image from '@tiptap/extension-image';
import { Placeholder } from '@tiptap/extensions';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useReducer, useRef } from 'react';

async function uploadImage(file: File): Promise<string> {
  const data = new FormData();
  data.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body: data });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error || '图片上传失败');
  return json.url;
}

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
};

export default function RichEditor({ value, onChange, placeholder, minHeight }: Props) {
  const editorRef = useRef<Editor | null>(null);
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const insertFiles = async (files: File[]) => {
    for (const file of files) {
      try {
        const url = await uploadImage(file);
        editorRef.current?.chain().focus().setImage({ src: url }).run();
      } catch (error) {
        alert(error instanceof Error ? error.message : '图片上传失败');
      }
    }
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder: placeholder || '开始写点什么…' }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class: 'prose tiptap',
        'data-placeholder': placeholder || '开始写点什么…',
      },
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files || []).filter((f) => f.type.startsWith('image/'));
        if (files.length === 0) return false;
        event.preventDefault();
        void insertFiles(files);
        return true;
      },
      handleDrop: (_view, event) => {
        const dragEvent = event as DragEvent;
        const files = Array.from(dragEvent.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
        if (files.length === 0) return false;
        event.preventDefault();
        void insertFiles(files);
        return true;
      },
    },
    onUpdate: ({ editor: instance }) => {
      onChange(instance.getHTML());
    },
  });

  useEffect(() => {
    editorRef.current = editor;
    if (!editor) return;
    const handler = () => forceUpdate();
    editor.on('transaction', handler);
    editor.on('selectionUpdate', handler);
    return () => {
      editor.off('transaction', handler);
      editor.off('selectionUpdate', handler);
    };
  }, [editor]);

  if (!editor) {
    return (
      <div className="editor-wrap">
        <div className="prose" style={{ minHeight: minHeight || 380, color: 'var(--text-3)' }}>
          编辑器加载中…
        </div>
      </div>
    );
  }

  const buttons: Array<{ label: string; title: string; active?: boolean; run: () => void } | 'sep'> = [
    { label: 'B', title: '加粗', active: editor.isActive('bold'), run: () => editor.chain().focus().toggleBold().run() },
    { label: 'I', title: '斜体', active: editor.isActive('italic'), run: () => editor.chain().focus().toggleItalic().run() },
    { label: 'S', title: '删除线', active: editor.isActive('strike'), run: () => editor.chain().focus().toggleStrike().run() },
    'sep',
    { label: 'H2', title: '大标题', active: editor.isActive('heading', { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: 'H3', title: '小标题', active: editor.isActive('heading', { level: 3 }), run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    'sep',
    { label: '“', title: '引用', active: editor.isActive('blockquote'), run: () => editor.chain().focus().toggleBlockquote().run() },
    { label: '•', title: '无序列表', active: editor.isActive('bulletList'), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: '1.', title: '有序列表', active: editor.isActive('orderedList'), run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: '</>', title: '代码块', active: editor.isActive('codeBlock'), run: () => editor.chain().focus().toggleCodeBlock().run() },
    'sep',
    {
      label: '链接',
      title: '插入链接',
      active: editor.isActive('link'),
      run: () => {
        const url = window.prompt('链接地址', 'https://');
        if (!url) return;
        if (url.trim() === '' || url === 'https://') {
          editor.chain().focus().unsetLink().run();
          return;
        }
        editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
      },
    },
    { label: '图片', title: '上传本地图片', run: () => fileInputRef.current?.click() },
    { label: '—', title: '分隔线', run: () => editor.chain().focus().setHorizontalRule().run() },
    'sep',
    { label: '↶', title: '撤销', run: () => editor.chain().focus().undo().run() },
    { label: '↷', title: '重做', run: () => editor.chain().focus().redo().run() },
  ];

  return (
    <div className="editor-wrap">
      <div className="editor-toolbar">
        {buttons.map((item, index) =>
          item === 'sep' ? (
            <span key={`sep-${index}`} className="tb-sep" />
          ) : (
            <button
              key={item.label}
              type="button"
              className="tb-btn"
              title={item.title}
              data-active={item.active ? 'true' : 'false'}
              onMouseDown={(e) => e.preventDefault()}
              onClick={item.run}
            >
              {item.label}
            </button>
          ),
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            if (files.length) void insertFiles(files);
            e.target.value = '';
          }}
        />
      </div>
      <EditorContent editor={editor} style={minHeight ? { minHeight } : undefined} />
    </div>
  );
}
