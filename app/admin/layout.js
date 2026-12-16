import { requireAdmin } from "@/lib/auth";
import { AdminShellClient } from "@/components/admin/AdminShellClient";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  // Server-side RBAC enforcement on EVERY admin route
  const adminUser = await requireAdmin();

  return (
    <AdminShellClient adminUser={adminUser}>{children}</AdminShellClient>
  );
}
