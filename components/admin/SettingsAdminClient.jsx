"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, Database, QrCode } from "lucide-react";
import { adminUpdateSettingsAction } from "@/app/actions/admin";
import { SportsApiSyncButton } from "@/components/admin/SportsApiSyncButton";
import { useAppContext } from "@/components/ui/ToastProvider";

export function SettingsAdminClient({ settings, sportsApiStatus }) {
  const router = useRouter();
  const { toast } = useAppContext();

  const [upiId, setUpiId] = useState(settings.upiId || "royalplay@upi");
  const [upiMerchantName, setUpiMerchantName] = useState(
    settings.upiMerchantName || "RoyalPlay Sports"
  );
  const [upiInstructions, setUpiInstructions] = useState(
    settings.upiInstructions || ""
  );
  const [minDeposit, setMinDeposit] = useState(String(settings.minDeposit ?? 100));
  const [maxDeposit, setMaxDeposit] = useState(String(settings.maxDeposit ?? 100000));
  const [minWithdrawal, setMinWithdrawal] = useState(
    String(settings.minWithdrawal ?? 200)
  );
  const [maxWithdrawal, setMaxWithdrawal] = useState(
    String(settings.maxWithdrawal ?? 50000)
  );
  const [welcomeBonus, setWelcomeBonus] = useState(
    String(settings.welcomeBonus ?? 100)
  );
  const [minPredictionPoints, setMinPredictionPoints] = useState(
    String(settings.minPredictionPoints ?? 10)
  );
  const [maxPredictionPoints, setMaxPredictionPoints] = useState(
    String(settings.maxPredictionPoints ?? 25000)
  );
  const [autoSyncSportsApi, setAutoSyncSportsApi] = useState(
    settings.autoSyncSportsApi !== false
  );
  const [allowRegistrations, setAllowRegistrations] = useState(
    settings.allowRegistrations !== false
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    Boolean(settings.maintenanceMode)
  );
  const [showDemoBanner, setShowDemoBanner] = useState(
    settings.showDemoBanner !== false
  );
  const [leaderboardEnabled, setLeaderboardEnabled] = useState(
    settings.leaderboardEnabled !== false
  );
  const [disclaimerText, setDisclaimerText] = useState(
    settings.disclaimerText || ""
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await adminUpdateSettingsAction({
      upiId,
      upiMerchantName,
      upiInstructions,
      minDeposit: Number(minDeposit),
      maxDeposit: Number(maxDeposit),
      minWithdrawal: Number(minWithdrawal),
      maxWithdrawal: Number(maxWithdrawal),
      welcomeBonus: Number(welcomeBonus),
      minPredictionPoints: Number(minPredictionPoints),
      maxPredictionPoints: Number(maxPredictionPoints),
      autoSyncSportsApi,
      allowRegistrations,
      maintenanceMode,
      showDemoBanner,
      leaderboardEnabled,
      disclaimerText,
    });
    setSaving(false);
    if (res.ok) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form onSubmit={handleSave} className="rp-card p-6 lg:col-span-2 space-y-6">
        {/* Manual UPI Payment Settings */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <QrCode className="w-4 h-4 text-rp-green" />
            Admin UPI Deposit &amp; Withdrawal Settings (INR ₹)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                Receiving UPI ID (used for QR Code) *
              </label>
              <input
                type="text"
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. yourname@okaxis"
                className="rp-input font-mono font-bold text-rp-green"
              />
            </div>
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                Payee / Merchant Display Name
              </label>
              <input
                type="text"
                required
                value={upiMerchantName}
                onChange={(e) => setUpiMerchantName(e.target.value)}
                className="rp-input"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-rp-muted block mb-1">
              UPI Deposit Instructions Shown to Users
            </label>
            <textarea
              rows={2}
              value={upiInstructions}
              onChange={(e) => setUpiInstructions(e.target.value)}
              className="rp-input text-xs"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-rp-muted block mb-1">Min Deposit ₹</label>
              <input
                type="number"
                min={10}
                value={minDeposit}
                onChange={(e) => setMinDeposit(e.target.value)}
                className="rp-input font-bold"
                required
              />
            </div>
            <div>
              <label className="text-xs text-rp-muted block mb-1">Max Deposit ₹</label>
              <input
                type="number"
                min={100}
                value={maxDeposit}
                onChange={(e) => setMaxDeposit(e.target.value)}
                className="rp-input font-bold"
                required
              />
            </div>
            <div>
              <label className="text-xs text-rp-muted block mb-1">Min Withdraw ₹</label>
              <input
                type="number"
                min={10}
                value={minWithdrawal}
                onChange={(e) => setMinWithdrawal(e.target.value)}
                className="rp-input font-bold"
                required
              />
            </div>
            <div>
              <label className="text-xs text-rp-muted block mb-1">Max Withdraw ₹</label>
              <input
                type="number"
                min={100}
                value={maxWithdrawal}
                onChange={(e) => setMaxWithdrawal(e.target.value)}
                className="rp-input font-bold"
                required
              />
            </div>
          </div>
        </div>

        {/* Stakes & Bonus Limits */}
        <div className="space-y-4 pt-4 border-t border-rp-border">
          <h2 className="text-base font-bold text-white">
            Prediction Stake &amp; Welcome Bonus Limits
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                Welcome Bonus (₹)
              </label>
              <input
                type="number"
                min={0}
                max={100000}
                value={welcomeBonus}
                onChange={(e) => setWelcomeBonus(e.target.value)}
                className="rp-input font-bold"
                required
              />
            </div>
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                Min Prediction Stake (₹)
              </label>
              <input
                type="number"
                min={1}
                value={minPredictionPoints}
                onChange={(e) => setMinPredictionPoints(e.target.value)}
                className="rp-input font-bold"
                required
              />
            </div>
            <div>
              <label className="text-xs text-rp-muted block mb-1">
                Max Prediction Stake (₹)
              </label>
              <input
                type="number"
                min={10}
                value={maxPredictionPoints}
                onChange={(e) => setMaxPredictionPoints(e.target.value)}
                className="rp-input font-bold"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-rp-muted block mb-1">
              Footer / Platform Disclaimer Text
            </label>
            <textarea
              rows={2}
              value={disclaimerText}
              onChange={(e) => setDisclaimerText(e.target.value)}
              className="rp-input text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-rp-border text-xs">
            <label className="flex items-center gap-2.5 text-slate-200">
              <input
                type="checkbox"
                checked={autoSyncSportsApi}
                onChange={(e) => setAutoSyncSportsApi(e.target.checked)}
                className="accent-rp-green w-4 h-4"
              />
              Auto-Sync Live Sports APIs (every 4m)
            </label>
            <label className="flex items-center gap-2.5 text-slate-200">
              <input
                type="checkbox"
                checked={allowRegistrations}
                onChange={(e) => setAllowRegistrations(e.target.checked)}
                className="accent-rp-green w-4 h-4"
              />
              Allow New User Registrations
            </label>
            <label className="flex items-center gap-2.5 text-slate-200">
              <input
                type="checkbox"
                checked={showDemoBanner}
                onChange={(e) => setShowDemoBanner(e.target.checked)}
                className="accent-rp-green w-4 h-4"
              />
              Show Live Feed &amp; UPI Header Banner
            </label>
            <label className="flex items-center gap-2.5 text-slate-200">
              <input
                type="checkbox"
                checked={leaderboardEnabled}
                onChange={(e) => setLeaderboardEnabled(e.target.checked)}
                className="accent-rp-green w-4 h-4"
              />
              Enable Public Leaderboard
            </label>
            <label className="flex items-center gap-2.5 text-amber-300 font-semibold">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="accent-amber-400 w-4 h-4"
              />
              Maintenance Mode (Pause Predictions)
            </label>
          </div>
        </div>

        <button type="submit" disabled={saving} className="rp-btn-primary">
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save UPI &amp; Platform Settings
        </button>
      </form>

      {/* Multi-Sport API Status Card */}
      <div className="rp-card p-6 space-y-4 self-start">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Database className="w-4 h-4 text-rp-green" />
          Multi-Sport Live API Feeds
        </h2>
        <div className="rounded-xl border bg-rp-green/10 border-rp-green/40 p-3.5 text-xs space-y-2">
          <p className="font-bold text-rp-green">{sportsApiStatus.label}</p>
          <ul className="space-y-1 text-slate-200 list-disc pl-4">
            {(sportsApiStatus.providers || []).map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          {sportsApiStatus.lastSyncAt ? (
            <p className="text-[11px] text-rp-muted pt-1">
              Last Sync: {new Date(sportsApiStatus.lastSyncAt).toLocaleString()}
            </p>
          ) : null}
        </div>

        <SportsApiSyncButton className="rp-btn-primary w-full text-xs" />

        <div className="text-xs text-rp-muted space-y-1.5 pt-2 border-t border-rp-border">
          <p className="font-semibold text-white">Optional Free API Keys (.env.local):</p>
          <p>
            • <code className="text-white">FOOTBALL_DATA_API_KEY</code>:{" "}
            {sportsApiStatus.optionalKeys?.footballDataConfigured
              ? "Connected"
              : "Optional (Free tier at football-data.org)"}
          </p>
          <p>
            • <code className="text-white">CRICKET_DATA_API_KEY</code>:{" "}
            {sportsApiStatus.optionalKeys?.cricketDataConfigured
              ? "Connected"
              : "Optional (Free tier at cricketdata.org)"}
          </p>
          <p>
            • <code className="text-white">THESPORTSDB_API_KEY</code>:{" "}
            {sportsApiStatus.optionalKeys?.theSportsDbKey}
          </p>
        </div>
      </div>
    </div>
  );
}
