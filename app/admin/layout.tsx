import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAuthed } from '@/lib/auth';
import LogoutButton from '@/components/admin/logout-button';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAuthed())) redirect('/login');

  return (
    <div className="admin-body">
      <div className="admin-bar">
        <div className="container-wide admin-bar-inner">
          <Link href="/admin" className="brand">
            管理台
          </Link>
          <nav className="admin-nav">
            <Link href="/admin/new">写笔记</Link>
            <Link href="/admin/posts">全部笔记</Link>
            <Link href="/admin/about">站点设置</Link>
          </nav>
          <span className="admin-spacer" />
          <Link href="/" className="btn btn-ghost btn-sm" target="_blank">
            看博客
          </Link>
          <LogoutButton />
        </div>
      </div>
      <main className="container-wide admin-main">{children}</main>
    </div>
  );
}
