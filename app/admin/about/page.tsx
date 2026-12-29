import { getMeta } from '@/lib/store';
import MetaForm from '@/components/admin/meta-form';

export const dynamic = 'force-dynamic';

export default async function AdminAboutPage() {
  const meta = await getMeta();
  return <MetaForm meta={meta} />;
}
