import { AdminAuthProvider, useAdminAuth } from '../../context/AdminAuthContext';
import { AdminDashboardShell } from './AdminDashboardShell';
import { AdminLoginPage } from './AdminLoginPage';

function AdminGate() {
  const { authStatus } = useAdminAuth();

  if (authStatus === 'authorized') {
    return <AdminDashboardShell />;
  }

  return <AdminLoginPage />;
}

export function AdminPage() {
  return (
    <AdminAuthProvider>
      <AdminGate />
    </AdminAuthProvider>
  );
}
