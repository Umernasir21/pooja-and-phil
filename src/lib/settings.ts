import { promises as fs } from "fs";
import path from "path";

// Site-wide editable settings (currently just book pricing), persisted the
// same way as blog.ts and store.ts — a gitignored JSON file in .data/.
// No price was supplied with the original manuscript/asset pack (see
// CONTENT_SOURCE_NOTES.md) — this lets the author set and change it herself
// from /admin without a code deploy, rather than guessing a number.

const DATA_DIR = path.join(process.cwd(), ".data");
const FILE = "settings.json";

export type PriceEntry = {
  format: string;
  price: string;
};

export type SiteSettings = {
  prices: PriceEntry[];
  /** eBook (PDF) price in GBP, e.g. "4.99" — numeric only, no currency symbol
   * (passed straight to PayPal as an order amount). Empty hides the eBook
   * checkout on /the-book. */
  ebookPrice: string;
};

const DEFAULT_SETTINGS: SiteSettings = { prices: [], ebookPrice: "" };

async function ensureDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function getSettings(): Promise<SiteSettings> {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, FILE), "utf-8");
    const parsed = JSON.parse(raw) as Partial<SiteSettings>;
    return {
      prices: Array.isArray(parsed.prices) ? parsed.prices : [],
      ebookPrice: typeof parsed.ebookPrice === "string" ? parsed.ebookPrice : "",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function updateSettings(next: SiteSettings): Promise<void> {
  await ensureDir();
  await fs.writeFile(path.join(DATA_DIR, FILE), JSON.stringify(next, null, 2), "utf-8");
}
