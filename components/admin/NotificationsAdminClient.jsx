"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone, Send, Loader2, Power } from "lucide-react";
import {
  adminCreateAnnouncementAction,
  adminToggleAnnouncementAction,
  adminSendUserNotificationAction,
} from "@/app/actions/admin";
import { useAppContext } from "@/components/ui/ToastProvider";
import { formatDateTime } from "@/lib/utils";

export function NotificationsAdminClient({ announcements = [], users = [] }) {
  const router = useRouter();
  const { toast } = useAppContext();
  const [busy, setBusy] = useState("");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("general");
  const [broadcastNotification, setBroadcastNotification] = useState(true);

  const [directUserId, setDirectUserId] = useState(users[0]?.id || "");
  const [directTitle, setDirectTitle] = useState("");
  const [directMsg, setDirectMsg] = useState("");

  const onPublishAnnouncement = async (e) => {
    e.preventDefault();
    setBusy("ann");
    const res = await adminCreateAnnouncementAction({
      title,
      content,
      category,
      broadcastNotification,
    });
    setBusy("");
    if (res.ok) {
      toast.success(res.message);
      setTitle("");
      setContent("");
      router.refresh();
    } else toast.error(res.error);
  };

  const onToggleAnn = async (a) => {
    setBusy(`toggle_${a.id}`);
    const res = await adminToggleAnnouncementAction({
      announcementId: a.id,
      isActive: !a.isActive,
    });
    setBusy("");
    if (res.ok) {
      toast.success("Announcement status updated.");
      router.refresh();
    } else toast.error(res.error);
  };

  const onSendDirect = async (e) => {
    e.preventDefault();
    setBusy("direct");
    const res = await adminSendUserNotificationAction({
      userId: directUserId,
      title: directTitle,
      message: directMsg,
    });
    setBusy("");
    if (res.ok) {
      toast.success(res.message);
      setDirectTitle("");
      setDirectMsg("");
    } else toast.error(res.error);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={onPublishAnnouncement} className="rp-card p-5 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-rp-green" />
            Publish Platform Announcement
          </h2>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement Headline"
            className="rp-input"
          />
          <textarea
            rows={3}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Announcement details..."
            className="rp-input"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rp-input w-auto text-xs"
            >
              <option value="general">General</option>
              <option value="match">Match Highlight</option>
              <option value="feature">Platform Feature</option>
              <option value="maintenance">Maintenance</option>
            </select>
            <label className="flex items-center gap-2 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={broadcastNotification}
                onChange={(e) => setBroadcastNotification(e.target.checked)}
                className="accent-rp-green w-4 h-4"
              />
              Also notify all active users
            </label>
          </div>
          <button type="submit" disabled={busy === "ann"} className="rp-btn-primary text-xs">
            {busy === "ann" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
            Publish Announcement
          </button>
        </form>

        <form onSubmit={onSendDirect} className="rp-card p-5 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Send className="w-4 h-4 text-rp-blue" />
            Send Direct User Notification
          </h2>
          <select
            value={directUserId}
            onChange={(e) => setDirectUserId(e.target.value)}
            className="rp-input text-xs"
            required
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username} ({u.email})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={directTitle}
            onChange={(e) => setDirectTitle(e.target.value)}
            placeholder="Notification Title"
            className="rp-input"
          />
          <textarea
            rows={3}
            required
            value={directMsg}
            onChange={(e) => setDirectMsg(e.target.value)}
            placeholder="Message to user..."
            className="rp-input"
          />
          <button type="submit" disabled={busy === "direct"} className="rp-btn-blue text-xs">
            {busy === "direct" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send Notification
          </button>
        </form>
      </div>

      {/* Existing Announcements */}
      <div className="rp-card p-5 space-y-3">
        <h2 className="text-base font-bold">
          Announcements Archive ({announcements.length})
        </h2>
        <div className="space-y-2.5">
          {announcements.map((a) => (
            <div
              key={a.id}
              className="rounded-xl bg-rp-bg border border-rp-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{a.title}</span>
                  <span className="text-[10px] uppercase text-rp-blue font-bold">
                    {a.category}
                  </span>
                  <span className="text-[10px] text-rp-muted">
                    {formatDateTime(a.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-rp-muted">{a.content}</p>
              </div>
              <button
                type="button"
                disabled={busy === `toggle_${a.id}`}
                onClick={() => onToggleAnn(a)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border shrink-0 inline-flex items-center gap-1.5 ${
                  a.isActive
                    ? "bg-rp-green/15 text-rp-green border-rp-green/40"
                    : "bg-rp-surface text-rp-muted border-rp-border"
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {a.isActive ? "Visible" : "Hidden"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
