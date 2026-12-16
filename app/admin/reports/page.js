import { BarChart3 } from "lucide-react";
import { getAdminDashboardAnalytics } from "@/lib/queries";
import { ReportsClient } from "@/components/admin/ReportsClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Reports" };

export default async function AdminReportsPage() {
  const analytics = await getAdminDashboardAnalytics();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-rp-blue" />
          Platform Reports & Virtual Economy
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Analyze virtual coin circulation, sport engagement, and export CSV summaries.
        </p>
      </div>

      <ReportsClient analytics={analytics} />
    </div>
  );
}
