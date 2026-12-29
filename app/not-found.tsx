import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container" style={{ padding: '120px 24px', textAlign: 'center' }}>
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 30, margin: '0 0 10px' }}>404</h1>
      <p className="muted" style={{ marginBottom: 20 }}>
        这一页不见了。
      </p>
      <Link href="/" className="btn btn-ghost">
        返回首页
      </Link>
    </div>
  );
}
