import { FileSearch, Search } from "lucide-react";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { serializeDoc } from "@/lib/db-utils";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Audit Logs" };

export default async function AdminAuditLogsPage({ searchParams }) {
  const sp = await searchParams;
  const q = (sp?.q || "").trim();

  const db = await getDb();
  const filter = {};
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { action: regex },
      { adminUsername: regex },
      { targetType: regex },
      { reason: regex },
    ];
  }

  const rawLogs = await db
    .collection(COLLECTIONS.ADMIN_LOGS)
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(150)
    .toArray();
  const logs = serializeDoc(rawLogs);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <FileSearch className="w-6 h-6 text-rp-green" />
          Immutable Admin Audit Logs ({logs.length})
        </h1>
        <p className="text-sm text-rp-muted mt-1">
          Every administrative mutation, settlement, coin adjustment, and account action is recorded permanently.
        </p>
      </div>

      <form method="GET" className="rp-card p-4 flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-rp-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search by action, admin username, target type, or reason..."
            className="rp-input pl-9"
          />
        </div>
        <button type="submit" className="rp-btn-blue">
          Search
        </button>
      </form>

      <div className="rp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Reason / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-rp-cardHover/40 align-top">
                  <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                    {formatDateTime(log.createdAt)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-bold text-white">{log.adminUsername}</p>
                    <p className="text-[10px] uppercase text-rp-blue">
                      {log.adminRole}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-rp-green font-semibold whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="text-white font-semibold">{log.targetType}</p>
                    <p className="text-[10px] text-rp-muted font-mono">
                      {log.targetId || "global"}
                    </p>
                  </td>
                  <td className="px-4 py-3 space-y-1 max-w-md">
                    {log.reason ? (
                      <p className="text-slate-200">{log.reason}</p>
                    ) : null}
                    {log.after ? (
                      <pre className="text-[10px] text-rp-muted bg-rp-bg border border-rp-border rounded-lg p-2 overflow-x-auto max-w-sm">
                        {JSON.stringify(log.after)}
                      </pre>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
