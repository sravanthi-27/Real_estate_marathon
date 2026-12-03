import { redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { getAdminSession } from '@/server/admin/auth';
import { ADMIN_NAV, PERMISSIONS } from '@/config/admin';
import AdminShell from '@/components/admin/AdminShell';

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminPanelLayout({ children }) {
  const token = cookies().get('rem-admin-session')?.value;
  const session = await getAdminSession(token);
  if (!session) redirect('/admin/login');
  const pathname = headers().get('x-admin-pathname') || '';
  if (pathname !== '/admin/forbidden') {
    const navItem = ADMIN_NAV
      .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
      .sort((left, right) => right.href.length - left.href.length)[0];
    if (navItem && !PERMISSIONS[navItem.permission]?.includes(session.admin.role)) {
      redirect('/admin/forbidden');
    }
  }
  const setupRequired = session.admin.mustChangePassword
    || (session.admin.role === 'super_admin' && !session.admin.totpConfirmed);
  if (setupRequired && pathname !== '/admin/account') {
    redirect('/admin/account');
  }
  return (
    <AdminShell title="Admin" role={session.admin.role} name={session.admin.name}>
      {children}
    </AdminShell>
  );
}
