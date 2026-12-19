import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const seed = JSON.parse(fs.readFileSync(path.join(root, "data/catalog.seed.json"), "utf8"));
const issuers = fs.readFileSync(path.join(root, "data/issuers.md"), "utf8");

const BANK_META = {
  "AU Small Finance Bank": { bank_id: "au", name: "AU Small Finance Bank", short: "AU", domain: "aubank.in", website: "https://www.aubank.in/personal-banking/credit-cards", wiki: "Aubank.svg", theme: ["#4a1d08", "#e87722"] },
  "American Express": { bank_id: "amex", name: "American Express", short: "Amex", domain: "americanexpress.com", website: "https://www.americanexpress.com/in/credit-cards/", wiki: "American_Express_logo_(2018).svg", theme: ["#1c2430", "#6f8aa8"] },
  "Axis Bank": { bank_id: "axis", name: "Axis Bank", short: "Axis", domain: "axisbank.com", website: "https://www.axisbank.com/retail/cards/credit-card", wiki: "AXISBank_Logo.svg", theme: ["#4a1028", "#b4234a"] },
  "Bandhan Bank": { bank_id: "bandhan", name: "Bandhan Bank", short: "Bandhan", domain: "bandhanbank.com", website: "https://bandhanbank.com", wiki: "Bandhan Bank Svg Logo.svg", theme: ["#5a1020", "#c0392b"] },
  "Bank of Baroda": { bank_id: "bob", name: "Bank of Baroda", short: "BOB", domain: "bankofbaroda.in", website: "https://www.bankofbaroda.in", wiki: "", theme: ["#f15a22", "#f47920"] },
  "Bank of India": { bank_id: "boi", name: "Bank of India", short: "BOI", domain: "bankofindia.bank.in", website: "https://bankofindia.bank.in", wiki: "", theme: ["#0033a0", "#f15a22"] },
  "CSB Bank": { bank_id: "csb", name: "CSB Bank", short: "CSB", domain: "csb.co.in", website: "https://www.csb.co.in", wiki: "CSB Bank New Logo-02.svg", theme: ["#0d3b66", "#1d6fa5"] },
  "Canara Bank": { bank_id: "canara", name: "Canara Bank", short: "Canara", domain: "canarabank.com", website: "https://canarabank.com", wiki: "Canara_Bank_Logo.svg", theme: ["#003366", "#00a3e0"] },
  "Citi Bank": { bank_id: "citi", name: "Citi", short: "Citi", domain: "citibank.co.in", website: "https://www.online.citibank.co.in", wiki: "Citibank.svg", theme: ["#003b70", "#00a0df"] },
  "City Union Bank": { bank_id: "cub", name: "City Union Bank", short: "CUB", domain: "cityunionbank.com", website: "https://www.cityunionbank.com", wiki: "", theme: ["#6b1d12", "#c0392b"] },
  "DBS Bank India": { bank_id: "dbs", name: "DBS Bank India", short: "DBS", domain: "dbs.com", website: "https://www.dbs.com/in", wiki: "", theme: ["#1a1a1a", "#e31c23"] },
  "DCB Bank": { bank_id: "dcb", name: "DCB Bank", short: "DCB", domain: "dcbbank.com", website: "https://www.dcbbank.com", wiki: "Development Credit Bank.svg", theme: ["#003366", "#f7941d"] },
  "Dhanlaxmi Bank": { bank_id: "dhanlaxmi", name: "Dhanlaxmi Bank", short: "Dhanlaxmi", domain: "dhanbank.com", website: "https://www.dhanbank.com", wiki: "", theme: ["#7a1f2b", "#c9a227"] },
  "ESAF Small Finance Bank": { bank_id: "esaf", name: "ESAF Small Finance Bank", short: "ESAF", domain: "esafbank.com", website: "https://www.esafbank.com", wiki: "", theme: ["#0b4f6c", "#f4a261"] },
  "Equitas Small Finance Bank": { bank_id: "equitas", name: "Equitas Small Finance Bank", short: "Equitas", domain: "equitasbank.in", website: "https://www.equitasbank.in", wiki: "", theme: ["#5b2c6f", "#f39c12"] },
  "Federal Bank": { bank_id: "federal", name: "Federal Bank", short: "Federal", domain: "federalbank.co.in", website: "https://www.federalbank.co.in", wiki: "Federal bank India.svg", theme: ["#003366", "#f5a623"] },
  "HDFC Bank": { bank_id: "hdfc", name: "HDFC Bank", short: "HDFC", domain: "hdfcbank.com", website: "https://www.hdfc.bank.in/credit-cards", wiki: "HDFC_Bank_Logo.svg", theme: ["#0b1f4d", "#1f5fbf"] },
  HSBC: { bank_id: "hsbc", name: "HSBC", short: "HSBC", domain: "hsbc.co.in", website: "https://www.hsbc.co.in/credit-cards/", wiki: "HSBC_logo_(2018).svg", theme: ["#1a1a1a", "#db0011"] },
  "ICICI Bank": { bank_id: "icici", name: "ICICI Bank", short: "ICICI", domain: "icicibank.com", website: "https://www.icicibank.com/personal-banking/cards/credit-card", wiki: "ICICI_Bank_Logo.svg", theme: ["#6b1d12", "#d3542a"] },
  "IDBI Bank": { bank_id: "idbi", name: "IDBI Bank", short: "IDBI", domain: "idbibank.in", website: "https://www.idbibank.in", wiki: "", theme: ["#00843d", "#f15a22"] },
  "IDFC First Bank": { bank_id: "idfc", name: "IDFC FIRST Bank", short: "IDFC", domain: "idfcfirstbank.com", website: "https://www.idfcfirst.bank.in/credit-card", wiki: "", theme: ["#3b1d08", "#c47a2c"] },
  "Indian Bank": { bank_id: "indianbank", name: "Indian Bank", short: "Indian Bank", domain: "indianbank.bank.in", website: "https://indianbank.bank.in", wiki: "", icon: "https://indianbank.bank.in/documents/20117/34696/favicon/a07632f6-cd4b-6c64-900d-9aaad3cdf6d2", theme: ["#003366", "#f4c430"] },
  "Indian Overseas Bank": { bank_id: "iob", name: "Indian Overseas Bank", short: "IOB", domain: "iob.in", website: "https://www.iob.in", wiki: "Indian Overseas Bank Logo.svg", theme: ["#003366", "#c9a227"] },
  "IndusInd Bank": { bank_id: "indusind", name: "IndusInd Bank", short: "IndusInd", domain: "indusind.com", website: "https://www.indusind.com/in/en/personal/cards/credit-card.html", wiki: "IndusInd_Bank_SVG_Logo.svg", theme: ["#6b1d12", "#8b1e3f"] },
  "Jammu and Kashmir Bank": { bank_id: "jkb", name: "Jammu and Kashmir Bank", short: "J&K Bank", domain: "jkb.bank.in", website: "https://jkb.bank.in", wiki: "", icon: "https://jkb.bank.in/themes/jkbank/favicon.ico", theme: ["#0b3d2e", "#2e8b57"] },
  "Karur Vysya Bank": { bank_id: "kvb", name: "Karur Vysya Bank", short: "KVB", domain: "kvb.co.in", website: "https://www.kvb.co.in", wiki: "Karur Vysya Bank.svg", theme: ["#7a1f2b", "#c9a227"] },
  "Kotak Mahindra Bank": { bank_id: "kotak", name: "Kotak Mahindra Bank", short: "Kotak", domain: "kotak.com", website: "https://www.kotak.com/en/personal-banking/cards/credit-cards.html", wiki: "", theme: ["#5a0d12", "#d7263d"] },
  "Punjab National Bank": { bank_id: "pnb", name: "Punjab National Bank", short: "PNB", domain: "pnbindia.in", website: "https://www.pnbindia.in", wiki: "Punjab_National_Bank.svg", theme: ["#7a1020", "#a32035"] },
  "RBL Bank": { bank_id: "rbl", name: "RBL Bank", short: "RBL", domain: "rblbank.com", website: "https://www.rblbank.com/personal-banking/credit-cards", wiki: "RBL Bank SVG Logo.svg", theme: ["#0d2748", "#e31c23"] },
  "SBM Bank India": { bank_id: "sbm", name: "SBM Bank India", short: "SBM", domain: "sbmbank.co.in", website: "https://www.sbmbank.co.in", wiki: "", theme: ["#003366", "#00a3e0"] },
  "Slice Small Finance Bank": { bank_id: "slice", name: "Slice", short: "Slice", domain: "sliceit.com", website: "https://www.sliceit.com", wiki: "Slice logo.svg", theme: ["#6c2bd9", "#a855f7"] },
  "South Indian Bank": { bank_id: "sib", name: "South Indian Bank", short: "SIB", domain: "southindianbank.com", website: "https://www.southindianbank.com", wiki: "", theme: ["#0b3d91", "#c0392b"] },
  "Standard Chartered": { bank_id: "sc", name: "Standard Chartered", short: "SC", domain: "sc.com", website: "https://www.sc.com/in/credit-cards/", wiki: "Standard Chartered Logo (2021, Logo only).svg", theme: ["#0b6b3a", "#0473ea"] },
  "State Bank of India (SBI Card)": { bank_id: "sbi", name: "SBI Card", short: "SBI", domain: "sbicard.com", website: "https://www.sbicard.com/en/personal/credit-cards.page", wiki: "State_Bank_of_India.svg", theme: ["#0c3b4c", "#1f8a9a"] },
  "Suryoday Small Finance Bank": { bank_id: "suryoday", name: "Suryoday Small Finance Bank", short: "Suryoday", domain: "suryoday.bank.in", website: "https://suryoday.bank.in", wiki: "", icon: "https://suryoday.bank.in/cms/uploads/favicon_48b4604e8d.ico", theme: ["#e67e22", "#d35400"] },
  "Tamilnad Mercantile Bank": { bank_id: "tmb", name: "Tamilnad Mercantile Bank", short: "TMB", domain: "tmb.in", website: "https://www.tmb.in", wiki: "TMB SVG Logo.svg", theme: ["#7a1f2b", "#1f5fbf"] },
  "Union Bank of India": { bank_id: "union", name: "Union Bank of India", short: "Union", domain: "unionbankofindia.co.in", website: "https://www.unionbankofindia.co.in", wiki: "Union_Bank_of_India_Logo.svg", theme: ["#c0392b", "#1f5fbf"] },
  "Unity Small Finance Bank": { bank_id: "unity", name: "Unity Small Finance Bank", short: "Unity", domain: "theunitybank.com", website: "https://theunitybank.com", wiki: "", theme: ["#1f3a5f", "#e67e22"] },
  "Utkarsh Small Finance Bank": { bank_id: "utkarsh", name: "Utkarsh Small Finance Bank", short: "Utkarsh", domain: "utkarsh.bank.in", website: "https://www.utkarsh.bank.in", wiki: "", icon: "https://www.utkarsh.bank.in/uploads/setting/favicon.png", theme: ["#0b4f6c", "#f4a261"] },
  "Yes Bank": { bank_id: "yes", name: "YES Bank", short: "YES", domain: "yesbank.in", website: "https://www.yesbank.in/personal-banking/yes-individual/cards/credit-cards", wiki: "Yes_Bank_SVG_Logo.svg", theme: ["#0d2748", "#2f6fad"] },
};

