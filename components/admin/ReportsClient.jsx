"use client";

import { Download } from "lucide-react";
import { AdminCharts } from "@/components/admin/AdminCharts";
import { formatINR } from "@/lib/utils";

export function ReportsClient({ analytics }) {
  const downloadCsv = () => {
    const rows = [
      ["Metric", "Value"],
      ["Total Users", analytics.users.total],
      ["Active Users", analytics.users.active],
      ["Suspended Users", analytics.users.suspended],
      ["Total Matches", analytics.matches.total],
      ["Live Matches", analytics.matches.live],
      ["Upcoming Matches", analytics.matches.upcoming],
      ["Completed Matches", analytics.matches.completed],
      ["Total Predictions", analytics.predictions.total],
      ["Pending Predictions", analytics.predictions.pending],
      ["Won Predictions", analytics.predictions.won],
      ["Lost Predictions", analytics.predictions.lost],
      ["Voided Predictions", analytics.predictions.voided],
      ["Total INR Wallet Balances", analytics.economy.coinsInCirculation],
      ["Total Deposited (INR)", analytics.economy.totalDeposited],
      ["Total Withdrawn (INR)", analytics.economy.totalWithdrawn],
      ["Total Payouts Credited (INR)", analytics.economy.totalRewards],
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c)}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `royalplay-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button type="button" onClick={downloadCsv} className="rp-btn-blue text-xs">
          <Download className="w-4 h-4" />
          Export CSV Summary
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted">Total Wallet Balances</p>
          <p className="text-xl font-black text-rp-green mt-1">
            {formatINR(analytics.economy.coinsInCirculation)}
          </p>
        </div>
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted">Total UPI Deposits</p>
          <p className="text-xl font-black text-white mt-1">
            {formatINR(analytics.economy.totalDeposited)}
          </p>
        </div>
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted">Total Payouts Withdrawn</p>
          <p className="text-xl font-black text-rp-blue mt-1">
            {formatINR(analytics.economy.totalWithdrawn)}
          </p>
        </div>
        <div className="rp-card p-4">
          <p className="text-xs text-rp-muted">Total Prediction Winnings</p>
          <p className="text-xl font-black text-rp-green mt-1">
            {formatINR(analytics.economy.totalRewards)}
          </p>
        </div>
      </div>

      <AdminCharts
        predictionsBySport={analytics.charts.predictionsBySport}
        predictionOutcomes={analytics.charts.predictionOutcomes}
      />

      <div className="rp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-rp-border">
          <h2 className="text-sm font-bold">Sport Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-rp-surface border-b border-rp-border text-rp-muted uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Sport</th>
                <th className="px-4 py-3 text-right">Total Predictions</th>
                <th className="px-4 py-3 text-right">INR Staked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rp-border">
              {analytics.charts.predictionsBySport.map((row) => (
                <tr key={row.sport}>
                  <td className="px-4 py-3 font-bold text-white">{row.sport}</td>
                  <td className="px-4 py-3 text-right text-slate-200">
                    {row.predictions}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-rp-green">
                    {formatINR(row.staked)}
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
