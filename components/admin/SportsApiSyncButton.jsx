"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { adminSyncSportsApiAction } from "@/app/actions/payments";
import { useAppContext } from "@/components/ui/ToastProvider";

export function SportsApiSyncButton({ className = "rp-btn-ghost text-xs" }) {
  const router = useRouter();
  const { toast } = useAppContext();
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);
    const res = await adminSyncSportsApiAction();
    setSyncing(false);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error || res.message || "Sports API sync failed.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleSync}
      disabled={syncing}
      className={className}
    >
      <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
      {syncing ? "Syncing Sports API..." : "Sync Live Sports API"}
    </button>
  );
}
