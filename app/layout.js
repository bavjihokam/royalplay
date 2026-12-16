import "./globals.css";
import { Inter } from "next/font/google";
import { getCurrentUser } from "@/lib/auth";
import { ToastProvider } from "@/components/ui/ToastProvider";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  title: {
    default: "RoyalPlay — Live Sports Prediction Platform",
    template: "%s | RoyalPlay",
  },
  description:
    "Live sports prediction platform with real-time synced fixtures across Cricket, Football, Basketball, Hockey & Tennis, instant UPI INR wallet, and leaderboards.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RoyalPlay",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport = {
  themeColor: "#101318",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default async function RootLayout({ children }) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className={`dark ${inter.variable}`}>
      <body className="min-h-screen bg-rp-bg text-white font-sans antialiased selection:bg-rp-green/30 selection:text-white">
        <ToastProvider
          user={user}
          initialBalance={user ? user.walletBalance : null}
          initialUnread={user ? user.unreadNotifications : 0}
        >
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
