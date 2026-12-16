"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, UserCheck, UserX, Loader2, Crown } from "lucide-react";
import {
  adminToggleUserStatusAction,
  adminChangeUserRoleAction,
} from "@/app/actions/admin";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatCoins, formatDateTime } from "@/lib/utils";

export function UsersManagerClient({ users = [], currentAdminRole = "admin" }) {
  const router = useRouter();
  const { toast } = useAppContext();
  const [busyId, setBusyId] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [reason, setReason] = useState("");
  const [targetStatus, setTargetStatus] = useState("suspended");
  const [roleTarget, setRoleTarget] = useState(null);
  const [nextRole, setNextRole] = useState("user");

  const handleStatusConfirm = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    setBusyId(selectedUser.id);
    const res = await adminToggleUserStatusAction({
      userId: selectedUser.id,
      status: targetStatus,
      reason,
    });
    setBusyId(null);
    if (res.ok) {
      toast.success(res.message);
      setSelectedUser(null);
      setReason("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  const handleRoleConfirm = async (e) => {
    e.preventDefault();
    if (!roleTarget) return;
    setBusyId(roleTarget.id);
    const res = await adminChangeUserRoleAction({
      userId: roleTarget.id,
      role: nextRole,
      reason,
    });
    setBusyId(null);
    if (res.ok) {
      toast.success(res.message);
      setRoleTarget(null);
      setReason("");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Virtual Balance</th>
                <th className="px-4 py-3 text-right">Predictions</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-rp-cardHover/40">
                  <td className="px-4 py-3">
                    <p className="font-bold text-white">{u.username}</p>
                    <p className="text-[11px] text-rp-muted">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-rp-bg border border-rp-border px-2 py-0.5 text-[10px] font-bold uppercase text-blue-300">
                      {u.role.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border ${
                        u.status === "active"
                          ? "bg-rp-green/15 text-rp-green border-rp-green/30"
                          : "bg-rp-red/15 text-rp-red border-rp-red/30"
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-extrabold text-rp-green">
                    {formatCoins(u.walletBalance)} VC
                  </td>
                  <td className="px-4 py-3 text-right text-slate-200">
                    {u.predictionCount}
                  </td>
                  <td className="px-4 py-3 text-rp-muted whitespace-nowrap">
                    {formatDateTime(u.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {u.status === "active" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedUser(u);
                            setTargetStatus("suspended");
                            setReason("");
                          }}
                          className="rounded-lg bg-rp-red/15 hover:bg-rp-red/25 border border-rp-red/40 px-2.5 py-1.5 text-[11px] font-bold text-rp-red inline-flex items-center gap-1"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedUser(u);
                            setTargetStatus("active");
                            setReason("");
                          }}
                          className="rounded-lg bg-rp-green/15 hover:bg-rp-green/25 border border-rp-green/40 px-2.5 py-1.5 text-[11px] font-bold text-rp-green inline-flex items-center gap-1"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Reactivate
                        </button>
                      )}

                      {currentAdminRole === "super_admin" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRoleTarget(u);
                            setNextRole(u.role);
                            setReason("");
                          }}
                          className="rounded-lg bg-rp-blue/15 hover:bg-rp-blue/25 border border-rp-blue/40 px-2.5 py-1.5 text-[11px] font-bold text-blue-300 inline-flex items-center gap-1"
                        >
                          <Crown className="w-3.5 h-3.5" />
                          Role
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Suspend / Reactivate Modal */}
      {selectedUser ? (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleStatusConfirm}
            className="rp-card max-w-md w-full p-5 space-y-4"
          >
            <h3 className="text-base font-bold flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
              {targetStatus === "suspended" ? "Suspend Account" : "Reactivate Account"}:{" "}
              {selectedUser.username}
            </h3>
            <p className="text-xs text-rp-muted">
              Every administrative account change is recorded permanently in{" "}
              <code className="text-white">admin_logs</code>.
            </p>
            <div>
              <label className="text-xs font-semibold text-rp-muted block mb-1">
                Mandatory Audit Reason
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Violated fair play policy / Appeal approved"
                className="rp-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rp-btn-ghost text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === selectedUser.id}
                className="rp-btn-primary text-xs"
              >
                {busyId === selectedUser.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : null}
                Confirm Action
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Super Admin Role Modal */}
      {roleTarget ? (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleRoleConfirm}
            className="rp-card max-w-md w-full p-5 space-y-4"
          >
            <h3 className="text-base font-bold">
              Update Role: {roleTarget.username}
            </h3>
            <div>
              <label className="text-xs font-semibold text-rp-muted block mb-1">
                Role
              </label>
              <select
                value={nextRole}
                onChange={(e) => setNextRole(e.target.value)}
                className="rp-input"
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-rp-muted block mb-1">
                Mandatory Audit Reason
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for role update"
                className="rp-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRoleTarget(null)}
                className="rp-btn-ghost text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === roleTarget.id}
                className="rp-btn-blue text-xs"
              >
                Save Role
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