function slug(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 72);
}

function parseFee(value) {
  const text = String(value || "").trim();
  if (!text || text === "—" || /^free$/i.test(text)) return 0;
  const match = text.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  return match ? Math.round(Number(match[1])) : 0;
}

function parseReturn(value) {
  const match = String(value || "").match(/(\d+(?:\.\d+)?)\s*%/);
  return match ? Number(match[1]) : 0;
}

function cleanName(raw, bankName) {
  let name = String(raw || "")
    .replace(/\s+fees only/gi, "")
    .replace(/\s+invite-only/gi, "")
    .replace(/\s+closed to new applicants/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const prefixes = [
    bankName,
    bankName.replace(/ Bank$/i, ""),
    "HDFC Bank",
    "ICICI Bank",
    "Axis Bank",
    "SBI Card",
    "Kotak Mahindra Bank",
    "Kotak Mahindra",
    "IDFC FIRST Bank",
    "IDFC First Bank",
    "YES Bank",
    "American Express",
    "Standard Chartered",
    "Bank of Baroda",
    "Punjab National Bank",
    "Punjab National",
    "State Bank of India",
    "HDFC",
    "ICICI",
    "Axis",
    "SBI",
    "Kotak",
    "IDFC",
    "YES",
    "Yes",
    "Amex",
    "HSBC",
    "Federal",
    "IndusInd",
    "RBL",
    "AU",
    "BOBCARD",
  ];
  let changed = true;
  while (changed) {
    changed = false;
    for (const prefix of prefixes) {
      const next = name.replace(new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+`, "i"), "");
      if (next !== name) {
        name = next;
        changed = true;
      }
    }
  }
  return name.trim();
}

function skipCard(name) {
  return /corporate|purchase card|purchase control|central travel account/i.test(name);
}

function networkFor(name, bankId) {
  if (bankId === "amex") return "Amex";
  const lowered = name.toLowerCase();
  if (lowered.includes("amex") || lowered.includes("american express")) return "Amex";
  if (lowered.includes("rupay")) return "RuPay";
  if (lowered.includes("diners")) return "Diners Club";
  if (lowered.includes("mastercard") || lowered.includes("master card")) return "Mastercard";
  return "Visa";
}

function aliasesFor(name, bank) {
  const aliases = new Set([name.toLowerCase(), `${bank.short} ${name}`.toLowerCase(), `${bank.name} ${name}`.toLowerCase()]);
  return [...aliases].filter(Boolean);
}

function rewardFromReturn(baseReturn) {
  const rate = baseReturn || 0.4;
  return { points_per_150: Math.max(1, Math.round((rate / 100) * 150 / 0.25)), point_value_inr: 0.25 };
}

const banks = Object.values(BANK_META).map((bank) => ({
  ...bank,
  logo: `/media/bank/${bank.bank_id}`,
  domains: [...new Set([bank.domain, bank.domain.replace(/^www\./, ""), `www.${bank.domain.replace(/^www\./, "")}`].filter(Boolean))],
}));

const cards = {};
for (const [id, card] of Object.entries(seed.cards)) {
  const bank = banks.find((item) => item.bank_id === card.bank_id);
  cards[id] = {
    ...card,
    logo: `/media/bank/${card.bank_id}`,
    image: `/media/card/${id}`,
    website: bank?.website || "",
    source: bank?.website || "",
  };
}

let currentBank = null;
for (const line of issuers.split(/\r?\n/)) {
  const heading = line.match(/^## (.+?) \d+$/);
  if (heading) {
    currentBank = BANK_META[heading[1]] || null;
    continue;
  }
  if (!currentBank || !line.startsWith("| ") || line.includes("Card | Annual fee") || line.startsWith("| ---")) continue;
  const cols = line.split("|").map((part) => part.trim()).filter(Boolean);
  if (cols.length < 2) continue;
  const rawName = cols[0];
  if (skipCard(rawName)) continue;
  const name = cleanName(rawName, currentBank.name);
  if (!name) continue;
  const existing = Object.values(cards).find((card) => card.bank_id === currentBank.bank_id && card.name.toLowerCase() === name.toLowerCase());
  if (existing) continue;
  const already = Object.values(seed.cards).find((card) => {
    if (card.bank_id !== currentBank.bank_id) return false;
    const core = card.name.toLowerCase().replace(/^(hdfc|icici|sbi|axis|amex|kotak|idfc first|yes)\s+/i, "").trim();
    const incoming = name.toLowerCase();
    return incoming === core || incoming === `${core} credit card` || incoming.replace(/ credit card$/, "") === core;
  });
  if (already) continue;

  const cardId = `${currentBank.bank_id}-${slug(name)}`;
  if (cards[cardId]) continue;
  const fee = parseFee(cols[1]);
  const baseReturn = parseReturn(cols[2]);
  const closed = /closed to new applicants/i.test(rawName);
  const invite = /invite-only/i.test(rawName);
  cards[cardId] = {
    card_id: cardId,
    bank_id: currentBank.bank_id,
    bank: currentBank.name,
    name: `${currentBank.short} ${name}`.replace(new RegExp(`^(${currentBank.short}\\s+)+`, "i"), `${currentBank.short} `).replace(/\s+/g, " "),
    network: networkFor(name, currentBank.bank_id),
    type: "credit",
    aliases: aliasesFor(name, currentBank),
    annual_fee_inr: fee,
    status: invite ? "invite" : closed ? "legacy" : "open",
    benefits: [
      fee ? `Annual fee ₹${fee.toLocaleString("en-IN")}` : "No annual fee listed on the public card catalogue",
      baseReturn ? `Published base return around ${baseReturn}%` : "Rewards follow the issuer's current schedule",
      cols[3] && cols[3] !== "—" ? `Forex markup ${cols[3]}` : "Forex markup as published by the issuer",
      closed ? "Existing cardholders can keep using this product" : "Confirm current benefits on the issuer website",
    ],
    reward_rule: rewardFromReturn(baseReturn),
    logo: `/media/bank/${currentBank.bank_id}`,
    image: `/media/card/${cardId}`,
    website: currentBank.website,
    source: currentBank.website,
  };
}

for (const bank of banks) {
  const debitId = `${bank.bank_id}-debit`;
  if (cards[debitId]) continue;
  if (seed.cards[debitId]) continue;
  cards[debitId] = {
    card_id: debitId,
    bank_id: bank.bank_id,
    bank: bank.name,
    name: `${bank.short} Debit Card`,
    network: bank.bank_id === "amex" ? "Amex" : "Visa",
    type: "debit",
    aliases: [`${bank.short} debit`.toLowerCase(), `${bank.name} debit`.toLowerCase(), `${bank.bank_id} debit`],
    annual_fee_inr: 0,
    status: "open",
    benefits: ["Spends debit the linked savings account", "Select merchant offers during bank campaigns"],
    cashback: { default_percent: 0.2 },
    logo: `/media/bank/${bank.bank_id}`,
    image: `/media/card/${debitId}`,
    website: bank.website,
    source: bank.website,
  };
}

const merchants = [
  { merchant_id: "amazon", name: "Amazon", aliases: ["amazon", "amazon.in", "amazon india"], category: "shopping", laptop_price_inr: 80000, domain: "amazon.in", website: "https://www.amazon.in" },
  { merchant_id: "croma", name: "Croma", aliases: ["croma", "infiniti retail"], category: "shopping", laptop_price_inr: 80000, domain: "croma.com", website: "https://www.croma.com" },
  { merchant_id: "flipkart", name: "Flipkart", aliases: ["flipkart"], category: "shopping", laptop_price_inr: 79499, domain: "flipkart.com", website: "https://www.flipkart.com" },
  { merchant_id: "reliancedigital", name: "Reliance Digital", aliases: ["reliance digital", "reliancedigital"], category: "shopping", domain: "reliancedigital.in", website: "https://www.reliancedigital.in" },
  { merchant_id: "myntra", name: "Myntra", aliases: ["myntra"], category: "shopping", domain: "myntra.com", website: "https://www.myntra.com" },
  { merchant_id: "ajio", name: "AJIO", aliases: ["ajio"], category: "shopping", domain: "ajio.com", website: "https://www.ajio.com" },
  { merchant_id: "tatacliq", name: "Tata CLiQ", aliases: ["tata cliq", "tatacliq"], category: "shopping", domain: "tatacliq.com", website: "https://www.tatacliq.com" },
  { merchant_id: "nykaa", name: "Nykaa", aliases: ["nykaa"], category: "shopping", domain: "nykaa.com", website: "https://www.nykaa.com" },
  { merchant_id: "apple", name: "Apple", aliases: ["apple", "apple store"], category: "shopping", domain: "apple.com", website: "https://www.apple.com/in/" },
  { merchant_id: "bigbasket", name: "bigbasket", aliases: ["bigbasket", "big basket"], category: "shopping", domain: "bigbasket.com", website: "https://www.bigbasket.com" },
  { merchant_id: "blinkit", name: "Blinkit", aliases: ["blinkit"], category: "shopping", domain: "blinkit.com", website: "https://blinkit.com" },
  { merchant_id: "makemytrip", name: "MakeMyTrip", aliases: ["makemytrip", "mmt"], category: "travel", domain: "makemytrip.com", website: "https://www.makemytrip.com" },
  { merchant_id: "goibibo", name: "Goibibo", aliases: ["goibibo"], category: "travel", domain: "goibibo.com", website: "https://www.goibibo.com" },
  { merchant_id: "easemytrip", name: "EaseMyTrip", aliases: ["easemytrip", "emt"], category: "travel", domain: "easemytrip.com", website: "https://www.easemytrip.com" },
  { merchant_id: "cleartrip", name: "Cleartrip", aliases: ["cleartrip"], category: "travel", domain: "cleartrip.com", website: "https://www.cleartrip.com" },
  { merchant_id: "yatra", name: "Yatra", aliases: ["yatra"], category: "travel", domain: "yatra.com", website: "https://www.yatra.com" },
  { merchant_id: "irctc", name: "IRCTC", aliases: ["irctc"], category: "travel", domain: "irctc.co.in", website: "https://www.irctc.co.in" },
  { merchant_id: "indigo", name: "IndiGo", aliases: ["indigo", "6e"], category: "travel", domain: "goindigo.in", website: "https://www.goindigo.in" },
  { merchant_id: "airindia", name: "Air India", aliases: ["air india"], category: "travel", domain: "airindia.com", website: "https://www.airindia.com" },
  { merchant_id: "booking", name: "Booking.com", aliases: ["booking.com", "booking"], category: "travel", domain: "booking.com", website: "https://www.booking.com" },
  { merchant_id: "airport-lounge", name: "Airport lounge", aliases: ["lounge", "airport lounge"], category: "travel", domain: "prioritypass.com", website: "https://www.prioritypass.com" },
  { merchant_id: "taj", name: "Taj Hotels", aliases: ["taj", "taj hotels"], category: "travel", domain: "tajhotels.com", website: "https://www.tajhotels.com" },
  { merchant_id: "swiggy", name: "Swiggy", aliases: ["swiggy"], category: "food", domain: "swiggy.com", website: "https://www.swiggy.com" },
  { merchant_id: "zomato", name: "Zomato", aliases: ["zomato"], category: "food", domain: "zomato.com", website: "https://www.zomato.com" },
  { merchant_id: "eazydiner", name: "EazyDiner", aliases: ["eazydiner"], category: "food", domain: "eazydiner.com", website: "https://www.eazydiner.com" },
  { merchant_id: "dining", name: "Dining", aliases: ["dining", "restaurant", "food"], category: "food", domain: "district.in", website: "https://www.district.in" },
  { merchant_id: "bookmyshow", name: "BookMyShow", aliases: ["bookmyshow", "bms"], category: "experiences", domain: "bookmyshow.com", website: "https://in.bookmyshow.com" },
  { merchant_id: "pvr", name: "PVR INOX", aliases: ["pvr", "inox"], category: "experiences", domain: "pvrcinemas.com", website: "https://www.pvrcinemas.com" },
  { merchant_id: "uber", name: "Uber", aliases: ["uber"], category: "mobility", domain: "uber.com", website: "https://www.uber.com/in" },
  { merchant_id: "ola", name: "Ola", aliases: ["ola", "olacabs"], category: "mobility", domain: "olacabs.com", website: "https://www.olacabs.com" },
  { merchant_id: "rapido", name: "Rapido", aliases: ["rapido"], category: "mobility", domain: "rapido.bike", website: "https://www.rapido.bike" },
  { merchant_id: "googlepay", name: "Google Pay", aliases: ["google pay", "gpay"], category: "bills", domain: "pay.google.com", website: "https://pay.google.com" },
  { merchant_id: "iocl", name: "IndianOil", aliases: ["indianoil", "iocl"], category: "bills", domain: "iocl.com", website: "https://iocl.com" },
  { merchant_id: "cultfit", name: "cult.fit", aliases: ["cult.fit", "cultfit"], category: "experiences", domain: "cult.fit", website: "https://www.cult.fit" },
].map((merchant) => ({
  ...merchant,
  logo: `/media/merchant/${merchant.merchant_id}`,
  image: `/media/merchant/${merchant.merchant_id}/cover`,
}));

function offer(partial) {
  return {
    verified: true,
    min_transaction_inr: 0,
    max_discount_inr: 0,
    discount_percent: 0,
    urgent: false,
    ...partial,
  };
}

const extraOffers = [
  offer({ offer_id: "hdfc-regalia-lounge", bank: "HDFC Bank", card_id: "hdfc-regalia", merchant_id: "airport-lounge", category: "travel", discount_type: "benefit", terms: "Complimentary domestic and international lounge access on HDFC Regalia.", ends: "Expires 31 Dec", urgent: true, source_url: "https://www.hdfc.bank.in/credit-cards" }),
  offer({ offer_id: "sbi-elite-flipkart-emi", bank: "SBI Card", card_id: "sbi-elite", merchant_id: "flipkart", category: "shopping", discount_type: "instant", discount_percent: 10, max_discount_inr: 1000, min_transaction_inr: 4990, terms: "10% instant discount on Flipkart EMI with eligible SBI Cards, plus bonus discounts on higher spends. Valid 15 Nov–31 Dec 2026.", ends: "31 Dec 2026", urgent: true, source_url: "https://www.sbicard.com/en/personal/offer/flipkart-nov26.page" }),
  offer({ offer_id: "sbi-prime-flipkart-emi", bank: "SBI Card", card_id: "sbi-prime", merchant_id: "flipkart", category: "shopping", discount_type: "instant", discount_percent: 10, max_discount_inr: 1000, min_transaction_inr: 4990, terms: "10% instant discount on Flipkart EMI with eligible SBI Cards. Valid till 31 Dec 2026.", ends: "31 Dec 2026", source_url: "https://www.sbicard.com/en/personal/offer/flipkart-nov26.page" }),
  offer({ offer_id: "sbi-simplyclick-flipkart-emi", bank: "SBI Card", card_id: "sbi-simplyclick", merchant_id: "flipkart", category: "shopping", discount_type: "instant", discount_percent: 10, max_discount_inr: 1000, min_transaction_inr: 4990, terms: "10% instant discount on Flipkart EMI with eligible SBI Cards. Valid till 31 Dec 2026.", ends: "31 Dec 2026", source_url: "https://www.sbicard.com/en/personal/offer/flipkart-nov26.page" }),
  offer({ offer_id: "hdfc-regalia-mmt-emi", bank: "HDFC Bank", card_id: "hdfc-regalia", merchant_id: "makemytrip", category: "travel", discount_type: "instant", discount_percent: 12, max_discount_inr: 2000, min_transaction_inr: 5000, terms: "MakeMyTrip HDFC Easy EMI: up to 12% off domestic flights, max ₹2,000, min ₹5,000. Valid 2–31 Dec 2026.", ends: "31 Dec 2026", urgent: true, source_url: "https://www.makemytrip.com/promos/hdfc-emi-22062023.html" }),
  offer({ offer_id: "hdfc-regalia-gold-mmt-emi", bank: "HDFC Bank", card_id: "hdfc-regalia-gold", merchant_id: "makemytrip", category: "travel", discount_type: "instant", discount_percent: 12, max_discount_inr: 2000, min_transaction_inr: 5000, terms: "MakeMyTrip HDFC Easy EMI: up to 12% off domestic flights, max ₹2,000. Valid 2–31 Dec 2026.", ends: "31 Dec 2026", source_url: "https://www.makemytrip.com/promos/hdfc-emi-22062023.html" }),
  offer({ offer_id: "icici-coral-mmt-monday", bank: "ICICI Bank", card_id: "icici-coral", merchant_id: "makemytrip", category: "travel", discount_type: "instant", discount_percent: 10, max_discount_inr: 1800, min_transaction_inr: 5000, terms: "MakeMyTrip ICICI credit card: up to 10% off domestic flights, max ₹1,800, Mondays through 31 Dec 2026. Code FLYMON.", ends: "Mondays till 31 Dec", source_url: "https://www.makemytrip.com/promos/df-icici-02012023.html" }),
  offer({ offer_id: "icici-sapphiro-mmt-monday", bank: "ICICI Bank", card_id: "icici-sapphiro", merchant_id: "makemytrip", category: "travel", discount_type: "instant", discount_percent: 10, max_discount_inr: 1800, min_transaction_inr: 5000, terms: "MakeMyTrip ICICI credit card: up to 10% off domestic flights on Mondays through 31 Dec 2026.", ends: "Mondays till 31 Dec", source_url: "https://www.makemytrip.com/promos/df-icici-02012023.html" }),
  offer({ offer_id: "axis-ace-gpay", bank: "Axis Bank", card_id: "axis-ace", merchant_id: "googlepay", category: "bills", discount_type: "cashback", discount_percent: 5, max_discount_inr: 500, terms: "5% cashback on Google Pay utility bills and recharges, shared ₹500 monthly cap with Swiggy, Zomato and Ola.", ends: "Ongoing", source_url: "https://www.axisbank.com" }),
  offer({ offer_id: "axis-ace-swiggy", bank: "Axis Bank", card_id: "axis-ace", merchant_id: "swiggy", category: "food", discount_type: "cashback", discount_percent: 4, max_discount_inr: 500, terms: "4% cashback on Swiggy with Axis ACE, shared ₹500 statement cap.", ends: "Ongoing" }),
  offer({ offer_id: "axis-ace-zomato", bank: "Axis Bank", card_id: "axis-ace", merchant_id: "zomato", category: "food", discount_type: "cashback", discount_percent: 4, max_discount_inr: 500, terms: "4% cashback on Zomato with Axis ACE, shared ₹500 statement cap.", ends: "Ongoing" }),
  offer({ offer_id: "axis-ace-ola", bank: "Axis Bank", card_id: "axis-ace", merchant_id: "ola", category: "mobility", discount_type: "cashback", discount_percent: 4, max_discount_inr: 500, terms: "4% cashback on Ola with Axis ACE, shared ₹500 statement cap.", ends: "Ongoing" }),
  offer({ offer_id: "hdfc-millennia-flipkart", bank: "HDFC Bank", card_id: "hdfc-millennia", merchant_id: "flipkart", category: "shopping", discount_type: "cashback", discount_percent: 5, max_discount_inr: 1000, terms: "5% cashback on Flipkart with HDFC Millennia, monthly cashback cap applies.", ends: "This statement cycle", source_url: "https://www.hdfc.bank.in/credit-cards" }),
  offer({ offer_id: "hdfc-millennia-swiggy", bank: "HDFC Bank", card_id: "hdfc-millennia", merchant_id: "swiggy", category: "food", discount_type: "cashback", discount_percent: 5, max_discount_inr: 1000, terms: "5% cashback on Swiggy with HDFC Millennia.", ends: "This statement cycle" }),
  offer({ offer_id: "hdfc-millennia-zomato", bank: "HDFC Bank", card_id: "hdfc-millennia", merchant_id: "zomato", category: "food", discount_type: "cashback", discount_percent: 5, max_discount_inr: 1000, terms: "5% cashback on Zomato with HDFC Millennia.", ends: "This statement cycle" }),
  offer({ offer_id: "axis-flipkart-myntra", bank: "Axis Bank", card_id: "axis-flipkart", merchant_id: "myntra", category: "shopping", discount_type: "cashback", discount_percent: 7.5, max_discount_inr: 4000, terms: "7.5% cashback on Myntra with Flipkart Axis Bank Credit Card, quarterly cap applies.", ends: "Ongoing" }),
  offer({ offer_id: "axis-flipkart-cleartrip", bank: "Axis Bank", card_id: "axis-flipkart", merchant_id: "cleartrip", category: "travel", discount_type: "cashback", discount_percent: 5, max_discount_inr: 4000, terms: "5% cashback on Cleartrip with Flipkart Axis Bank Credit Card.", ends: "Ongoing" }),
  offer({ offer_id: "axis-magnus-mmt", bank: "Axis Bank", card_id: "axis-magnus", merchant_id: "makemytrip", category: "travel", discount_type: "instant", discount_percent: 10, max_discount_inr: 1800, min_transaction_inr: 7500, terms: "MakeMyTrip Axis credit cards: 10% off domestic flights up to ₹1,800 with AXISEMI, valid till 31 Dec 2026.", ends: "31 Dec 2026", source_url: "https://www.makemytrip.com" }),
  offer({ offer_id: "sbi-elite-lounge", bank: "SBI Card", card_id: "sbi-elite", merchant_id: "airport-lounge", category: "travel", discount_type: "benefit", terms: "Complimentary lounge access and movie benefits on SBI Card ELITE.", ends: "Ongoing", urgent: true, source_url: "https://www.sbicard.com" }),
  offer({ offer_id: "sbi-elite-bms", bank: "SBI Card", card_id: "sbi-elite", merchant_id: "bookmyshow", category: "experiences", discount_type: "benefit", terms: "SBI Card ELITE includes movie ticket benefits worth ₹6,000 a year, subject to issuer terms.", ends: "Ongoing" }),
  offer({ offer_id: "hdfc-infinia-lounge", bank: "HDFC Bank", card_id: "hdfc-infinia", merchant_id: "airport-lounge", category: "travel", discount_type: "benefit", terms: "Unlimited complimentary global airport lounge access on Infinia Metal.", ends: "Ongoing", source_url: "https://www.hdfc.bank.in/credit-cards/premium-and-super-premium-credit-cards" }),
  offer({ offer_id: "amex-platinum-travel-taj", bank: "American Express", card_id: "amex-platinum-travel", merchant_id: "taj", category: "travel", discount_type: "benefit", terms: "Taj Stay voucher on the ₹7 lakh membership-year milestone, subject to Amex terms.", ends: "Membership year" }),
  offer({ offer_id: "idfc-select-zomato", bank: "IDFC FIRST Bank", card_id: "idfc-first-select", merchant_id: "zomato", category: "food", discount_type: "benefit", terms: "IDFC FIRST cards list dining offers on Zomato for eligible first transactions. Confirm at checkout.", ends: "Ongoing", source_url: "https://www.idfcfirst.bank.in/credit-card" }),
  offer({ offer_id: "icici-coral-bms", bank: "ICICI Bank", card_id: "icici-coral", merchant_id: "bookmyshow", category: "experiences", discount_type: "instant", discount_percent: 25, max_discount_inr: 100, terms: "25% off movie tickets on BookMyShow and INOX, twice a month, subject to quarterly spend.", ends: "Ongoing" }),
  offer({ offer_id: "axis-neo-zomato", bank: "Axis Bank", card_id: "axis-neo-credit-card", merchant_id: "zomato", category: "food", discount_type: "instant", max_discount_inr: 120, min_transaction_inr: 499, terms: "₹120 off Zomato food orders of ₹499 or more, twice a month, on Axis Neo.", ends: "31 Dec 2026" }),
  offer({ offer_id: "hdfc-swiggy-blck", bank: "HDFC Bank", card_id: "hdfc-swiggy-blck-credit-card", merchant_id: "swiggy", category: "food", discount_type: "cashback", discount_percent: 10, terms: "10% cashback on Swiggy app spends with Swiggy BLCK HDFC Bank Credit Card.", ends: "Ongoing", source_url: "https://www.hdfc.bank.in/credit-cards" }),
];

const offersById = new Map();
for (const item of seed.offers) offersById.set(item.offer_id, item);
for (const item of extraOffers) {
  if (!cards[item.card_id]) continue;
  offersById.set(item.offer_id, item);
}

const catalog = {
  users: seed.users,
  banks,
  cards,
  merchants,
  offers: [...offersById.values()].map((item) => ({
    ...item,
    logo: `/media/merchant/${item.merchant_id}`,
    bank_logo: `/media/bank/${cards[item.card_id]?.bank_id || ""}`,
  })),
  experiences: [
    { experience_id: "lounge", name: "Airport lounges", category: "travel", merchant_id: "airport-lounge" },
    { experience_id: "movies", name: "Movies", category: "experiences", merchant_id: "bookmyshow" },
    { experience_id: "dining", name: "Dining out", category: "food", merchant_id: "eazydiner" },
    { experience_id: "hotels", name: "Hotel stays", category: "travel", merchant_id: "taj" },
    { experience_id: "fitness", name: "Fitness", category: "experiences", merchant_id: "cultfit" },
  ],
  sources: [
    "https://www.hdfc.bank.in/credit-cards",
    "https://www.icicibank.com/personal-banking/cards/credit-card",
    "https://www.sbicard.com/en/personal/credit-cards.page",
    "https://www.axisbank.com/retail/cards/credit-card",
    "https://www.americanexpress.com/in/credit-cards/",
    "https://www.kotak.com/en/personal-banking/cards/credit-cards.html",
    "https://www.idfcfirst.bank.in/credit-card",
    "https://www.sbicard.com/en/personal/offer/flipkart-nov26.page",
    "https://www.makemytrip.com/promos/hdfc-emi-22062023.html",
  ],
};

fs.writeFileSync(path.join(root, "data/catalog.json"), JSON.stringify(catalog, null, 2));
console.log(`Wrote ${banks.length} banks, ${Object.keys(cards).length} cards, ${merchants.length} merchants, ${catalog.offers.length} offers.`);
