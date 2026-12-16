import Link from "next/link";
import { ArrowDownToLine, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DepositClient } from "@/components/wallet/DepositClient";
import { requireAuth } from "@/lib/auth";
import { getAppSettings } from "@/lib/settings";
import { getDb } from "@/lib/mongodb";
import { COLLECTIONS } from "@/models/collections";
import { toObjectId, serializeDoc } from "@/lib/db-utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Deposit INR via UPI" };

export default async function DepositPage() {
  const user = await requireAuth("/login?next=/deposit");
  const [settings, db] = await Promise.all([getAppSettings(), getDb()]);

  const requests = await db
    .collection(COLLECTIONS.DEPOSIT_REQUESTS)
    .find({ userId: toObjectId(user.id) })
    .sort({ createdAt: -1 })
    .limit(30)
    .toArray();

  return (
    <AppShell>
      <div className="space-y-2">
        <Link
          href="/wallet"
          className="inline-flex items-center gap-1.5 text-xs text-rp-muted hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to INR Wallet
        </Link>
        <h1 className="text-2xl font-black flex items-center gap-2.5">
          <ArrowDownToLine className="w-6 h-6 text-rp-green" />
          Deposit Money (Manual UPI)
        </h1>
        <p className="text-sm text-rp-muted">
          Pay via any UPI app using the official RoyalPlay QR/UPI ID and submit your UTR number for approval.
        </p>
      </div>

      <DepositClient
        settings={settings}
        initialRequests={serializeDoc(requests)}
      />
    </AppShell>
  );
}
