import { redirect } from 'next/navigation';
import { isAuthed } from '@/lib/auth';
import LoginForm from '@/components/admin/login-form';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await isAuthed()) redirect('/admin/new');

  return (
    <div className="login-wrap">
      <LoginForm />
    </div>
  );
}
