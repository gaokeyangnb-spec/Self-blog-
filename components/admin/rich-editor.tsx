'use client';

import { useEffect, useRef, useState } from 'react';

async function uploadImage(file: File): Promise<string> {
  const data = new FormData();
  data.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body: data });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error || '图片上传失败');
  return json.url;
}

function cleanPastedHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,iframe,meta,link,object').forEach((node) => node.remove());
  doc.querySelectorAll('*').forEach((node) => {
    for (const attr of Array.from(node.attributes)) {
      if (!['href', 'src', 'alt'].includes(attr.name)) node.removeAttribute(attr.name);
    }
  });
  return doc.body.innerHTML;
}

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
};

export default function RichEditor({ value, onChange, placeholder, minHeight }: Props) {
  const areaRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const initialHtml = useRef(value || '');
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [, setTick] = useState(0);
  const refresh = () => setTick((tick) => tick + 1);

  const updateEmpty = () => {
    const el = areaRef.current;
    if (!el) return;
    const text = (el.textContent || '').trim();
    const hasBlock = Boolean(el.querySelector('img,hr,h1,h2,h3,blockquote,pre,ul,ol'));
    el.classList.toggle('is-empty', !text && !hasBlock);
  };

  const emit = () => {
    const el = areaRef.current;
    if (!el) return;
    updateEmpty();
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('img.is-selected').forEach((node) => node.classList.remove('is-selected'));
    onChange(clone.innerHTML);
  };

  useEffect(() => {
    const el = areaRef.current;
    if (el && initialHtml.current) el.innerHTML = initialHtml.current;
    updateEmpty();
    const onSelectionChange = () => {
      const node = areaRef.current;
      const selection = window.getSelection();
      if (node && selection?.anchorNode && node.contains(selection.anchorNode)) refresh();
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, []);

  const exec = (command: string, arg?: string) => {
    areaRef.current?.focus();
    document.execCommand(command, false, arg);
    emit();
    refresh();
  };

  const insertFiles = async (files: File[]) => {
    for (const file of files) {
      try {
        const url = await uploadImage(file);
        const el = areaRef.current;
        el?.focus();
        document.execCommand(
          'insertHTML',
          false,
          `<img src="${url}" alt="" style="display:block;max-width:100%;margin:1.4em auto;" />`,
        );
        emit();
      } catch (error) {
        alert(error instanceof Error ? error.message : '图片上传失败');
      }
    }
  };

  const clearImageSelection = () => {
    areaRef.current?.querySelectorAll('img.is-selected').forEach((node) => node.classList.remove('is-selected'));
    setImage(null);
  };

  const handleAreaClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.tagName === 'IMG') {
      areaRef.current?.querySelectorAll('img.is-selected').forEach((node) => node.classList.remove('is-selected'));
      target.classList.add('is-selected');
      setImage(target as HTMLImageElement);
    } else if (image) {
      clearImageSelection();
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const files = Array.from(event.clipboardData.files || []).filter((file) => file.type.startsWith('image/'));
    if (files.length) {
      event.preventDefault();
      void insertFiles(files);
      return;
    }
    const html = event.clipboardData.getData('text/html');
    const text = event.clipboardData.getData('text/plain');
    if (html) {
      event.preventDefault();
      document.execCommand('insertHTML', false, cleanPastedHtml(html));
      emit();
    } else if (text) {
      event.preventDefault();
      document.execCommand('insertText', false, text);
      emit();
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    const files = Array.from(event.dataTransfer.files || []).filter((file) => file.type.startsWith('image/'));
    if (!files.length) return;
    event.preventDefault();
    areaRef.current?.focus();
    void insertFiles(files);
  };

  const imageAlign = (align: 'left' | 'center' | 'right') => {
    if (!image) return;
    image.style.display = 'block';
    image.style.marginTop = '1.4em';
    image.style.marginBottom = '1.4em';
    image.style.marginLeft = align === 'left' ? '0' : 'auto';
    image.style.marginRight = align === 'right' ? '0' : 'auto';
    emit();
  };

  const imageResize = (width: string) => {
    if (!image) return;
    image.style.width = width;
    image.style.height = 'auto';
    emit();
  };

  const imageMove = (direction: -1 | 1) => {
    const el = areaRef.current;
    if (!el || !image) return;
    let block: HTMLElement = image;
    while (block.parentElement && block.parentElement !== el) block = block.parentElement;
    const sibling = direction === -1 ? block.previousElementSibling : block.nextElementSibling;
    if (!sibling) return;
    if (direction === -1) sibling.before(block);
    else sibling.after(block);
    image.scrollIntoView({ block: 'nearest' });
    emit();
  };

  const imageRemove = () => {
    if (!image) return;
    image.remove();
    clearImageSelection();
    emit();
  };

  const commandState = (command: string): boolean => {
    try {
      return document.queryCommandState(command);
    } catch {
      return false;
    }
  };

  const blockName = (): string => {
    try {
      return String(document.queryCommandValue('formatBlock')).toLowerCase();
    } catch {
      return '';
    }
  };

  const currentBlock = blockName();
  const tools: Array<{ label: string; title: string; active?: boolean; run: () => void } | 'sep'> = [
    { label: 'B', title: '加粗', active: commandState('bold'), run: () => exec('bold') },
    { label: 'I', title: '斜体', active: commandState('italic'), run: () => exec('italic') },
    { label: 'S', title: '删除线', active: commandState('strikeThrough'), run: () => exec('strikeThrough') },
    'sep',
    { label: 'H2', title: '大标题', active: currentBlock === 'h2', run: () => exec('formatBlock', currentBlock === 'h2' ? '<p>' : '<h2>') },
    { label: 'H3', title: '小标题', active: currentBlock === 'h3', run: () => exec('formatBlock', currentBlock === 'h3' ? '<p>' : '<h3>') },
    { label: '正文', title: '恢复为正文段落', run: () => exec('formatBlock', '<p>') },
    'sep',
    { label: '“', title: '引用', active: currentBlock === 'blockquote', run: () => exec('formatBlock', currentBlock === 'blockquote' ? '<p>' : '<blockquote>') },
    { label: '•', title: '无序列表', active: commandState('insertUnorderedList'), run: () => exec('insertUnorderedList') },
    { label: '1.', title: '有序列表', active: commandState('insertOrderedList'), run: () => exec('insertOrderedList') },
    { label: '</>', title: '代码块', active: currentBlock === 'pre', run: () => exec('formatBlock', currentBlock === 'pre' ? '<p>' : '<pre>') },
    'sep',
    {
      label: '链接',
      title: '给选中的文字加链接',
      run: () => {
        const url = window.prompt('链接地址', 'https://');
        if (!url || url === 'https://') return;
        exec('createLink', url.trim());
      },
    },
    { label: '图片', title: '上传本地图片', run: () => fileRef.current?.click() },
    { label: '—', title: '分隔线', run: () => exec('insertHorizontalRule') },
    { label: '清除', title: '清除选中文字的格式', run: () => { exec('removeFormat'); exec('formatBlock', '<p>'); } },
    'sep',
    { label: '↶', title: '撤销', run: () => exec('undo') },
    { label: '↷', title: '重做', run: () => exec('redo') },
  ];

  return (
    <div className="editor-wrap">
      <div
        ref={areaRef}
        className="editor-area prose is-empty"
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        data-placeholder={placeholder || '开始写这一篇…'}
        style={minHeight ? { minHeight } : undefined}
        onInput={emit}
        onBlur={emit}
        onClick={handleAreaClick}
        onPaste={handlePaste}
        onDrop={handleDrop}
        onKeyUp={refresh}
      />

      {image ? (
        <div className="img-tools">
          <span className="muted" style={{ marginRight: 4 }}>图片</span>
          {(['left', 'center', 'right'] as const).map((align) => (
            <button key={align} type="button" className="tb-btn" onClick={() => imageAlign(align)}>
              {align === 'left' ? '居左' : align === 'center' ? '居中' : '居右'}
            </button>
          ))}
          <span className="tb-sep" />
          {['25%', '50%', '75%', '100%'].map((width) => (
            <button key={width} type="button" className="tb-btn" onClick={() => imageResize(width)}>
              {width}
            </button>
          ))}
          <span className="tb-sep" />
          <button type="button" className="tb-btn" onClick={() => imageMove(-1)}>上移</button>
          <button type="button" className="tb-btn" onClick={() => imageMove(1)}>下移</button>
          <span className="tb-sep" />
          <button type="button" className="tb-btn tb-danger" onClick={imageRemove}>删除图片</button>
          <span className="muted" style={{ marginLeft: 'auto' }}>点空白处取消选择</span>
        </div>
      ) : null}

      <div className="editor-toolbar editor-toolbar-bottom">
        {tools.map((tool, index) =>
          tool === 'sep' ? (
            <span key={`sep-${index}`} className="tb-sep" />
          ) : (
            <button
              key={tool.label}
              type="button"
              className="tb-btn"
              title={tool.title}
              data-active={tool.active ? 'true' : 'false'}
              onMouseDown={(event) => event.preventDefault()}
              onClick={tool.run}
            >
              {tool.label}
            </button>
          ),
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            const files = Array.from(event.target.files || []);
            if (files.length) void insertFiles(files);
            event.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
