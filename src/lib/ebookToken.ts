import { createHmac, timingSafeEqual } from "crypto";

// Signs a short-lived download link after a captured PayPal payment — no
// database needed, the token itself carries the (orderId, expiry) and proves
// it hasn't been tampered with. Anyone with the link can download within the
// window, same tradeoff as a typical "check your email" download link.
const WINDOW_SECONDS = 60 * 30; // 30 minutes

function getSecret(): string {
  return process.env.EBOOK_TOKEN_SECRET || "dev-only-change-me-ebook-secret";
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret()).update(payload).digest("hex");
}

export function createDownloadToken(orderId: string): string {
  const expires = Date.now() + WINDOW_SECONDS * 1000;
  const payload = `${orderId}.${expires}`;
  const sig = sign(payload);
  return Buffer.from(`${payload}.${sig}`).toString("base64url");
}

export function verifyDownloadToken(token: string): boolean {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf-8");
    const [orderId, expiresStr, sig] = decoded.split(".");
    if (!orderId || !expiresStr || !sig) return false;

    const expires = Number(expiresStr);
    if (!Number.isFinite(expires) || Date.now() > expires) return false;

    const expectedSig = sign(`${orderId}.${expiresStr}`);
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
