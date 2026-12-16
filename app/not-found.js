import Link from "next/link";
import { Compass, Home, Radio } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="rp-card max-w-md w-full p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rp-blue/15 border border-rp-blue/30 flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7 text-rp-blue" />
        </div>
        <h1 className="text-2xl font-extrabold">Page Not Found</h1>
        <p className="text-sm text-rp-muted">
          The match, sport, or page you requested could not be found on RoyalPlay.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link href="/" className="rp-btn-primary">
            <Home className="w-4 h-4" />
            Dashboard
          </Link>
          <Link href="/live" className="rp-btn-blue">
            <Radio className="w-4 h-4" />
            Live Matches
          </Link>
        </div>
      </div>
    </div>
  );
}
