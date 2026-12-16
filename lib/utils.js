export function roundCoins(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

export function calculatePotentialReward(points, multiplier) {
  return roundCoins(Number(points) * Number(multiplier));
}

export function calculateNetResult(potentialReward, points) {
  return roundCoins(Number(potentialReward) - Number(points));
}

export const CURRENCY_SYMBOL = "₹";
export const CURRENCY_CODE = "INR";

export function formatCoins(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return "0";
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatINR(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return "₹0";
  const sign = num < 0 ? "-" : "";
  return `${sign}₹${formatCoins(Math.abs(num))}`;
}

export function formatDateTime(value) {
  if (!value) return "TBD";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "TBD";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatRelativeTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diffMs = d.getTime() - Date.now();
  const absSec = Math.round(Math.abs(diffMs) / 1000);
  if (absSec < 60) return diffMs >= 0 ? "Starting soon" : "Just now";
  const absMin = Math.round(absSec / 60);
  if (absMin < 60) return diffMs >= 0 ? `In ${absMin}m` : `${absMin}m ago`;
  const absHr = Math.round(absMin / 60);
  if (absHr < 24) return diffMs >= 0 ? `In ${absHr}h` : `${absHr}h ago`;
  const absDay = Math.round(absHr / 24);
  return diffMs >= 0 ? `In ${absDay}d` : `${absDay}d ago`;
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function getInitials(name) {
  const parts = String(name || "RP")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "RP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function dataSourceLabel(source) {
  switch (source) {
    case "official_api":
      return "Official Live Feed";
    case "admin_managed":
      return "Admin Managed";
    default:
      return "Live Feed";
  }
}
