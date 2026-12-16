import Link from "next/link";
import { WifiOff, RefreshCw, Home } from "lucide-react";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-rp-bg flex items-center justify-center p-4">
      <div className="rp-card max-w-md w-full p-7 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rp-blue/15 border border-rp-blue/40 flex items-center justify-center mx-auto">
          <WifiOff className="w-7 h-7 text-rp-blue" />
        </div>
        <h1 className="text-2xl font-black text-white">You&apos;re Offline</h1>
        <p className="text-sm text-rp-muted leading-relaxed">
          RoyalPlay requires an active network connection to fetch live sports
          scores, virtual wallet balances, and submit server-verified
          predictions. Private account data is intentionally not cached offline.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link href="/" className="rp-btn-primary">
            <RefreshCw className="w-4 h-4" />
            Retry Connection
          </Link>
          <Link href="/sports" className="rp-btn-ghost">
            <Home className="w-4 h-4" />
            Sports
          </Link>
        </div>
      </div>
    </div>
  );
}
