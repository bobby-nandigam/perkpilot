const SUPPORTED = new Set(["en", "hi", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa", "od"]);

const SCRIPT_HINTS = [
  { code: "hi", pattern: /[\u0900-\u097F]/ },
  { code: "bn", pattern: /[\u0980-\u09FF]/ },
  { code: "pa", pattern: /[\u0A00-\u0A7F]/ },
  { code: "gu", pattern: /[\u0A80-\u0AFF]/ },
  { code: "od", pattern: /[\u0B00-\u0B7F]/ },
  { code: "ta", pattern: /[\u0B80-\u0BFF]/ },
  { code: "te", pattern: /[\u0C00-\u0C7F]/ },
  { code: "kn", pattern: /[\u0C80-\u0CFF]/ },
  { code: "ml", pattern: /[\u0D00-\u0D7F]/ },
];

export function resolveAgentLanguage(code, fallback = "hi") {
  const value = String(code || "").trim().toLowerCase();
  if (!value || value === "none") return fallback;
  if (value === "hl" || value === "hinglish" || value === "hi-en") return "hi";
  if (value.endsWith("-in")) return resolveAgentLanguage(value.slice(0, -3), fallback);
  return SUPPORTED.has(value) ? value : fallback;
}

export function detectLanguageFromText(text, fallback = "en") {
  const sample = String(text || "");
  if (!sample.trim()) return fallback;
  const scores = SCRIPT_HINTS.map((hint) => ({
    code: hint.code,
    count: (sample.match(new RegExp(hint.pattern, "g")) || []).length,
  })).sort((a, b) => b.count - a.count);
  if (scores[0].count >= 4) return scores[0].code;
  const latin = (sample.match(/[A-Za-z]/g) || []).length;
  if (latin >= 8 && scores[0].count === 0) return "en";
  return fallback;
}

export function detectLanguageFromTranscript(transcript, fallback = "hi") {
  const userLines = String(transcript || "")
    .split(/\n+/)
    .filter((line) => /^user\s*:/i.test(line))
    .map((line) => line.replace(/^user\s*:/i, "").trim())
    .filter(Boolean);
  if (!userLines.length) return fallback;
  const recent = userLines.slice(-3).join(" ");
  return detectLanguageFromText(recent, fallback);
}
