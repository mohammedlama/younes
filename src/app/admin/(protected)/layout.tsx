import { redirect } from 'next/navigation';
import { getVerifiedAdmin } from '@/lib/auth/authorization';
import { AdminShell } from '@/components/admin/AdminShell';
import '../admin.css';

export const dynamic = 'force-dynamic';

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    redirect('/admin/login');
  }

  return (
    <AdminShell adminEmail={admin.email} adminName={admin.profile.full_name || 'YOUNES'}>
      {children}
    </AdminShell>
  );
}
