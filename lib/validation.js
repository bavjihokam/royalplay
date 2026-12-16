export function sanitizeText(value, maxLen = 200) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function sanitizeRichText(value, maxLen = 1000) {
  if (typeof value !== "string") return "";
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function sanitizeEmail(value) {
  const email = sanitizeText(value, 160).toLowerCase();
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!re.test(email)) return null;
  return email;
}

export function validateUsername(value) {
  const username = sanitizeText(value, 32);
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
    return {
      ok: false,
      error: "Username must be 3-24 characters (letters, numbers, underscore only).",
    };
  }
  return { ok: true, value: username };
}

export function validatePassword(value) {
  if (typeof value !== "string" || value.length < 8 || value.length > 100) {
    return { ok: false, error: "Password must be between 8 and 100 characters." };
  }
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return { ok: false, error: "Password must include at least one letter and one number." };
  }
  return { ok: true, value };
}

export function validatePoints(value, min = 10, max = 5000) {
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num)) {
    return { ok: false, error: "Virtual points must be a whole number." };
  }
  if (num < min) {
    return { ok: false, error: `Minimum virtual prediction entry is ${min} coins.` };
  }
  if (num > max) {
    return { ok: false, error: `Maximum virtual prediction entry is ${max} coins.` };
  }
  return { ok: true, value: num };
}

export function validateMultiplier(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 1.05 || num > 50) {
    return { ok: false, error: "Simulation multiplier must be between 1.05 and 50.00." };
  }
  return { ok: true, value: Math.round(num * 100) / 100 };
}

export function validateSafeUrl(value) {
  const str = sanitizeText(value, 500);
  if (!str) return "";
  if (str.startsWith("/") && !str.startsWith("//")) return str;
  if (str.startsWith("data:image/png;base64,") || str.startsWith("data:image/jpeg;base64,") || str.startsWith("data:image/webp;base64,")) {
    return str.slice(0, 200000);
  }
  try {
    const parsed = new URL(str);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return "";
  }
  return "";
}

export function validateAdjustmentAmount(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) {
    return { ok: false, error: "Adjustment amount must be a non-zero number." };
  }
  if (Math.abs(num) > 1000000) {
    return { ok: false, error: "Adjustment amount exceeds single operation safety limit." };
  }
  return { ok: true, value: Math.round(num * 100) / 100 };
}

export function validateInrAmount(value, min = 100, max = 100000, label = "Amount") {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return { ok: false, error: `${label} must be a valid positive INR amount.` };
  }
  const rounded = Math.round(num * 100) / 100;
  if (rounded < min) {
    return { ok: false, error: `Minimum ${label.toLowerCase()} is ₹${min}.` };
  }
  if (rounded > max) {
    return { ok: false, error: `Maximum ${label.toLowerCase()} is ₹${max}.` };
  }
  return { ok: true, value: rounded };
}

export function validateUtr(value) {
  const utr = sanitizeText(String(value || ""), 32)
    .replace(/\s+/g, "")
    .toUpperCase();
  if (!/^[A-Z0-9]{8,24}$/.test(utr)) {
    return {
      ok: false,
      error: "UTR / Transaction Reference must be 8-24 alphanumeric characters (e.g. 12-digit UPI UTR).",
    };
  }
  return { ok: true, value: utr };
}

export function validateUpiId(value) {
  const upi = sanitizeText(String(value || ""), 90).toLowerCase();
  if (!/^[a-z0-9._-]{2,64}@[a-z0-9.-]{2,32}$/.test(upi)) {
    return {
      ok: false,
      error: "Enter a valid UPI ID (e.g. username@okaxis, phone@ybl, name@paytm).",
    };
  }
  return { ok: true, value: upi };
}

export function validateBankDetails(details) {
  const holderName = sanitizeText(details?.holderName || "", 80);
  const accountNumber = sanitizeText(String(details?.accountNumber || ""), 24).replace(/\s+/g, "");
  const ifsc = sanitizeText(String(details?.ifsc || ""), 16).toUpperCase();

  if (holderName.length < 3) {
    return { ok: false, error: "Account holder name is required (min 3 characters)." };
  }
  if (!/^[0-9]{9,18}$/.test(accountNumber)) {
    return { ok: false, error: "Bank account number must be 9-18 digits." };
  }
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
    return { ok: false, error: "Enter a valid 11-character IFSC code (e.g. SBIN0001234)." };
  }
  return { ok: true, value: { holderName, accountNumber, ifsc } };
}

export function validateProofImage(value) {
  if (!value) return { ok: true, value: "" };
  const str = String(value);
  if (
    str.startsWith("data:image/png;base64,") ||
    str.startsWith("data:image/jpeg;base64,") ||
    str.startsWith("data:image/webp;base64,")
  ) {
    if (str.length > 450000) {
      return { ok: false, error: "Payment screenshot is too large (max ~300KB)." };
    }
    return { ok: true, value: str };
  }
  return { ok: false, error: "Payment proof must be a PNG, JPEG, or WebP image." };
}
