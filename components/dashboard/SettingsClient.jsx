"use client";

import { useActionState, useEffect, useState } from "react";
import { Save, Lock, Smartphone, LogOut, Loader2 } from "lucide-react";
import { updateProfileAction } from "@/app/actions/user";
import { changePasswordAction, logoutAction } from "@/app/actions/auth";
import { useAppContext } from "@/components/ui/ToastProvider";

export function SettingsClient({ user }) {
  const { toast } = useAppContext();
  const [profileState, profileDispatch, profilePending] = useActionState(
    updateProfileAction,
    null
  );
  const [passState, passDispatch, passPending] = useActionState(
    changePasswordAction,
    null
  );
  const [avatarVal, setAvatarVal] = useState(user.avatar || "");

  useEffect(() => {
    if (profileState?.ok) toast.success(profileState.message);
    if (profileState && !profileState.ok) toast.error(profileState.error);
  }, [profileState, toast]);

  useEffect(() => {
    if (passState?.ok) toast.success(passState.message);
    if (passState && !passState.ok) toast.error(passState.error);
  }, [passState, toast]);

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 120 * 1024) {
      toast.error("Please select an image smaller than 120KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarVal(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Profile & Notifications */}
      <form action={profileDispatch} className="rp-card p-5 space-y-4">
        <h2 className="text-base font-bold text-white">
          Profile & Notification Preferences
        </h2>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">
            Profile Photo URL or Upload
          </label>
          <input
            type="text"
            name="avatar"
            value={avatarVal}
            onChange={(e) => setAvatarVal(e.target.value)}
            placeholder="https://... or upload below"
            className="rp-input"
          />
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleAvatarUpload}
            className="text-xs text-rp-muted file:mr-3 file:rounded-lg file:border-0 file:bg-rp-surface file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-rp-muted block">
            Bio
          </label>
          <textarea
            name="bio"
            rows={3}
            defaultValue={user.bio || ""}
            maxLength={240}
            placeholder="Tell other predictors your favorite sports..."
            className="rp-input"
          />
        </div>

        <div className="space-y-2.5 pt-2 border-t border-rp-border">
          <p className="text-xs font-bold text-white">Notification Settings</p>
          <label className="flex items-center justify-between text-xs text-rp-muted">
            <span>In-App Notifications</span>
            <input
              type="checkbox"
              name="inApp"
              defaultChecked={user.notificationPrefs?.inApp !== false}
              className="accent-rp-green w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between text-xs text-rp-muted">
            <span>Match Kickoff & Settlement Alerts</span>
            <input
              type="checkbox"
              name="matchAlerts"
              defaultChecked={user.notificationPrefs?.matchAlerts !== false}
              className="accent-rp-green w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between text-xs text-rp-muted">
            <span>Optional Browser Push Alerts</span>
            <input
              type="checkbox"
              name="browserPush"
              defaultChecked={Boolean(user.notificationPrefs?.browserPush)}
              className="accent-rp-green w-4 h-4"
            />
          </label>
        </div>

        <button type="submit" disabled={profilePending} className="rp-btn-primary">
          {profilePending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Profile
        </button>
      </form>

      {/* Security & PWA */}
      <div className="space-y-6">
        <form action={passDispatch} className="rp-card p-5 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-rp-blue" />
            Change Password
          </h2>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Current Password
            </label>
            <input
              type="password"
              name="currentPassword"
              required
              className="rp-input"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              New Password (8+ chars, letters & numbers)
            </label>
            <input
              type="password"
              name="newPassword"
              required
              minLength={8}
              className="rp-input"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-rp-muted block">
              Confirm New Password
            </label>
            <input
              type="password"
              name="confirmPassword"
              required
              minLength={8}
              className="rp-input"
            />
          </div>
          <button type="submit" disabled={passPending} className="rp-btn-blue">
            {passPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            Update Password
          </button>
        </form>

        <div className="rp-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-rp-green" />
            Android PWA Installation
          </h2>
          <p className="text-xs text-rp-muted leading-relaxed">
            RoyalPlay is an installable Progressive Web App. In Android Chrome,
            tap the browser menu (⋮) and choose{" "}
            <strong className="text-white">Install app</strong> or{" "}
            <strong className="text-white">Add to Home screen</strong> for
            full-screen mobile navigation. Private wallet and account routes are
            never cached offline for your security.
          </p>
          <form action={logoutAction} className="pt-2 border-t border-rp-border">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-rp-red/15 border border-rp-red/40 hover:bg-rp-red/25 px-4 py-2 text-xs font-bold text-rp-red transition"
            >
              <LogOut className="w-4 h-4" />
              Sign Out of RoyalPlay
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
