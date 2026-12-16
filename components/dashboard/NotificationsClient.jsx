"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, BellRing, Check, ExternalLink } from "lucide-react";
import {
  markNotificationReadAction,
  markAllNotificationsReadAction,
} from "@/app/actions/user";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatDateTime } from "@/lib/utils";
import { EmptyState } from "@/components/ui/Skeletons";

export function NotificationsClient({ initialNotifications = [] }) {
  const [items, setItems] = useState(initialNotifications);
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState(null);
  const [pushStatus, setPushStatus] = useState(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      return Notification.permission;
    }
    return "unsupported";
  });
  const { setUnreadCount, toast } = useAppContext();

  const handleMarkRead = async (id) => {
    setBusyId(id);
    const res = await markNotificationReadAction(id);
    setBusyId(null);
    if (res.ok) {
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const handleMarkAll = async () => {
    setBusyId("all");
    const res = await markAllNotificationsReadAction();
    setBusyId(null);
    if (res.ok) {
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read.");
    }
  };

  const requestPush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.info("Browser notifications are not supported on this device.");
      return;
    }
    const perm = await Notification.requestPermission();
    setPushStatus(perm);
    if (perm === "granted") {
      toast.success("Browser notifications enabled.");
    } else {
      toast.info("Browser notification permission was not granted.");
    }
  };

  const displayed =
    filter === "unread" ? items.filter((n) => !n.isRead) : items;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
              filter === "all"
                ? "bg-rp-green text-[#06140E] border-rp-green"
                : "bg-rp-surface text-rp-muted border-rp-border"
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
              filter === "unread"
                ? "bg-rp-blue text-white border-rp-blue"
                : "bg-rp-surface text-rp-muted border-rp-border"
            }`}
          >
            Unread ({items.filter((i) => !i.isRead).length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {pushStatus !== "unsupported" && pushStatus !== "granted" ? (
            <button
              type="button"
              onClick={requestPush}
              className="rp-btn-ghost text-xs py-2"
            >
              <BellRing className="w-3.5 h-3.5 text-rp-blue" />
              Enable Browser Alerts
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleMarkAll}
            disabled={busyId === "all" || items.every((i) => i.isRead)}
            className="rp-btn-primary text-xs py-2"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark All Read
          </button>
        </div>
      </div>

      {displayed.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={
            filter === "unread"
              ? "All Caught Up!"
              : "No Notifications Yet"
          }
          description="Match kickoff alerts, settled predictions, virtual rewards, and announcements will appear here."
          actionLabel="Explore Live Matches"
          actionHref="/live"
        />
      ) : (
        <div className="space-y-2.5">
          {displayed.map((n) => (
            <div
              key={n.id}
              className={`rp-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.isRead ? "border-rp-green/40 bg-[#1B272D]" : ""
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  {!n.isRead ? (
                    <span className="w-2 h-2 rounded-full bg-rp-green shrink-0" />
                  ) : null}
                  <h3 className="text-sm font-bold text-white">{n.title}</h3>
                  <span className="text-[10px] text-rp-muted">
                    {formatDateTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-rp-muted leading-relaxed">
                  {n.message}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link ? (
                  <Link href={n.link} className="rp-btn-ghost py-1.5 px-3 text-xs">
                    Open
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                ) : null}
                {!n.isRead ? (
                  <button
                    type="button"
                    disabled={busyId === n.id}
                    onClick={() => handleMarkRead(n.id)}
                    className="rp-btn-blue py-1.5 px-3 text-xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Read
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
