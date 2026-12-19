import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { catalog } from "./catalogue.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const mediaDir = path.join(root, "data/media");
const inflight = new Map();

const NETWORKS = {
  visa: { wiki: "Visa_Inc._logo.svg", domain: "visa.com" },
  mastercard: { wiki: "Mastercard-logo.svg", domain: "mastercard.com" },
  amex: { wiki: "American_Express_logo_(2018).svg", domain: "americanexpress.com" },
  rupay: { wiki: "RuPay.svg", domain: "rupay.co.in" },
  "diners-club": { wiki: "Diners_Club_Logo3.svg", domain: "dinersclub.com" },
};

function ensureDir() {
  fs.mkdirSync(mediaDir, { recursive: true });
}

function cachePath(kind, id, variant = "logo") {
  return path.join(mediaDir, `${kind}-${id}-${variant}`);
}

function metaPath(kind, id, variant = "logo") {
  return `${cachePath(kind, id, variant)}.json`;
}

async function fetchBuffer(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "PerkPilot/1.0 (catalogue logos; local app)" },
    redirect: "follow",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const type = response.headers.get("content-type") || "application/octet-stream";
  if (!/^image\//i.test(type) && !type.includes("svg")) throw new Error(`Not an image: ${type}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 40) throw new Error("Image too small");
  return { buffer, type: type.split(";")[0] };
}

async function commonsUrl(fileName) {
  if (!fileName) return "";
  const title = fileName.startsWith("File:") ? fileName : `File:${fileName}`;
  const url = `https://commons.wikimedia.org/w/api.php?${new URLSearchParams({
    action: "query",
    titles: title,
    prop: "imageinfo",
    iiprop: "url",
    format: "json",
  })}`;
  const response = await fetch(url, {
    headers: { "User-Agent": "PerkPilot/1.0 (catalogue logos; local app)" },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return "";
  const body = await response.json();
  const page = Object.values(body.query?.pages || {})[0];
  return page?.imageinfo?.[0]?.url?.split("?")[0] || "";
}

function candidatesFor(kind, id, variant) {
  const urls = [];
  if (kind === "bank") {
    const bank = catalog.banks.find((item) => item.bank_id === id);
    if (!bank) return urls;
    if (bank.wiki) urls.push({ type: "wiki", value: bank.wiki });
    if (bank.icon) urls.push({ type: "url", value: bank.icon });
    for (const domain of [bank.domain, ...(bank.domains || [])]) {
      if (domain) urls.push({ type: "domain", value: domain });
    }
  } else if (kind === "merchant") {
    const merchant = catalog.merchants.find((item) => item.merchant_id === id);
    if (!merchant) return urls;
    if (merchant.domain) urls.push({ type: "domain", value: merchant.domain });
  } else if (kind === "network") {
    const network = NETWORKS[id];
    if (!network) return urls;
    if (network.wiki) urls.push({ type: "wiki", value: network.wiki });
    urls.push({ type: "domain", value: network.domain });
  } else if (kind === "card") {
    const card = catalog.cards[id];
    if (!card) return urls;
    return candidatesFor("bank", card.bank_id, variant);
  }
  return urls;
}

async function resolveImage(kind, id, variant) {
  const sources = candidatesFor(kind, id, variant);
  const errors = [];
  for (const source of sources) {
    try {
      if (source.type === "wiki") {
        const wikiUrl = await commonsUrl(source.value);
        if (wikiUrl) return { ...(await fetchBuffer(wikiUrl)), source: wikiUrl };
      } else if (source.type === "url") {
        return { ...(await fetchBuffer(source.value)), source: source.value };
      } else {
        const domain = source.value.replace(/^www\./, "");
        const hosts = [domain, `www.${domain}`];
        const attempts = [];
        for (const host of hosts) {
          attempts.push(
            `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${variant === "cover" ? 256 : 128}`,
            `https://icons.duckduckgo.com/ip3/${host}.ico`,
            `https://${host}/favicon.ico`,
            `https://${host}/apple-touch-icon.png`
          );
        }
        for (const url of attempts) {
          try {
            return { ...(await fetchBuffer(url)), source: url };
          } catch (error) {
            errors.push(`${url}: ${error.message}`);
          }
        }
      }
    } catch (error) {
      errors.push(`${source.type}:${source.value}: ${error.message}`);
    }
  }
  throw new Error(errors.slice(-3).join(" | ") || `No logo source for ${kind}/${id}`);
}

function wikiFileFor(kind, id) {
  if (kind === "bank") return catalog.banks.find((item) => item.bank_id === id)?.wiki || "";
  if (kind === "network") return NETWORKS[id]?.wiki || "";
  if (kind === "card") {
    const card = catalog.cards[id];
    return card ? wikiFileFor("bank", card.bank_id) : "";
  }
  return "";
}

function brandRecord(kind, id) {
  if (kind === "bank") return catalog.banks.find((item) => item.bank_id === id) || null;
  if (kind === "merchant") return catalog.merchants.find((item) => item.merchant_id === id) || null;
  if (kind === "card") {
    const card = catalog.cards[id];
    return card ? brandRecord("bank", card.bank_id) : null;
  }
  return NETWORKS[id] ? { name: id, theme: ["#10243F", "#17345A"] } : null;
}

function escapeXml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[char]
  ));
}

