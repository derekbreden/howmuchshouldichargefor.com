// Privacy helpers matching door's no-full-IP & PII-scrubbing invariants.

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_RE = /(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\b\d{3})[-.\s]?\d{3}[-.\s]?\d{4}\b/g;
const STREET_RE = /\b\d{1,5}\s+(?:[A-Z][a-z]+\s+){1,3}(?:St|Street|Ave|Avenue|Rd|Road|Dr|Drive|Ln|Lane|Ct|Court|Blvd|Way|Pl|Place|Cir|Circle|Pkwy|Hwy)\.?\b/gi;
const LONG_DIGITS_RE = /\b\d{9,19}\b/g;

export function scrubPii(text) {
  if (typeof text !== "string") return "";
  return text
    .replace(EMAIL_RE, "[email]")
    .replace(PHONE_RE, "[phone]")
    .replace(STREET_RE, "[address]")
    .replace(LONG_DIGITS_RE, "[number]")
    .trim();
}

/**
 * Truncate client IP to /24 (IPv4) or /40 (IPv6) before hashing so full IPs
 * are never stored, matching door_record::net_of.
 */
export function netPrefixOf(rawIp) {
  const ip = String(rawIp || "").trim();
  if (!ip) return "unknown";
  if (ip.includes(".")) {
    const parts = ip.split(".");
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  if (ip.includes(":")) {
    const expanded = expandIpv6(ip);
    if (expanded.length === 8) {
      const h2 = expanded[2].slice(0, 2);
      return `${expanded[0]}:${expanded[1]}:${h2}00::/40`;
    }
  }
  return "other";
}

function expandIpv6(ip) {
  const clean = ip.split("%")[0];
  const halves = clean.split("::");
  if (halves.length > 2) return [];
  const left = halves[0] ? halves[0].split(":").filter(Boolean) : [];
  const right = halves[1] ? halves[1].split(":").filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return [];
  const mid = halves.length === 2 ? Array(missing).fill("0000") : [];
  return [...left, ...mid, ...right].map((g) => g.padStart(4, "0").toLowerCase());
}

export async function hashNetPrefix(rawIp, salt) {
  const prefix = netPrefixOf(rawIp);
  const data = new TextEncoder().encode(`${salt || "howmuch-adapt-v1"}|${prefix}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function sanitizeReferrerHost(raw) {
  if (typeof raw !== "string" || !raw.trim()) return "";
  try {
    const u = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    return u.hostname.toLowerCase().slice(0, 120);
  } catch {
    return raw.replace(/[^a-z0-9.-]/gi, "").toLowerCase().slice(0, 120);
  }
}
