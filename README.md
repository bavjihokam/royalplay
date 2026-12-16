# RoyalPlay — Live Sports Prediction Platform (INR UPI + Multi-Sport API)

RoyalPlay is a full-stack, mobile-first sports prediction platform built with **Next.js 16.5 App Router (JavaScript ONLY)**, **MongoDB Native Driver (`MongoClient`)**, **Server Actions**, **Tailwind CSS v3**, **Manual UPI INR (`₹`) Deposit & Withdrawal System**, **Live Multi-Sport API Sync**, and **Android PWA support**.

## Key Features
- **Live Multi-Sport API Engine (`services/sports-api.js`)**: Automatically syncs live, upcoming, and completed fixtures with official team logos, scores, stadiums, and auto-generated prediction markets across Football (EPL, La Liga, UCL, Europa League, Serie A, Bundesliga, Ligue 1), Basketball (NBA), Hockey (NHL), Cricket (BBL, IPL), and Tennis (ATP/WTA). Optional free keys supported for `FOOTBALL_DATA_API_KEY`, `CRICKET_DATA_API_KEY`, and `THESPORTSDB_API_KEY`.
- **Manual UPI Deposit & Admin-Approved Withdrawals (INR ₹)**:
  - `/deposit`: Dynamic scannable UPI QR Code (`upi://pay`), Copy UPI ID, Android UPI App deep-link, unique 12-digit UTR verification (duplicate UTR blocked at MongoDB unique index), and optional screenshot proof upload.
  - `/withdraw`: UPI ID & Bank IMPS/NEFT requests with atomic `lockedBalance` hold to prevent double-spend.
  - `/admin/deposits` & `/admin/withdrawals`: Idempotent Approve & Credit, Payout UTR confirmation, or Reject & Refund with immutable audit logs (`admin_logs`).
- **Atomic Prediction & Idempotent Settlement Engine**: Server-side stake validation, MongoDB transaction-safe deductions, idempotent market settlement preview & payout (zero double rewards), and immutable ledger (`virtual_transactions`).
- **Security & RBAC**: `bcryptjs` password hashing, HMAC-SHA256 `HttpOnly` signed sessions backed by MongoDB user status checks, rate limiting, middleware + server-side RBAC for `user`, `admin`, and `super_admin`.
- **Android PWA**: Installable Web App Manifest, Service Worker (never caches private wallet/payment/admin routes), generated PNG icons, and `/offline` fallback.

## Local Setup
1. Copy `.env.example` to `.env.local` and configure `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET`, and `ADMIN_SETUP_SECRET`.
2. Install dependencies & bootstrap admin:
   ```bash
   pnpm install
   pnpm run create-admin
   ```
3. Build and run:
   ```bash
   pnpm run build
   pnpm run start
   ```
4. Verify end-to-end:
   ```bash
   pnpm run verify
   ```