export function placeholderMedia(kind, id, variant = "logo") {
  const record = brandRecord(kind, id);
  const theme = record?.theme || ["#10243F", "#17345A"];
  const source = record?.short || record?.name || id;
  const initials = source.replace(/[^A-Za-z0-9 ]/g, " ").trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "PP";
  const width = variant === "cover" ? 640 : 128;
  const height = variant === "cover" ? 360 : 128;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(record?.name || id)}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${escapeXml(theme[0])}"/><stop offset="1" stop-color="${escapeXml(theme[1])}"/></linearGradient></defs>
  <rect width="${width}" height="${height}" rx="${variant === "cover" ? 0 : 28}" fill="url(#g)"/>
  <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-family="Figtree, sans-serif" font-size="${variant === "cover" ? 72 : 46}" font-weight="700">${escapeXml(initials)}</text>
</svg>`;
  return { buffer: Buffer.from(svg), type: "image/svg+xml", source: "placeholder", placeholder: true };
}

function cachedLogoIsUsable(kind, id, meta) {
  const ageMs = Date.now() - Date.parse(meta.fetched_at || 0);
  if (ageMs >= 1000 * 60 * 60 * 12) return false;
  const wiki = wikiFileFor(kind, id);
  if (wiki && !String(meta.source || "").includes("wikimedia.org")) return false;
  if (kind === "bank") {
    const icon = catalog.banks.find((item) => item.bank_id === id)?.icon;
    if (icon && meta.source !== icon && !String(meta.source || "").includes("wikimedia.org")) return false;
  }
  return true;
}

export async function getMedia(kind, id, variant = "logo") {
  ensureDir();
  const file = cachePath(kind, id, variant);
  const metaFile = metaPath(kind, id, variant);
  if (fs.existsSync(file) && fs.existsSync(metaFile)) {
    const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
    if (cachedLogoIsUsable(kind, id, meta)) {
      return { buffer: fs.readFileSync(file), type: meta.type, source: meta.source, cached: true };
    }
  }
  const key = `${kind}:${id}:${variant}`;
  if (!inflight.has(key)) {
    inflight.set(
      key,
      resolveImage(kind, id, variant)
        .then((image) => {
          fs.writeFileSync(file, image.buffer);
          fs.writeFileSync(metaFile, JSON.stringify({ type: image.type, source: image.source, fetched_at: new Date().toISOString() }));
          return { ...image, cached: false };
        })
        .finally(() => inflight.delete(key))
    );
  }
  try {
    return await inflight.get(key);
  } catch (error) {
    if (fs.existsSync(file) && fs.existsSync(metaFile)) {
      const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
      return { buffer: fs.readFileSync(file), type: meta.type, source: meta.source, cached: true, stale: true };
    }
    return placeholderMedia(kind, id, variant);
  }
}

export async function prefetchMedia() {
  const jobs = [];
  for (const bank of catalog.banks) jobs.push(["bank", bank.bank_id, "logo"]);
  for (const merchant of catalog.merchants) {
    jobs.push(["merchant", merchant.merchant_id, "logo"]);
    jobs.push(["merchant", merchant.merchant_id, "cover"]);
  }
  for (const network of Object.keys(NETWORKS)) jobs.push(["network", network, "logo"]);
  let ok = 0;
  const queue = [...jobs];
  async function worker() {
    while (queue.length) {
      const [kind, id, variant] = queue.shift();
      try {
        await getMedia(kind, id, variant);
        ok += 1;
      } catch {
        // Keep going so one missing brand does not block the catalogue.
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, () => worker()));
  return { requested: jobs.length, stored: ok };
}

export function mediaCount() {
  ensureDir();
  return fs.readdirSync(mediaDir).filter((name) => !name.endsWith(".json")).length;
}
