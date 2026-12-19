import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { catalog, reloadCatalog } from "./catalogue.js";
import { mediaCount, prefetchMedia } from "./media.js";
import { bundledDataDir, ensureParentDir, runtimeDataDir } from "./paths.js";

const livePath = path.join(runtimeDataDir, "live.json");
const bundledLivePath = path.join(bundledDataDir, "live.json");

const SOURCES = [
  { id: "sbi-flipkart", url: "https://www.sbicard.com/en/personal/offer/flipkart-nov26.page", offer_ids: ["sbi-elite-flipkart-emi", "sbi-prime-flipkart-emi", "sbi-simplyclick-flipkart-emi"] },
  { id: "mmt-hdfc", url: "https://www.makemytrip.com/promos/hdfc-emi-22062023.html?detail_image=no", offer_ids: ["hdfc-regalia-mmt-emi", "hdfc-regalia-gold-mmt-emi"] },
  { id: "mmt-icici", url: "https://www.makemytrip.com/promos/df-icici-02012023.html", offer_ids: ["icici-coral-mmt-monday", "icici-sapphiro-mmt-monday"] },
  { id: "hdfc-cards", url: "https://www.hdfc.bank.in/credit-cards", offer_ids: ["hdfc-millennia-amazon", "hdfc-millennia-flipkart"] },
  { id: "amazon-pay", url: "https://www.icici.bank.in/personal-banking/cards/credit-card/amazon-pay-credit-card", offer_ids: ["icici-amazon-5pct"] },
];

function readLive() {
  const file = fs.existsSync(livePath) ? livePath : bundledLivePath;
  if (!fs.existsSync(file)) return { offers: [], sources: [] };
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return { offers: [], sources: [] };
  }
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "PerkPilot/1.0 (public offer refresh)" },
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

function looksLikeEndDate(value) {
  return /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}[\/\-]\d{1,2}[\/\-]20\d{2}|20\d{2})/i.test(String(value || ""));
}

function extractEnds(html) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const till = text.match(/valid till[:\s]+([0-9]{1,2}\s+\w+\s+20\d{2}|[0-9]{1,2}[\/\-]\d{1,2}[\/\-]20\d{2}|\d{1,2}\s+\w+'\d{2})/i);
  if (till && looksLikeEndDate(till[1])) return till[1];
  const range = text.match(/from\s+(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*).{0,40}?(?:to|–|-)\s+(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*'?\d{0,2}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+20\d{2})/i);
  if (range && looksLikeEndDate(range[2])) return range[2];
  const dec = text.match(/31(?:st)?\s+Dec(?:ember)?(?:\s+2026)?/i);
  if (dec) return "31 Dec 2026";
  return "";
}

function extractSnippet(html) {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const hit = text.match(/(\d+%\s+(?:instant discount|cashback|off)[^.]{0,140})/i);
  return hit ? hit[1].trim() : "";
}

export async function refreshLiveCatalog({ prefetch = true } = {}) {
  const previous = readLive();
  const offerMap = new Map((previous.offers || []).map((offer) => [offer.offer_id, offer]));
  const sources = [];

  for (const source of SOURCES) {
    try {
      const html = await fetchText(source.url);
      const ends = extractEnds(html);
      const snippet = extractSnippet(html);
      for (const offerId of source.offer_ids) {
        const current = catalog.offers.find((offer) => offer.offer_id === offerId);
        if (!current) continue;
        const fallbackEnds = looksLikeEndDate(current.ends) || /ongoing|statement|membership|expires|days left|monday/i.test(current.ends || "")
          ? current.ends
          : "Ongoing";
        offerMap.set(offerId, {
          offer_id: offerId,
          ends: looksLikeEndDate(ends) ? ends : fallbackEnds,
          checked_at: new Date().toISOString(),
          source_url: source.url,
          live_snippet: snippet || current.live_snippet || "",
          verified: true,
        });
      }
      sources.push({ id: source.id, url: source.url, ok: true, checked_at: new Date().toISOString() });
    } catch (error) {
      sources.push({ id: source.id, url: source.url, ok: false, error: error.message, checked_at: new Date().toISOString() });
    }
  }

  let logos = { requested: 0, stored: mediaCount() };
  if (prefetch) logos = await prefetchMedia();

  const live = {
    synced_at: new Date().toISOString(),
    sources,
    offers: [...offerMap.values()],
    logo_count: logos.stored,
  };
  ensureParentDir(livePath);
  fs.writeFileSync(livePath, JSON.stringify(live, null, 2));
  reloadCatalog();
  return live;
}

export function startLiveSync(intervalMs = 30 * 60 * 1000) {
  refreshLiveCatalog().catch((error) => {
    console.error("Initial catalogue sync failed:", error.message);
  });
  return setInterval(() => {
    refreshLiveCatalog().catch((error) => {
      console.error("Catalogue sync failed:", error.message);
    });
  }, intervalMs);
}
