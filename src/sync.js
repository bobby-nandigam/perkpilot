import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { catalog, reloadCatalog } from "./catalogue.js";
import { mediaCount, prefetchMedia } from "./media.js";
import { bundledDataDir, ensureParentDir, runtimeDataDir } from "./paths.js";
import { emit } from "./store.js";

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
  const text = cleanText(html);
  const till = text.match(/valid till[:\s]+([0-9]{1,2}\s+\w+\s+20\d{2}|[0-9]{1,2}[\/\-]\d{1,2}[\/\-]20\d{2}|\d{1,2}\s+\w+'\d{2})/i);
  if (till && looksLikeEndDate(till[1])) return till[1];
  const range = text.match(/from\s+(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*).{0,40}?(?:to|–|-)\s+(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*'?\d{0,2}|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+20\d{2})/i);
  if (range && looksLikeEndDate(range[2])) return range[2];
  const dec = text.match(/31(?:st)?\s+Dec(?:ember)?(?:\s+2026)?/i);
  if (dec) return "31 Dec 2026";
  return "";
}

function cleanText(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const SNIPPET_RULES = {
  "sbi-flipkart": { must: [/flipkart/i], prefer: [/10%\s+instant discount/i, /instant discount/i] },
  "mmt-hdfc": { must: [/hdfc|make\s*my\s*trip|mmt/i], prefer: [/12%\s+off/i, /instant/i, /emi/i] },
  "mmt-icici": { must: [/icici|make\s*my\s*trip/i], prefer: [/12%\s+off/i, /domestic flights/i] },
  "hdfc-cards": { must: [/millennia/i], prefer: [/amazon/i, /5%\s+cashback/i, /cashback/i] },
  "amazon-pay": { must: [/amazon/i], prefer: [/5\s*%/, /prime/i, /cashback|rewards/i], avoid: [/2\s*%\s+cashback on amazon pay partner/i] },
};

function clipSnippet(value) {
  let text = String(value || "").replace(/\s+/g, " ").trim();
  text = text.replace(/^.*?(?=\d+\s*%|up to\s+\d+\s*%)/i, "");
  text = text.replace(/\b(base offers|applicable categories|minimum transaction|add to compare|read less)\b.*$/i, "").trim();
  text = text.replace(/-->/g, " ").replace(/\b[A-Z]{6,}\b/g, " ").replace(/\s+/g, " ").trim();
  if (text.length <= 118) return text;
  return `${text.slice(0, 118).replace(/\s+\S*$/, "")}…`;
}

function extractSnippet(html, sourceId) {
  const text = cleanText(html);
  const rule = SNIPPET_RULES[sourceId];
  const windows = [];
  const pattern = /((?:up to\s+)?\d+\s*%\s+(?:instant discount|cashback|rewards?|off)[^.]{0,140})/gi;
  let match = pattern.exec(text);
  while (match) {
    windows.push(match[1]);
    match = pattern.exec(text);
  }
  const ranked = windows
    .map((snippet) => {
      const around = text.slice(Math.max(0, text.toLowerCase().indexOf(snippet.toLowerCase().slice(0, 24)) - 80), text.toLowerCase().indexOf(snippet.toLowerCase().slice(0, 24)) + snippet.length + 80);
      if (rule?.must?.length && !rule.must.some((item) => item.test(snippet) || item.test(around))) return null;
      if (rule?.avoid?.some((item) => item.test(snippet))) return null;
      const prefer = (rule?.prefer || []).reduce((sum, item) => sum + (item.test(snippet) ? 4 : 0), 0);
      const nearby = (rule?.must || []).reduce((sum, item) => sum + (item.test(snippet) ? 2 : 0), 0);
      const percent = Number((snippet.match(/(\d+)\s*%/) || [])[1] || 0);
      return { snippet, score: prefer + nearby + percent / 10 + 1 };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
  if (ranked[0]?.score > 0) return clipSnippet(ranked[0].snippet);
  if (!rule) {
    const hit = text.match(/(\d+%\s+(?:instant discount|cashback|rewards?|off)[^.|]{0,120})/i);
    return hit ? clipSnippet(hit[1]) : "";
  }
  return "";
}

export async function refreshLiveCatalog({ prefetch = true } = {}) {
  const previous = readLive();
  const offerMap = new Map((previous.offers || []).map((offer) => [offer.offer_id, offer]));
  const sources = await Promise.all(SOURCES.map(async (source) => {
    try {
      const html = await fetchText(source.url);
      const ends = extractEnds(html);
      const snippet = extractSnippet(html, source.id);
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
          live_snippet: snippet,
          verified: Boolean(current.verified),
        });
      }
      return { id: source.id, url: source.url, ok: true, checked_at: new Date().toISOString() };
    } catch (error) {
      return { id: source.id, url: source.url, ok: false, error: error.message, checked_at: new Date().toISOString() };
    }
  }));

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
  emit("catalogue_updated", {
    synced_at: live.synced_at,
    sources: live.sources,
    offer_count: live.offers.length,
  });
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
