(function () {
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const inr = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");

  const ICONS = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r="1"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    micoff: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M3 3l18 18"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    right: '<path d="M9 6l6 6-6 6"/>',
    left: '<path d="M15 6l-6 6 6 6"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    plane: '<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/>',
    car: '<path d="M3 13l2-6h14l2 6v5h-3v-2H6v2H3z"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
    fork: '<path d="M7 3v6a2 2 0 0 0 2 2v10M7 3v6M11 3v6a2 2 0 0 1-2 2M17 3c-2 2-2 6 0 8v10"/>',
    hotel: '<path d="M3 20V8M3 14h18v6M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    moon: '<path d="M20 14a8 8 0 1 1-10-10 7 7 0 0 0 10 10z"/>',
    keyboard: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    finger: '<path d="M5 12a7 7 0 0 1 14 0v1M8.5 6.5A7 7 0 0 1 19 12M12 11v3a5 5 0 0 1-1 3M8 14a4 4 0 0 1 8 0c0 3 0 5-1.5 7"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    download: '<path d="M12 4v10M8 10l4 4 4-4M5 20h14"/>',
    cal: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    up: '<path d="M7 17L17 7M8 7h9v9"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>',
    out: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    scan: '<path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3"/><path d="M7 12h10"/>',
    upload: '<path d="M12 16V6M8 10l4-4 4 4"/><path d="M5 20h14"/>',
  };

  function ic(n, c) {
    return '<svg class="ic ' + (c || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || "") + "</svg>";
  }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]
    ));
  }

  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem("pp." + k);
        return v == null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    set(k, v) {
      try { localStorage.setItem("pp." + k, JSON.stringify(v)); } catch { /* ignore quota */ }
    },
  };

  const S = {
    user: null,
    home: null,
    offers: [],
    activity: { talks: [], bookings: [] },
    alerts: [],
    insights: null,
    compare: null,
    objective: store.get("objective", "overall"),
    travel: null,
    friend: null,
    rewards: null,
    toolLog: [],
    banks: [],
    catalogue: [],
    live: null,
    pending: null,
    scanHint: "",
    scanBusy: false,
    searchBank: "",
    booking: null,
    phone: store.get("phone", ""),
    otp: "",
    theme: store.get("theme", "system"),
    lang: store.get("lang", "en"),
    lastLanguage: store.get("lastLanguage", ""),
    last: "shop",
    actTab: "talks",
    offerCat: "all",
    offerQ: "",
    slide: 0,
    prefs: { calls: true, cOffers: true, cDrops: true, cBenefits: true, cFollow: false, freq: 2, autolang: true, confirm: true, share1: true, share2: true, voice: "aria", speed: 1, mic: true, push: true },
    snapshot: { tool_calls: [], inbound_number: "" },
    call: null,
    callState: "idle",
    muted: false,
    stream: null,
    error: "",
    route: "",
  };

  const DEMO = {
    cab: {
      id: "cab", icon: "car", verb: "book", kind: "cab",
      chip: { en: "Cab to the airport", hi: "एयरपोर्ट की कैब", hl: "Airport ki cab" },
      ctx: "Sun 20 Dec · 6:30 AM · Indiranagar to Kempegowda Airport",
      q: { en: "Book me a cab to the airport tomorrow morning.", hi: "कल सुबह एयरपोर्ट के लिए कैब बुक करनी है।", hl: "Kal subah airport ke liye cab book karni hai." },
      options: [
        { id: "uber", name: "Uber Go", meta: "4 min away · 38 min trip", price: 480, fee: 20, off: 0, text: "Pay with the card that earns the most on rides", logo: "/media/merchant/uber" },
        { id: "ola", name: "Ola Mini", meta: "7 min away · 41 min trip", price: 450, fee: 20, off: 22, text: "Axis ACE: 4% back on Ola, shared monthly cap", logo: "/media/merchant/ola" },
        { id: "rapido", name: "Rapido Auto", meta: "3 min away · 36 min trip", price: 320, fee: 10, off: 0, text: "Usually the lowest listed fare", logo: "/media/merchant/rapido" },
      ],
    },
    flight: {
      id: "flight", icon: "plane", verb: "book", kind: "flight",
      chip: { en: "Flight to Goa", hi: "गोवा की फ्लाइट", hl: "Goa ki flight" },
      ctx: "Fri 8 Jan · Delhi to Goa · 1 traveller",
      q: { en: "Find the best flight from Delhi to Goa next Friday.", hi: "अगले शुक्रवार दिल्ली से गोवा की सबसे अच्छी फ्लाइट ढूंढो।", hl: "Next Friday Delhi se Goa ki best flight dhundo." },
      options: [
        { id: "indigo", name: "IndiGo 6E 214", meta: "Direct · 07:40 to 10:20", price: 5899, fee: 0, off: 750, text: "MakeMyTrip HDFC EMI: up to ₹2,000 off domestic flights", logo: "/media/merchant/indigo" },
        { id: "airindia", name: "Air India AI 804", meta: "Direct · 13:05 to 15:40", price: 6420, fee: 0, off: 0, text: "Check MakeMyTrip or Cleartrip for card codes", logo: "/media/merchant/airindia" },
        { id: "mmt", name: "MakeMyTrip · IndiGo", meta: "Compare bank coupons on MMT", price: 5749, fee: 0, off: 500, text: "ICICI Monday domestic flight coupon, up to ₹1,800", logo: "/media/merchant/makemytrip" },
      ],
    },
    food: {
      id: "food", icon: "fork", verb: "order", kind: "shop",
      chip: { en: "Offer ending tonight", hi: "आज रात खत्म होने वाला ऑफ़र", hl: "Aaj raat khatam hone wala offer" },
      ctx: "Dinner order · Delivery in 35 min",
      q: { en: "Use my best card for dinner tonight.", hi: "आज रात खाने के लिए सबसे अच्छा कार्ड बताओ।", hl: "Aaj raat dinner ke liye best card batao." },
      options: [
        { id: "swiggy", name: "Swiggy dinner", meta: "Delivery in 35 min", price: 640, fee: 0, off: 32, text: "HDFC Millennia: 5% cashback on Swiggy", logo: "/media/merchant/swiggy" },
        { id: "zomato", name: "Zomato dinner", meta: "Delivery in 32 min", price: 660, fee: 0, off: 26, text: "Axis ACE: 4% back on Zomato, shared monthly cap", logo: "/media/merchant/zomato" },
      ],
    },
    hotel: {
      id: "hotel", icon: "hotel", verb: "book", kind: "hotel",
      chip: { en: "Hotel in Goa", hi: "गोवा में होटल", hl: "Goa mein hotel" },
      ctx: "2 nights · Goa · 2 guests",
      q: { en: "Find a hotel in Goa and the best card to pay with.", hi: "गोवा में होटल ढूंढो और बताओ कौन सा कार्ड लगाऊँ।", hl: "Goa mein hotel dhundo aur best card batao." },
      options: [],
    },
  };

  function applyTheme() {
    const r = document.documentElement;
    if (S.theme === "system") r.removeAttribute("data-theme");
    else r.setAttribute("data-theme", S.theme);
    const dark = S.theme === "dark" || (S.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const m = $("meta[name=theme-color]");
    if (m) m.setAttribute("content", dark ? "#09111F" : "#F3F5F8");
  }

  async function api(path, options = {}) {
    const response = await fetch(path, {
      credentials: "include",
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Something went wrong.");
    return body;
  }

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function firstName() {
    return (S.user?.name || "there").split(" ")[0];
  }
  function initials() {
    const parts = String(S.user?.name || "PP").trim().split(/\s+/);
    return ((parts[0]?.[0] || "P") + (parts[1]?.[0] || "")).toUpperCase();
  }
  function bankClass(card) {
    return "cc-" + (card?.product?.bank_id || card?.bank_id || "hdfc");
  }
  function activeCards() {
    return (S.user?.cards || []).filter((card) => card.active !== false);
  }
  function findCard(id) {
    return (S.user?.cards || []).find((card) => card.id === id || card.product_id === id);
  }
  function cardByProduct(productId) {
    return activeCards().find((card) => card.product_id === productId) || activeCards()[0];
  }
  function last4(card) {
    return card?.last4 ? card.last4 : "••••";
  }
  function logoUrl(kind, id, variant) {
    return "/media/" + kind + "/" + encodeURIComponent(id) + (variant ? "/" + variant : "");
  }
  function logoImg(src, alt, cls) {
    if (!src) return "";
    return '<img class="' + (cls || "logo-img") + '" src="' + esc(src) + '" alt="' + esc(alt || "") + '" loading="lazy">';
  }
  function logoFallback(img) {
    if (!(img instanceof HTMLImageElement) || img.dataset.fallback === "1") return;
    if (![...img.classList].some((name) => /^(logo-img|cc-logo|cc-net|chip-logo)$/.test(name))) return;
    img.dataset.fallback = "1";
    const mark = document.createElement("span");
    mark.className = img.className;
    mark.textContent = (img.alt || "P").trim().slice(0, 1).toUpperCase() || "P";
    img.replaceWith(mark);
  }
  function cardTheme(card) {
    const theme = card?.product?.theme || card?.theme;
    return theme && theme.length === 2 ? "background:linear-gradient(135deg," + theme[0] + "," + theme[1] + ")" : "";
  }

  function cc(card, extra) {
    if (!card) {
      return '<div class="cc ' + (extra || "") + '"><div class="cc-top"><b>PerkPilot</b></div><div class="cc-mid"><span class="cc-chip"></span><span>Add a card</span></div><div class="cc-bot"><span></span><b></b></div></div>';
    }
    const product = card.product || card;
    const logo = product.logo || logoUrl("bank", product.bank_id || card.bank_id || "hdfc");
    const network = String(product.network || "").toLowerCase().replace(/\s+/g, "-");
    return '<div class="cc ' + bankClass(card) + " " + (extra || "") + (card.active === false ? " paused" : "") + '" style="' + cardTheme(card) + '"><div class="cc-top">' +
      logoImg(logo, product.bank || "Bank", "cc-logo") + '<b>' + esc(product.bank || "") + '</b><span class="cc-nfc">' + ic("sliders") + "</span></div>" +
      '<div class="cc-mid"><span class="cc-chip"></span><span>•••• ' + esc(last4(card)) + "</span></div>" +
      '<div class="cc-bot"><span>' + esc(S.user?.name || product.name || "") + "</span>" +
      (network ? logoImg(logoUrl("network", network === "american-express" ? "amex" : network), product.network, "cc-net") : "<b>" + esc((product.network || "").toUpperCase()) + "</b>") +
      "</div></div>";
  }
  function cardMini(card) {
    const product = card?.product || card || {};
    const logo = product.logo || logoUrl("bank", product.bank_id || card?.bank_id || "");
    return '<span class="card-chip ' + bankClass(card) + '" style="' + cardTheme(card) + '">' + logoImg(logo, product.bank || "Card", "chip-logo") + esc(product.bank || product.name || "Card") + " " + esc(last4(card)) + "</span>";
  }
  function spark(vals, w, h, opts) {
    opts = opts || {};
    const min = Math.min.apply(null, vals);
    const max = Math.max.apply(null, vals);
    const pad = 6;
    const pts = vals.map((v, i) => [
      pad + i * (w - 2 * pad) / Math.max(vals.length - 1, 1),
      h - pad - (v - min) / ((max - min) || 1) * (h - 2 * pad),
    ]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = d + " L" + pts[pts.length - 1][0] + " " + h + " L" + pts[0][0] + " " + h + " Z";
    const last = pts[pts.length - 1];
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" role="img" aria-label="' + esc(opts.label || "Trend") + '">' +
      '<path d="' + area + '" class="sp-area"/><path d="' + d + '" class="sp-line"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="3.5" class="sp-dot"/></svg>';
  }
  function head(title, o) {
    o = o || {};
    return "<header class=\"ph\">" +
      (o.back ? '<button class="icon-btn" data-go="' + o.back + '" aria-label="Back">' + ic("left") + "</button>" : "") +
      '<div class="ph-t"><h1>' + title + "</h1>" + (o.sub ? "<p>" + o.sub + "</p>" : "") + "</div>" +
      '<div class="ph-r">' + (o.right || "") +
      (o.noUser ? "" : '<button class="icon-btn" data-go="alerts" aria-label="Notifications">' + ic("bell") + '<i class="dot"></i></button><button class="avatar" data-go="profile" aria-label="Profile">' + esc(initials()) + "</button>") +
      "</div></header>";
  }
  function seg(name, items, cur, cls) {
    return '<div class="seg ' + (cls || "") + '" role="tablist" data-seg="' + name + '">' + items.map((it) =>
      '<button role="tab" aria-selected="' + (it[0] === cur) + '" data-act="seg" data-name="' + name + '" data-val="' + it[0] + '">' + it[1] + "</button>"
    ).join("") + "</div>";
  }
  function toggle(id, on, label, sub, locked) {
    return '<label class="row tgl" for="' + id + '"><span class="row-t"><b>' + label + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</span>" +
      '<input type="checkbox" id="' + id + '" ' + (on ? "checked" : "") + (locked ? " disabled" : "") + ' data-pref="' + id + '"><span class="sw" aria-hidden="true"></span></label>';
  }
  function orbInner() {
    return '<span class="o-ic">' + ic("mic") + '</span><span class="o-wave"><i></i><i></i><i></i><i></i><i></i></span><span class="o-dots"><i></i><i></i><i></i></span><span class="o-ring"></span>';
  }

  function demoResult(id) {
    const s = DEMO[id] || DEMO.cab;
    const live = S.travel && S.travel.kind === (id === "hotel" ? "hotel" : id === "flight" ? "flight" : id === "cab" ? "cab" : "");
    const options = live && (S.travel.options || []).length
      ? S.travel.options.map((item) => ({
          id: item.id,
          name: item.title,
          meta: item.meta,
          price: item.price_inr,
          fee: item.fees_inr || item.fee_inr || 0,
          off: item.net_value_inr || 0,
          text: (item.applied_offers || [])[0] || item.card_name || "Wallet ranking",
          logo: "/media/merchant/" + item.merchant_id,
          card_id: item.card_id,
        }))
      : s.options;
    if (!options.length) return { s, ranked: [], best: { o: { name: "Looking up live options", meta: s.ctx, price: 0, fee: 0 }, e: 0 }, save: 0, card: activeCards()[0] };
    const ranked = options.map((o) => ({ o, e: o.price + (o.fee || 0) - (o.off || 0) })).sort((a, b) => a.e - b.e);
    const best = ranked[0];
    const minPlain = Math.min.apply(null, options.map((o) => o.price + (o.fee || 0)));
    const card = best?.o?.card_id ? cardByProduct(best.o.card_id) : activeCards()[0];
    return { s, ranked, best, save: Math.max(0, minPlain - best.e), card };
  }

  function laptopView() {
    const ranking = S.compare?.ranking || [];
    const winner = S.compare?.winner;
    const worst = ranking[ranking.length - 1];
    const save = winner && worst ? Math.max(0, worst.effective_cost_inr - winner.effective_cost_inr) : (winner ? winner.net_value_inr : 0);
    return { ranking, winner, save, card: winner ? cardByProduct(winner.card_id) : activeCards()[0] };
  }

  const V = {};

  V.welcome = function () {
    const slides = [
      { h: "Talk to your money", p: "Ask Perky in Hindi, English or Hinglish. No menus, no searching.", ill: "talk" },
      { h: "Perky does the comparing", p: "It reads your cards, checks every offer and works out the true final price.", ill: "find" },
      { h: "Approve, and it is booked", p: "You stay in control. Nothing is paid until you say yes and your bank confirms.", ill: "book" },
    ];
    const ills = {
      talk: '<div class="ill"><div class="orb orb-s" aria-hidden="true">' + ic("mic") + '</div><div class="bub u">Laptop ke liye kaunsa card use karun?</div><div class="bub p">ICICI Amazon Pay, effective ₹76,000</div></div>',
      find: '<div class="ill"><div class="mini-o"><b>Croma + HDFC</b><span>₹78,500</span></div><div class="mini-o best"><b>Amazon + ICICI</b><span>₹76,000</span><em>Best</em></div><div class="mini-o"><b>Flipkart</b><span>₹79,499</span></div></div>',
      book: '<div class="ill"><div class="ticket">' + ic("check", "tk-ic") + "<b>Approved</b><span>ICICI Amazon Pay · Amazon</span><em>You save on the laptop</em></div></div>",
    };
    return '<div class="flow-wrap welcome"><div class="w-top"><span class="logo">' + ic("spark") + 'PerkPilot</span><button class="link" data-act="skipOnboard">Skip</button></div>' +
      '<div class="slides" id="slides">' + slides.map((s, i) =>
        '<section class="slide" aria-label="' + (i + 1) + ' of 3">' + ills[s.ill] + "<h1>" + s.h + "</h1><p>" + s.p + "</p></section>"
      ).join("") + "</div>" +
      '<div class="w-bot"><div class="dots" id="wdots">' + slides.map((s, i) => '<i class="' + (i === 0 ? "on" : "") + '"></i>').join("") + "</div>" +
      '<button class="btn primary lg" data-act="slideNext" id="wnext">Continue</button>' +
      '<p class="fine">Voice powered by Bolna</p></div></div>';
  };

  V.login = function () {
    return '<div class="flow-wrap narrow"><button class="icon-btn back" data-go="welcome" aria-label="Back">' + ic("left") + "</button>" +
      '<div class="f-body"><h1 class="big">Your mobile number</h1><p class="lede">We will send a 6-digit code. Perky can also recognise you when you call.</p>' +
      '<label class="lbl" for="phone">Mobile number</label>' +
      '<div class="phone-in"><span>+91</span><input id="phone" inputmode="numeric" autocomplete="tel-national" maxlength="11" placeholder="98765 43210" value="' + esc(S.phone) + '" aria-describedby="phone-err"></div>' +
      '<p class="err" id="phone-err" role="alert">' + esc(S.error) + "</p>" +
      '<p class="lbl">Perky speaks</p>' + seg("lang", [["en", "English"], ["hi", "हिन्दी"], ["hl", "Hinglish"]], S.lang) +
      '<p class="fine left">You can switch language mid-conversation any time.</p>' +
      '<div class="demo-row"><button class="link" data-act="demoLogin">Try the Rahul demo wallet</button></div></div>' +
      '<div class="f-foot"><button class="btn primary lg" data-act="sendOtp">Send code</button><p class="fine">By continuing you agree to the Terms and Privacy Policy. Demo SMS is simulated.</p></div></div>';
  };

  V.verify = function () {
    let boxes = "";
    for (let i = 0; i < 6; i++) boxes += '<input class="otp-b" inputmode="numeric" maxlength="1" aria-label="Digit ' + (i + 1) + '" autocomplete="' + (i ? "off" : "one-time-code") + '">';
    const masked = S.phone ? "+91 " + S.phone.replace(/\D/g, "").slice(0, 2) + "•••• ••" + S.phone.replace(/\D/g, "").slice(-2) : "your number";
    return '<div class="flow-wrap narrow"><button class="icon-btn back" data-go="login" aria-label="Back">' + ic("left") + "</button>" +
      '<div class="f-body"><h1 class="big">Enter the code</h1><p class="lede">Sent to ' + esc(masked) + '. <button class="link" data-go="login">Change</button></p>' +
      '<div class="otp-hint">Demo code · ' + esc(S.otp || "123456") + "</div>" +
      '<div class="otp" id="otp">' + boxes + "</div>" +
      '<p class="err" id="otp-err">' + esc(S.error) + "</p>" +
      '<p class="fine left" id="resend">Resend code in <b id="rs">0:30</b></p>' +
      '<button class="link" data-act="fillOtp">Demo: fill the code for me</button></div>' +
      '<div class="f-foot"><button class="btn primary lg" data-act="verify">Verify and continue</button></div></div>';
  };

  V.setup = function () {
    const cards = S.user?.cards || [];
    return '<div class="flow-wrap narrow"><div class="f-body"><p class="eyebrow">Step 3 of 3</p><h1 class="big">Set up Perky</h1><p class="lede">Choose how Perky can reach you. Change any of this later in Profile.</p>' +
      (S.user && !S.user.name ? '<div class="stack"><label class="lbl" for="setup-name">Your name</label><input id="setup-name" placeholder="Rahul Sharma"><label class="lbl" for="setup-city">City</label><input id="setup-city" placeholder="Bengaluru"></div>' : "") +
      '<div class="group">' +
      toggle("s-mic", S.prefs.mic !== false, "Microphone", "Talk to Perky inside the app") +
      toggle("s-call", S.prefs.calls !== false, "Phone calls", "Perky can call you about offers you care about") +
      toggle("s-push", S.prefs.push !== false, "Notifications", "Price drops and expiring offers") + "</div>" +
      '<h2 class="sec">Link your cards</h2>' +
      (cards.length
        ? '<div class="group">' + cards.map((card) =>
          '<div class="row">' + logoImg(card.product?.logo || logoUrl("bank", card.product?.bank_id), card.product?.bank, "logo-img") + '<span class="row-t"><b>' + esc(card.product?.name) + "</b><small>" + esc(card.product?.bank) + " · •••• " + esc(last4(card)) + "</small></span></div>"
        ).join("") + "</div>"
        : '<div class="methods">' +
          '<button class="method" data-go="scan"><span class="lic">' + ic("scan") + "</span><span><b>Scan with camera</b><small>Hold the front of the card in frame.</small></span></button>" +
          '<button class="method" data-go="upload"><span class="lic">' + ic("upload") + "</span><span><b>Upload a photo</b><small>OCR stays on this device.</small></span></button>" +
          '<button class="method" data-go="search"><span class="lic">' + ic("search") + "</span><span><b>Search the catalogue</b><small>Pick the bank, then the exact card.</small></span></button></div>") +
      '<div class="note">' + ic("shield") + "<p><b>Read-only access.</b> Perky never sees your CVV, PIN or OTP. Payments finish on your bank's own page.</p></div></div>" +
      '<div class="f-foot"><button class="btn primary lg" data-act="finishSetup">Start with Perky</button>' +
      (cards.length ? "" : '<button class="btn ghost lg" data-go="add">Add a card first</button>') + "</div></div>";
  };

  V.home = function () {
    const home = S.home || {};
    const lang = S.lang;
    const chips = [
      ["shop", "bag", { en: "Best laptop card", hi: "लैपटॉप का सबसे अच्छा कार्ड", hl: "Laptop ka best card" }],
      ["cab", "car", DEMO.cab.chip],
      ["flight", "plane", DEMO.flight.chip],
      ["hotel", "hotel", DEMO.hotel.chip],
    ].map(([k, icon, chip]) => '<button class="chip dk" data-act="talkTo" data-arg="' + k + '">' + ic(icon) + esc(chip[lang] || chip.en) + "</button>").join("");
    const feed = (home.feed || []).map((f) =>
      '<article class="fcard ' + esc(f.tone) + '"><span class="fic">' + ic(f.icon) + "</span><div><h3>" + esc(f.title) + "</h3><p>" + esc(f.body) + "</p>" +
      '<div class="f-act"><button class="btn sm primary" data-act="' + (f.go ? "jumpGo" : "talkTo") + '" data-arg="' + esc(f.go || f.scenario || "shop") + '">' + ic(f.go ? "plus" : "mic") + esc(f.cta) + "</button>" +
      (f.id === "laptop" ? '<button class="btn sm ghost" data-act="previewCall">Preview Perky\'s call</button>' : "") + "</div></div></article>"
    ).join("") || '<div class="empty"><b>Perky is ready</b><p>Add a card or ask which one to use.</p></div>';
    const months = home.months || [["Jul", 0], ["Aug", 0], ["Sep", 0], ["Oct", 0], ["Nov", 0], ["Dec", home.saved_month || 0]];
    const mx = Math.max.apply(null, months.map((m) => m[1]).concat([1]));
    const bars = months.map((m, i) => '<i style="height:' + Math.round(m[1] / mx * 100) + '%" class="' + (i === months.length - 1 ? "on" : "") + '" title="' + m[0] + " " + inr(m[1]) + '"></i>').join("");
    const cards = activeCards();
    return head(esc((home.greeting || "Hello") + ", " + firstName()), { sub: esc(home.date || "") }) +
      '<div class="home-grid">' +
      '<section class="hero" aria-label="Ask Perky"><div class="hero-l"><p class="eyebrow dk">Perky, your financial concierge</p><h2>What would you like to do today?</h2>' +
      '<p class="hero-p">Tap and talk. Perky checks your cards, compares offers and books once you approve.</p><div class="chips">' + chips + "</div></div>" +
      '<button class="orb orb-l" data-act="talk" aria-label="Talk to Perky">' + orbInner() + "</button></section>" +
      '<section class="tile save-tile" aria-label="Savings"><div class="tile-h"><span>Saved with Perky this month</span><button class="link" data-go="insights">Insights ' + ic("right", "sm") + "</button></div>" +
      '<div class="big-n"><b>' + inr(home.saved_month || 0) + '</b><em class="pill save">' + ic("up", "sm") + " Live wallet</em></div><div class=\"mbars\" aria-hidden=\"true\">" + bars + "</div>" +
      '<div class="mlab">' + months.map((m) => "<span>" + m[0] + "</span>").join("") + "</div></section>" +
      '<section class="feed" aria-label="Perky noticed"><div class="sec-h"><h2>Perky noticed</h2><span class="pill">' + (home.feed || []).length + " new</span></div>" + feed + "</section>" +
      '<section class="wal" aria-label="Your cards"><div class="sec-h"><h2>Your cards</h2><button class="link" data-go="wallet">See all ' + ic("right", "sm") + "</button></div>" +
      '<div class="hscroll">' + (cards.length ? cards.map((card) => '<button class="cc-btn" data-act="card" data-arg="' + esc(card.id) + '" aria-label="' + esc(card.product?.name) + '">' + cc(card) + "</button>").join("") : '<button class="add-card" data-go="add">' + ic("plus") + "<b>Add your first card</b></button>") + "</div></section>" +
      "</div>";
  };

  V.wallet = function () {
    const cards = S.user?.cards || [];
    const list = cards.map((card) => {
      const product = card.product || {};
      const status = card.verification === "verified" ? "Verified" : "Identified";
      return '<article class="wcard"><button class="cc-btn" data-act="card" data-arg="' + esc(card.id) + '" aria-label="Open ' + esc(product.name) + '">' + cc(card) + "</button>" +
        '<div class="wc-info"><div class="wc-h"><h3>' + esc(card.nickname || product.name) + '</h3><span class="pill">' + status + "</span></div>" +
        "<p class=\"muted\">" + esc(product.bank) + " · " + esc(product.type) + " · " + esc(product.network) + (card.active ? "" : " · Paused") + "</p>" +
        '<div class="wc-pts"><b>' + esc((product.benefits || [])[0] || "Benefits load from the catalogue") + "</b></div>" +
        '<div class="wc-act"><button class="btn sm ghost" data-act="card" data-arg="' + esc(card.id) + '">Benefits</button><button class="btn sm primary" data-act="talkTo" data-arg="shop">' + ic("mic") + "Best use</button></div></div></article>";
    }).join("");
    const benefits = cards.flatMap((card) => (card.product?.benefits || []).slice(0, 1).map((benefit) =>
      "<li>" + ic("spark") + "<div><b>" + esc(benefit) + "</b><small>" + esc(card.product.name) + "</small></div></li>"
    )).slice(0, 4).join("");
    return head("Wallet", { sub: cards.length ? cards.length + " card" + (cards.length === 1 ? "" : "s") + " · read-only metadata" : "Add the cards you already carry" }) +
      '<div class="wallet-grid"><section class="wlist">' + (list || '<div class="empty">' + ic("wallet") + "<b>No cards yet</b><p>Scan, upload or search to begin.</p></div>") +
      '<button class="add-card" data-go="add">' + ic("plus") + "<b>Link another card</b><small>Scan, upload or search. Read-only.</small></button></section>" +
      '<aside class="wside"><div class="tile"><div class="tile-h"><span>Catalogue benefits</span></div>' +
      "<ul class=\"ben\">" + (benefits || "<li>" + ic("wallet") + "<div><b>Add a card</b><small>Benefits appear after identification</small></div></li>") + "</ul>" +
      '<button class="btn block ghost" data-act="talkTo" data-arg="shop">' + ic("mic") + "Ask Perky how to use them</button></div></aside></div>";
  };

  V.offers = function () {
    const cats = [["all", "All"], ["travel", "Travel"], ["shopping", "Shopping"], ["food", "Food"], ["mobility", "Rides"], ["bills", "Bills"], ["experiences", "Experiences"]];
    return head("Offers", { sub: offerFreshness() }) +
      '<div class="live-bar"><span class="live"><i></i>' + esc(offerFreshness()) + '</span><button class="btn sm ghost" data-act="refreshOffers">Refresh live</button></div>' +
      '<div class="search"><span>' + ic("search") + '</span><input id="oq" type="search" placeholder="Search merchants or offers" value="' + esc(S.offerQ) + '" aria-label="Search offers"></div>' +
      '<div class="chips scroll" role="tablist">' + cats.map((c) =>
        '<button class="chip" role="tab" aria-selected="' + (S.offerCat === c[0]) + '" data-act="offerCat" data-arg="' + c[0] + '">' + c[1] + "</button>"
      ).join("") + '</div><div id="offer-list">' + offerList(S.offers) + "</div>";
  };
  function offerList(list) {
    if (!list.length) return '<div class="empty">' + ic("search") + "<b>No offers found</b><p>Add a matching card, or try another word.</p></div>";
    return '<div class="ogrid">' + list.map((o) => {
      const card = cardByProduct(o.card_id);
      return '<article class="ocard"><div class="o-h">' + (o.logo ? logoImg(o.logo, o.merchant, "logo-img lg") : '<span class="mono-l">' + esc(o.mono) + "</span>") + "<div><h3>" + esc(o.merchant) + "</h3><p>" + esc(o.text) + "</p></div>" +
        '<button class="icon-btn ' + (o.saved ? "on" : "") + '" data-act="save" data-arg="' + esc(o.id) + '" aria-pressed="' + o.saved + '" aria-label="' + (o.saved ? "Remove from saved" : "Save offer") + '">' + ic("bookmark") + "</button></div>" +
        '<div class="o-f">' + (card ? cardMini(card) : '<span class="pill">' + esc(o.card_name) + "</span>") + '<span class="exp ' + (o.urgent ? "urg" : "") + '">' + esc(o.ends) + "</span></div>" +
        (o.live_snippet ? '<p class="live-note">' + esc(o.live_snippet) + "</p>" : "") +
        '<div class="o-meta"><span class="pill ' + (o.eligible ? "save" : "") + '">' + (o.verified ? "Verified" : "Unverified") + "</span><span class=\"pill\">" + (o.eligible ? "Eligible" : "Check rules") + "</span>" + (o.checked_at ? '<span class="pill">Live ' + esc(relativeTime(o.checked_at)) + "</span>" : "") + "</div>" +
        '<button class="btn sm ghost block" data-act="offerOpen" data-arg="' + esc(o.id) + '">See eligibility</button>' +
        '<button class="btn sm ghost block" data-act="talkTo" data-arg="' + (o.cat === "travel" ? "flight" : o.cat === "food" ? "food" : "shop") + '">' + ic("mic") + "Use this with Perky</button></article>";
    }).join("") + "</div>";
  }

  V.activity = function () {
    let body = "";
    if (S.actTab === "talks") {
      const talks = S.activity.talks || [];
      body = talks.length ? '<div class="list">' + talks.map((t) =>
        '<button class="lrow" data-act="talk-open" data-arg="' + esc(t.id) + '"><span class="lic">' + ic(t.mode === "In app" ? "mic" : "phone") + "</span>" +
        '<span class="row-t"><b>' + esc(t.title) + "</b><small>" + esc(t.when) + " · " + esc(t.mode) + " · " + esc(t.lang) + (t.dur ? " · " + esc(t.dur) : "") + '</small><em class="out">' + esc(t.outcome) + "</em></span>" + ic("right", "chev") + "</button>"
      ).join("") + "</div>" : '<div class="empty">' + ic("mic") + "<b>No conversations yet</b><p>Talk to Perky and they will land here.</p></div>";
    } else if (S.actTab === "book") {
      const bookings = S.activity.bookings || S.user?.bookings || [];
      body = bookings.length ? '<div class="list">' + bookings.map((b) =>
        '<button class="lrow" data-act="booking" data-arg="' + esc(b.id) + '"><span class="lic">' + ic(b.kind === "flight" ? "plane" : b.kind === "hotel" ? "hotel" : b.kind === "cab" ? "car" : "bag") + "</span>" +
        '<span class="row-t"><b>' + esc(b.title) + "</b><small>" + esc(b.when) + " · " + esc(b.ref) + '</small><em class="out">Paid ' + inr(b.paid) + " · saved " + inr(b.saved) + "</em></span>" +
        '<span class="pill ' + (b.status === "Completed" ? "" : "save") + '">' + esc(b.status) + "</span></button>"
      ).join("") + "</div>" : '<div class="empty">' + ic("bag") + "<b>No bookings yet</b><p>Approve a recommendation and the receipt shows here.</p></div>";
    } else {
      const w = S.activity.watch || { series: [80000, 76000], now: 76000, target: 76000, route: "Laptop watch", date: "Amazon", airline: "Best card" };
      body = '<div class="tile watch"><div class="tile-h"><span>' + ic("bag") + " " + esc(w.route) + " · " + esc(w.date) + '</span><span class="pill save">Effective cost</span></div>' +
        '<div class="big-n"><b>' + inr(w.now) + "</b><em>" + esc(w.airline) + " · target " + inr(w.target) + "</em></div>" + spark(w.series, 320, 90, { label: "Laptop effective cost" }) +
        '<div class="mlab"><span>Listed</span><span>Best card</span></div>' +
        toggle("w-call", true, "Tell me when a better card deal appears", "Perky can notify you") +
        '<button class="btn block primary" data-act="talkTo" data-arg="shop">' + ic("mic") + "Check it with Perky now</button></div>";
    }
    return head("Activity") + seg("act", [["talks", "Conversations"], ["book", "Bookings"], ["watch", "Price watch"]], S.actTab, "wide") + '<div class="act-body">' + body + "</div>";
  };

  V.alerts = function () {
    const groups = {};
    (S.alerts || []).forEach((a) => { (groups[a.group] = groups[a.group] || []).push(a); });
    return head("Notifications", { back: "home", noUser: true, right: '<button class="link" data-act="toast" data-arg="All caught up">Mark all read</button>' }) +
      Object.keys(groups).map((g) =>
        '<h2 class="sec">' + esc(g) + '</h2><div class="list">' + groups[g].map((a) =>
          '<div class="lrow static ' + (a.unread ? "unread" : "") + '"><span class="lic">' + ic(a.icon) + '</span><span class="row-t"><b>' + esc(a.title) + "</b><small>" + esc(a.body) + "</small></span><time>" + esc(a.time) + "</time></div>"
        ).join("") + "</div>"
      ).join("");
  };

  V.insights = function () {
    const ins = S.insights || { months: [["Dec", 0]], by_card: [], by_cat: [], total_saved: 0, tip: "" };
    const months = ins.months || [];
    const mx = Math.max.apply(null, months.map((m) => m[1]).concat([1]));
    const tot = Math.max(1, (ins.by_card || []).reduce((a, b) => a + b[1], 0));
    const ct = Math.max(1, (ins.by_cat || []).reduce((a, b) => a + b[1], 0));
    return head("Savings insights", { back: "home", noUser: true }) +
      '<div class="ins-grid"><section class="tile"><div class="tile-h"><span>Total saved with Perky</span></div><div class="big-n"><b>' + inr(ins.total_saved || 0) + '</b><em class="pill save">From approved bookings</em></div>' +
      '<div class="cbars" role="img" aria-label="Monthly savings">' + months.map((m, i) =>
        '<div><span class="cb-v">' + inr(m[1]) + '</span><i style="height:' + Math.round(m[1] / mx * 100) + '%" class="' + (i === months.length - 1 ? "on" : "") + '"></i><span class="cb-l">' + m[0] + "</span></div>"
      ).join("") + "</div></section>" +
      '<section class="tile"><div class="tile-h"><span>By card</span></div>' + ((ins.by_card || []).length ? ins.by_card.map((b) =>
        '<div class="hbar"><div class="hb-h"><span>' + esc(b[0]) + "</span><b>" + inr(b[1]) + '</b></div><div class="meter"><i style="width:' + Math.round(b[1] / tot * 100) + '%"></i></div></div>'
      ).join("") : '<p class="muted">Approve a booking to see card-level savings.</p>') + "</section>" +
      '<section class="tile"><div class="tile-h"><span>By category</span></div>' + (ins.by_cat || []).map((b) =>
        '<div class="hbar"><div class="hb-h"><span>' + esc(b[0]) + "</span><b>" + inr(b[1]) + '</b></div><div class="meter alt"><i style="width:' + Math.round(b[1] / ct * 100) + '%"></i></div></div>'
      ).join("") + "</section>" +
      '<section class="tile tip">' + ic("spark") + "<div><b>Perky's tip</b><p>" + esc(ins.tip) + "</p>" +
      '<button class="btn sm primary" data-act="talkTo" data-arg="shop">' + ic("mic") + "Ask how</button></div></section>" +
      ((ins.rewards?.balances || []).length ? '<section class="tile"><div class="tile-h"><span>Reward value</span></div>' + ins.rewards.balances.map((row) =>
        '<div class="hbar"><div class="hb-h"><span>' + esc(row.card_name) + "</span><b>" + inr(row.estimated_value_inr) + '</b></div><p class="muted">' + esc(row.points + " " + row.unit) + "</p></div>"
      ).join("") + "</section>" : "") + "</div>";
  };

  V.compare = function () {
    if (S.last === "shop" || !DEMO[S.last]) return compareLaptop();
    return compareDemo(S.last);
  };
  function compareLaptop() {
    const { ranking, winner, save, card } = laptopView();
    if (!winner) {
      return head("Best way to pay", { back: "home", noUser: true, sub: "Laptop · ₹80,000" }) +
        '<div class="empty">' + ic("bag") + "<b>Add a card to compare</b><p>Perky needs at least one active card in the wallet.</p><button class=\"btn primary\" data-go=\"add\">Add a card</button></div>";
    }
    const others = ranking.filter((item, index) => index > 0).slice(0, 6);
    const goals = [["overall", "Best overall"], ["lowest_payable", "Pay less now"], ["max_cashback", "Most cashback"], ["max_rewards", "Most rewards"], ["travel", "Travel perks"]];
    return head("Best way to pay", { back: "home", noUser: true, sub: "Laptop · listed around ₹80,000" }) +
      '<div class="chips scroll" role="tablist">' + goals.map((g) => '<button class="chip" role="tab" aria-selected="' + (S.objective === g[0]) + '" data-act="objective" data-arg="' + g[0] + '">' + g[1] + "</button>").join("") + "</div>" +
      '<div class="cmp-grid"><section class="best"><span class="best-tag">' + ic("check") + "Best for you</span>" +
      '<div class="best-h"><div><h2>' + esc(winner.merchant) + "</h2><p>" + esc(winner.card_name) + "</p></div><div class=\"best-p\"><s>" + inr(winner.listed_price_inr) + "</s><b>" + inr(winner.effective_cost_inr) + "</b></div></div>" +
      '<div class="rows"><div><span>Listed price</span><b>' + inr(winner.listed_price_inr) + "</b></div>" +
      (winner.instant_discount_inr ? "<div><span>Instant discount</span><b>−" + inr(winner.instant_discount_inr) + "</b></div>" : "") +
      (winner.cashback_inr ? "<div><span>Cashback</span><b>−" + inr(winner.cashback_inr) + "</b></div>" : "") +
      (winner.reward_value_inr ? "<div><span>Reward value</span><b>−" + inr(winner.reward_value_inr) + "</b></div>" : "") +
      (winner.fees_inr ? "<div><span>Fees</span><b>+" + inr(winner.fees_inr) + "</b></div>" : "") +
      '<div class="tot"><span>You pay</span><b>' + inr(winner.effective_cost_inr) + "</b></div></div>" +
      '<p class="fine left">' + esc(S.compare?.objective_label || "Best overall value") + ". Unverified offers are left out.</p>" +
      '<div class="payw"><span class="lbl">Pay with</span><div class="payw-c">' + cc(card, "sm") + "<div><b>" + esc(winner.card_name) + "</b><small>" + esc((winner.applied_offers || [])[0] || winner.reward_label || "Wallet ranking") + "</small></div></div></div>" +
      '<div class="save-b">' + ic("check") + "<span>You save <b>" + inr(save) + "</b> compared with the weakest option in this wallet</span></div></section>" +
      '<section class="cmp-r"><h2 class="sec">Other options</h2><div class="list">' + others.map((item, i) =>
        '<div class="lrow static"><span class="rank">' + (i + 2) + '</span><span class="row-t"><b>' + esc(item.merchant) + "</b><small>" + esc(item.card_name) + "</small><small>" + esc((item.applied_offers || [])[0] || item.reward_label || "No verified offer") + '</small></span><span class="amt"><b>' + inr(item.effective_cost_inr) + "</b><s>" + inr(item.listed_price_inr) + "</s></span></div>"
      ).join("") + "</div></section></div>" +
      '<div class="cta-bar"><button class="btn ghost lg" data-act="talkTo" data-arg="shop" aria-label="Ask Perky">' + ic("mic") + '<span class="hide-s">Ask Perky</span></button><button class="btn primary lg" data-act="confirm">Approve · ' + inr(winner.effective_cost_inr) + "</button></div>";
  }
  function compareDemo(id) {
    const r = demoResult(id);
    const b = r.best.o;
    const others = r.ranked.slice(1);
    const card = r.card;
    return head("Best way to pay", { back: "home", noUser: true, sub: r.s.ctx }) +
      '<div class="cmp-grid"><section class="best"><span class="best-tag">' + ic("check") + "Best for you</span>" +
      '<div class="best-h"><div><h2>' + esc(b.name) + "</h2><p>" + esc(b.meta) + '</p></div><div class="best-p"><s>' + inr(b.price + b.fee) + "</s><b>" + inr(r.best.e) + "</b></div></div>" +
      '<div class="rows"><div><span>Price</span><b>' + inr(b.price) + "</b></div>" + (b.fee ? "<div><span>Booking fee</span><b>+" + inr(b.fee) + "</b></div>" : "") +
      (b.off ? "<div><span>Card offer</span><b>−" + inr(b.off) + "</b></div>" : "") +
      '<div class="tot"><span>You pay</span><b>' + inr(r.best.e) + "</b></div></div>" +
      '<div class="payw"><span class="lbl">Pay with</span><div class="payw-c">' + cc(card, "sm") + "<div><b>" + esc(card?.product?.name || "Your card") + "</b><small>" + esc(b.text || "Demo ranking for this flow") + "</small></div></div></div>" +
      '<div class="save-b">' + ic("check") + "<span>You save <b>" + inr(r.save) + "</b> compared with paying the usual way</span></div></section>" +
      '<section class="cmp-r"><h2 class="sec">Other options</h2><div class="list">' + others.map((x, i) =>
        '<div class="lrow static"><span class="rank">' + (i + 2) + '</span><span class="row-t"><b>' + esc(x.o.name) + "</b><small>" + esc(x.o.meta) + "</small></span><span class=\"amt\"><b>" + inr(x.e) + "</b></span></div>"
      ).join("") + '</div><p class="fine left">Travel, hotel and cab search uses the demo catalogue plus your live wallet ranking. Checkout still waits for your approval.</p></section></div>' +
      '<div class="cta-bar"><button class="btn ghost lg" data-act="talkTo" data-arg="' + id + '">' + ic("mic") + '<span class="hide-s">Ask Perky</span></button><button class="btn primary lg" data-act="confirm">Approve · ' + inr(r.best.e) + "</button></div>";
  }

  V.success = function () {
    const b = S.booking || { title: "PerkPilot booking", when: "Today", ref: "PP-DEMO", paid: 0, saved: 0 };
    const card = findCard(b.card_id) || cardByProduct(b.card_id) || activeCards()[0];
    return '<div class="flow-wrap narrow center"><div class="f-body"><div class="done" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg></div>' +
      "<h1 class=\"big\">" + (b.verb === "order" ? "Order placed" : "Booked") + "</h1><p class=\"lede\">Your bank confirmed the payment. A receipt is in Activity.</p>" +
      '<div class="receipt"><div><span>' + esc(b.title) + "</span><b>" + esc(b.when) + "</b></div><div><span>Paid with</span>" + cardMini(card) + "</div><div><span>Amount</span><b>" + inr(b.paid) + "</b></div><div><span>Reference</span><b class=\"mono-t\">" + esc(b.ref) + "</b></div>" +
      '<div class="rs"><span>You saved</span><b>' + inr(b.saved) + "</b></div></div>" +
      toggle("rem", true, "Remind me before it starts", "Perky will call or notify you") + "</div>" +
      '<div class="f-foot"><button class="btn primary lg" data-go="home">Back to home</button><button class="btn ghost lg" data-act="viewBookings">View in Activity</button></div></div>';
  };

  V.call = function () {
    return '<div class="callscr"><div class="call-top"><span class="live"><i></i> Bolna voice call</span><p>Perky · PerkPilot</p></div>' +
      '<div class="call-mid"><div class="ripple"><span></span><span></span><span></span><div class="orb orb-l static">' + ic("spark") + "</div></div>" +
      "<h1>Perky is calling</h1><p class=\"call-why\">About: a card offer that needs your attention<br><small>You allow calls about expiring offers, between 8 AM and 9 PM.</small></p></div>" +
      '<div class="call-act"><button class="cbtn dec" data-act="callDecline"><span>' + ic("phone") + "</span>Decline</button>" +
      '<button class="cbtn txt" data-act="callText"><span>' + ic("keyboard") + "</span>Text me</button>" +
      '<button class="cbtn acc" data-act="callAccept"><span>' + ic("phone") + "</span>Answer</button></div></div>";
  };

  V.profile = function () {
    const p = S.prefs;
    const user = S.user || {};
    return head("Profile", { noUser: true, back: "home" }) +
      '<div class="prof-grid"><div class="pcol">' +
      '<section class="tile who"><span class="avatar lg">' + esc(initials()) + "</span><div><h2>" + esc(user.name || "Your profile") + "</h2><p>" + esc(user.phone_masked || "") + " · Verified</p></div></section>" +
      '<section class="tile"><div class="stack"><label class="lbl">Name<input id="name" value="' + esc(user.name || "") + '"></label><label class="lbl">Email<input id="email" value="' + esc(user.email || "") + '"></label><label class="lbl">City<input id="city" value="' + esc(user.city || "") + '"></label><button class="btn sm primary" data-act="saveProfile">Save profile</button></div></section>' +
      '<section class="tile callme"><div class="tile-h"><span>' + ic("phone") + " Call Perky from any phone</span><span class=\"pill save\">" + (S.snapshot.inbound_number ? "Live" : "Web call") + "</span></div>" +
      '<div class="num">' + esc(S.snapshot.inbound_number || "Use the in-app mic") + "</div><p class=\"muted\">Perky recognises your wallet and picks up where you left off.</p>" +
      (S.snapshot.inbound_number ? '<button class="btn sm ghost" data-act="copyNum">' + ic("copy") + "Copy number</button>" : "") + "</section>" +
      '<h2 class="sec">Voice and language</h2><div class="group"><div class="row col"><b>Main language</b>' + seg("lang", [["en", "English"], ["hi", "हिन्दी"], ["hl", "Hinglish"]], S.lang) + "</div>" +
      toggle("autolang", p.autolang, "Follow my language", "Switch when I switch, even mid-sentence") +
      '<div class="row col"><b>Perky\'s voice</b>' + seg("voice", [["aria", "Aria · warm"], ["kabir", "Kabir · calm"]], p.voice) + "</div>" +
      '<div class="row col"><label for="speed"><b>Speaking speed</b> <small id="speedv">' + Number(p.speed || 1).toFixed(1) + 'x</small></label><input type="range" id="speed" min="0.8" max="1.3" step="0.1" value="' + (p.speed || 1) + '"></div></div>' +
      '<h2 class="sec">Appearance</h2><div class="group"><div class="row col"><b>Theme</b>' + seg("theme", [["system", "System"], ["light", "Light"], ["dark", "Dark"]], S.theme) + "</div></div></div>" +
      '<div class="pcol"><h2 class="sec first">Calls from Perky</h2><div class="group">' +
      toggle("calls", p.calls, "Allow Perky to call me", "Only about things you choose below") +
      toggle("cOffers", p.cOffers, "Offers about to expire", "") + toggle("cDrops", p.cDrops, "Price drops on watched trips", "") +
      toggle("cBenefits", p.cBenefits, "Unused card benefits", "") + toggle("cFollow", p.cFollow, "Booking follow-ups", "") +
      '<div class="row col"><b>At most this many calls a week</b>' + seg("freq", [["1", "1"], ["2", "2"], ["5", "5"]], String(p.freq)) + "</div>" +
      '<button class="row link-row" data-act="previewCall"><span class="row-t"><b>Preview a call from Perky</b><small>See how an incoming call looks</small></span>' + ic("right", "chev") + "</button></div>" +
      '<h2 class="sec">Privacy and security</h2><div class="group">' +
      toggle("confirm", true, "Ask before every payment", "Always on. Your bank also confirms.", true) +
      toggle("share1", p.share1, "Card names and limits", "Needed to compare offers") + toggle("share2", p.share2, "Spending categories", "Used for tips and insights") +
      '<div class="row note-r">' + ic("shield") + "<small>Perky never sees or stores your CVV, PIN or OTP.</small></div></div></div>" +
      '<div class="pcol"><h2 class="sec first">Linked cards</h2><div class="group">' + ((S.user?.cards || []).map((card) =>
        '<div class="row">' + logoImg(card.product?.logo || logoUrl("bank", card.product?.bank_id), card.product?.bank, "logo-img") + '<span class="row-t"><b>' + esc(card.product?.name) + "</b><small>Read-only · •••• " + esc(last4(card)) + '</small></span><button class="link" data-act="card" data-arg="' + esc(card.id) + '">Open</button></div>'
      ).join("") || '<div class="row"><span class="row-t"><b>No cards yet</b></span><button class="link" data-go="add">Add</button></div>') + "</div>" +
      '<h2 class="sec">App</h2><div class="group">' +
      '<button class="row link-row" data-act="install"><span class="row-t"><b>Install PerkPilot</b><small>Add it to your home screen</small></span>' + ic("download", "chev") + "</button>" +
      '<button class="row link-row" data-act="screens"><span class="row-t"><b>Explore every screen</b><small>Jump to any screen in this flow</small></span>' + ic("grid", "chev") + "</button>" +
      '<button class="row link-row" data-act="signout"><span class="row-t"><b>Sign out</b></span>' + ic("out", "chev") + "</button></div></div></div>";
  };

  V.add = function () {
    return '<div class="flow-wrap"><button class="icon-btn back" data-go="' + (S.user?.setup_done ? "wallet" : "setup") + '" aria-label="Back">' + ic("left") + "</button>" +
      '<div class="f-body"><p class="eyebrow">Add a card</p><h1 class="big">Three quiet ways in.</h1><p class="lede">Identify the bank, network and variant. Confirm it. Benefits load automatically.</p>' +
      '<div class="methods">' +
      '<button class="method" data-go="scan"><span class="lic">' + ic("scan") + "</span><span><b>Scan with camera</b><small>Hold the front of the card in frame.</small></span></button>" +
      '<button class="method" data-go="upload"><span class="lic">' + ic("upload") + "</span><span><b>Upload a photo</b><small>The image stays in this browser and is discarded.</small></span></button>" +
      '<button class="method" data-go="search"><span class="lic">' + ic("search") + "</span><span><b>Search the catalogue</b><small>Pick the bank, then the exact card.</small></span></button></div>" +
      '<p class="muted">Try a sample if you do not have a card handy.</p><div class="stack">' +
      '<button class="sample" data-act="sample" data-arg="HDFC BANK REGALIA CREDIT CARD VISA">Sample · HDFC Regalia</button>' +
      '<button class="sample" data-act="sample" data-arg="ICICI BANK AMAZON PAY CREDIT CARD VISA">Sample · ICICI Amazon Pay</button>' +
      '<button class="sample" data-act="sample" data-arg="SBI CARD ELITE CREDIT VISA">Sample · SBI Elite</button></div>' +
      '<div class="note">' + ic("shield") + "<p>PerkPilot never stores CVV, PIN, bank OTP or a full card number.</p></div></div></div>";
  };

  V.scan = function () {
    return '<div class="flow-wrap"><button class="icon-btn back" data-go="add" aria-label="Back">' + ic("left") + "</button>" +
      '<div class="f-body"><p class="eyebrow">Scan</p><h1 class="big">Align the card.</h1><p class="lede">We read the bank and product name, then forget the picture.</p>' +
      '<div class="viewfinder"><video id="camera" playsinline autoplay muted></video><div class="frame"></div><div class="scan-hud" id="scan-status">' + esc(S.scanHint || "Hold the card steady. Recognition starts automatically.") + "</div></div>" +
      '<p class="err">' + esc(S.error) + "</p></div>" +
      '<div class="f-foot"><button class="btn primary lg" data-act="capture">Capture now</button></div></div>';
  };

  V.upload = function () {
    return '<div class="flow-wrap"><button class="icon-btn back" data-go="add" aria-label="Back">' + ic("left") + "</button>" +
      '<div class="f-body"><p class="eyebrow">Upload</p><h1 class="big">Choose a photo.</h1><p class="lede">OCR runs on this device. PerkPilot never stores the image.</p>' +
      '<label class="drop">Drop or choose a card photo<span class="muted">PNG or JPG, processed on this device</span><input id="card-photo" type="file" accept="image/*"></label>' +
      '<img id="upload-preview" class="preview hidden" alt="Card preview">' +
      '<p class="err">' + esc(S.error) + "</p></div></div>";
  };

  V.search = function () {
    const banks = (S.banks || []).map((bank) => '<option value="' + esc(bank.bank_id) + '">' + esc(bank.name) + "</option>").join("");
    return '<div class="flow-wrap"><button class="icon-btn back" data-go="add" aria-label="Back">' + ic("left") + "</button>" +
      '<div class="f-body"><p class="eyebrow">Catalogue</p><h1 class="big">Find the card.</h1>' +
      '<p class="lede">' + (S.live?.cards ? S.live.cards + " Indian cards across " + (S.live.banks || S.banks.length) + " banks." : "Search by product name, then confirm the exact variant.") + "</p>" +
      '<div class="stack"><input id="card-query" placeholder="Regalia, Amazon Pay, debit...">' +
      '<div class="filters"><select id="bank-filter"><option value="">All banks</option>' + (S.banks || []).map((bank) => '<option value="' + esc(bank.bank_id) + '"' + (S.searchBank === bank.bank_id ? " selected" : "") + ">" + esc(bank.name) + "</option>").join("") + "</select>" +
      '<select id="type-filter"><option value="">Credit and debit</option><option value="credit">Credit</option><option value="debit">Debit</option></select></div>' +
      '<div id="catalogue-results" class="stack"></div></div></div></div>';
  };

  V.confirm = function () {
    const pending = S.pending;
    if (!pending?.product) return V.add();
    const product = pending.product;
    return '<div class="flow-wrap"><button class="icon-btn back" data-go="search" aria-label="Back">' + ic("left") + "</button>" +
      '<div class="f-body"><p class="eyebrow">Confirm</p><h1 class="big">Is this your card?</h1><p class="lede">' + (pending.needs_choice ? "Pick the exact variant. Identification is separate from ownership." : "Identification is separate from ownership. You can simulate verification after it is added.") + "</p>" +
      cc({ product, last4: pending.last4, active: true }) +
      '<p class="muted">' + (pending.confidence ? "Match confidence " + Math.round(pending.confidence * 100) + "%" : "Chosen from the catalogue") + (pending.redacted_text ? " · " + esc(pending.redacted_text).slice(0, 90) : "") + "</p>" +
      '<div class="stack"><label class="lbl">Last 4 digits, optional<input id="last4" inputmode="numeric" maxlength="4" value="' + esc(pending.last4 || "") + '" placeholder="4412"></label>' +
      '<label class="lbl">Nickname, optional<input id="nickname" placeholder="Travel card"></label>' +
      (product.benefits || []).map((benefit) => '<div class="benefit"><p>' + esc(benefit) + "</p></div>").join("") +
      ((pending.alternatives || []).length ? '<p class="muted">Other likely matches</p>' : "") +
      (pending.alternatives || []).map((card) => '<button class="choice" data-act="choose" data-arg="' + esc(card.card_id) + '"><b>' + esc(card.name) + "</b><small>" + esc(card.bank) + "</small></button>").join("") +
      '<p class="err">' + esc(S.error) + "</p></div></div>" +
      '<div class="f-foot"><button class="btn primary lg" data-act="confirmCard">Add to wallet</button></div></div>';
  };

  const ROUTES = {
    welcome: { f: 1 }, login: { f: 1 }, verify: { f: 1 }, setup: { f: 1 }, success: { f: 1 }, call: { f: 1, dark: 1 },
    add: { f: 1 }, scan: { f: 1 }, upload: { f: 1 }, search: { f: 1 }, confirm: { f: 1 },
    home: { tab: "home" }, wallet: { tab: "wallet" }, offers: { tab: "offers" }, activity: { tab: "activity" },
    profile: { tab: "profile" }, alerts: { tab: "home" }, insights: { tab: "home" }, compare: { tab: "home" },
  };
  const app = $("#app");
  const view = $("#view");
  const main = $("#main");
  const FLOW_OK = ["welcome", "login", "verify", "setup", "add", "scan", "upload", "search", "confirm"];
  let renderSeq = 0;

  function go(r) {
    if (location.hash.slice(1).replace(/^\//, "") === r) render();
    else location.hash = r;
  }

  async function hydrateRoute(r) {
    if (!S.user) return;
    try {
      if (r === "home") S.home = await api("/api/home");
      if (r === "offers") {
        S.offers = (await api("/api/offers?" + new URLSearchParams({ q: S.offerQ, cat: S.offerCat }))).offers || [];
        const live = await api("/api/catalogue/live").catch(() => S.live);
        if (live) S.live = live;
        if (isStale(S.live?.synced_at)) refreshLiveCatalogue(false);
      }
      if (r === "activity") S.activity = await api("/api/activity");
      if (r === "alerts") S.alerts = (await api("/api/alerts")).alerts || [];
      if (r === "insights") S.insights = await api("/api/insights");
      if (r === "compare" && (S.last === "shop" || !DEMO[S.last])) {
        S.compare = await api("/api/compare", { method: "POST", body: JSON.stringify({ category: "laptop", amount: 80000, objective: S.objective }) });
      }
      if (r === "compare" && S.last === "flight") S.travel = await api("/api/travel", { method: "POST", body: JSON.stringify({ kind: "flight", route: "Delhi to Goa", objective: S.objective }) });
      if (r === "compare" && S.last === "hotel") S.travel = await api("/api/travel", { method: "POST", body: JSON.stringify({ kind: "hotel", city: "Goa", objective: S.objective }) });
      if (r === "compare" && S.last === "cab") S.travel = await api("/api/cabs", { method: "POST", body: JSON.stringify({ objective: S.objective }) });
      if (r === "insights") S.rewards = S.insights?.rewards || await api("/api/rewards");
      if (["home", "wallet", "profile", "offers"].includes(r)) S.user = await api("/api/me");
    } catch (error) {
      S.error = error.message;
    }
  }

  async function render() {
    const seq = ++renderSeq;
    let r = location.hash.slice(1).replace(/^\//, "");
    if (!ROUTES[r]) r = S.user ? (S.user.name && S.user.setup_done ? "home" : "setup") : "welcome";
    if (!S.user && !["welcome", "login", "verify"].includes(r)) r = store.get("seenWelcome", false) ? "login" : "welcome";
    if (S.user && !S.user.name && !["setup", "add", "scan", "upload", "search", "confirm"].includes(r)) r = "setup";
    if (S.user && S.user.name && !S.user.setup_done && !FLOW_OK.includes(r) && r !== "success") r = "setup";
    closeSheet();
    const R = ROUTES[r] || ROUTES.home;
    S.route = r;
    app.dataset.route = r;
    app.classList.toggle("flow", !!R.f);
    app.classList.toggle("dark-flow", !!R.dark);
    if (S.user) await hydrateRoute(r);
    if (seq !== renderSeq) return;
    view.innerHTML = (V[r] || V.home)();
    view.className = "page p-" + r;
    main.scrollTop = 0;
    $$(".nav [data-tab]").forEach((n) => {
      n.classList.toggle("on", n.dataset.tab === R.tab);
      if (n.dataset.tab === R.tab) n.setAttribute("aria-current", "page");
      else n.removeAttribute("aria-current");
    });
    if (r === "welcome") initSlides();
    if (r === "verify") initOtp();
    if (r === "scan") startCamera();
    else stopCamera();
    if (r === "search") refreshCatalogue();
    if (r === "upload") bindUpload();
    document.title = "PerkPilot";
    view.focus({ preventScroll: true });
  }

  function initSlides() {
    const sl = $("#slides");
    if (!sl) return;
    sl.addEventListener("scroll", () => {
      const i = Math.round(sl.scrollLeft / sl.clientWidth);
      S.slide = i;
      $$("#wdots i").forEach((d, k) => d.classList.toggle("on", k === i));
      const next = $("#wnext");
      if (next) next.textContent = i === 2 ? "Get started" : "Continue";
    }, { passive: true });
  }

  function initOtp() {
    const bs = $$(".otp-b");
    bs.forEach((b, i) => {
      b.addEventListener("input", () => {
        b.value = b.value.replace(/\D/g, "").slice(0, 1);
        if (b.value && bs[i + 1]) bs[i + 1].focus();
        if (bs.every((x) => x.value)) setTimeout(A.verify, 250);
      });
      b.addEventListener("keydown", (e) => { if (e.key === "Backspace" && !b.value && bs[i - 1]) bs[i - 1].focus(); });
      b.addEventListener("paste", (e) => {
        const t = (e.clipboardData || window.clipboardData).getData("text").replace(/\D/g, "").slice(0, 6);
        if (!t) return;
        e.preventDefault();
        t.split("").forEach((ch, k) => { if (bs[k]) bs[k].value = ch; });
        bs[Math.min(t.length, 5)].focus();
      });
    });
    let n = 30;
    clearInterval(initOtp._t);
    initOtp._t = setInterval(() => {
      const el = $("#rs");
      if (!el) return clearInterval(initOtp._t);
      n = Math.max(0, n - 1);
      el.textContent = "0:" + String(n).padStart(2, "0");
      if (!n) {
        clearInterval(initOtp._t);
        $("#resend").innerHTML = '<button class="link" data-act="sendOtp">Resend code</button>';
      }
    }, 1000);
    bs[0]?.focus({ preventScroll: true });
  }

  function openSheet(html, cls) {
    const sh = $("#sheet");
    sh.className = "sheet open " + (cls || "");
    sh.innerHTML = '<div class="sheet-card" role="dialog" aria-modal="true"><div class="grab"></div><button class="icon-btn s-x" data-act="closeSheet" aria-label="Close">' + ic("x") + "</button>" + html + "</div>";
    $("#scrim").classList.add("open");
  }
  function closeSheet() {
    $("#sheet").className = "sheet";
    $("#sheet").innerHTML = "";
    $("#scrim").classList.remove("open");
  }

  function cardSheet(id) {
    const card = findCard(id);
    if (!card) return;
    const product = card.product || {};
    const offs = S.offers.filter((o) => o.card_id === card.product_id).slice(0, 3);
    openSheet(cc(card, "lg") + '<h2 class="sh-t">' + esc(card.nickname || product.name) + "</h2>" +
      "<p class=\"muted\">" + esc(product.bank) + " · " + esc(product.type) + " · " + esc(card.verification === "verified" ? "Verified" : "Identified") + "</p>" +
      '<h3 class="sec">Perks</h3><ul class="ben">' + (product.benefits || []).map((p) => "<li>" + ic("check") + "<div><b>" + esc(p) + "</b></div></li>").join("") + "</ul>" +
      '<div class="intel-grid"><div><small>Annual fee</small><b>' + inr(product.annual_fee_inr || 0) + "</b></div><div><small>Lounge</small><b>" + esc(product.lounge?.visits || "See benefits") + "</b></div><div><small>Redemption</small><b>" + esc(product.redemption?.note || "Catalogue") + "</b></div></div>" +
      (offs.length ? '<h3 class="sec">Live offers on this card</h3><div class="list">' + offs.map((o) =>
        '<div class="lrow static">' + (o.logo ? logoImg(o.logo, o.merchant, "logo-img") : '<span class="mono-l">' + esc(o.mono) + "</span>") + '<span class="row-t"><b>' + esc(o.merchant) + "</b><small>" + esc(o.text) + '</small></span><span class="exp">' + esc(o.ends) + "</span></div>"
      ).join("") + "</div>" : "") +
      '<div class="stack" style="margin-top:16px">' +
      '<label class="lbl">Nickname<input id="edit-nickname" value="' + esc(card.nickname || "") + '"></label>' +
      '<button class="btn ghost block" data-act="saveNick" data-arg="' + esc(card.id) + '">Save nickname</button>' +
      (card.verification !== "verified" ? '<button class="btn primary block" data-act="verifyCard" data-arg="' + esc(card.id) + '">Simulate bank verification</button>' : "") +
      '<button class="btn ghost block" data-act="toggleCard" data-arg="' + esc(card.id) + '">' + (card.active ? "Pause this card" : "Reactivate card") + "</button>" +
      '<button class="btn ghost block" data-act="removeCard" data-arg="' + esc(card.id) + '">Remove from wallet</button>' +
      '<p class="fine left">Verified means a simulated bank consent. No card OTP was collected.</p></div>', "tall");
  }

  function confirmSheet() {
    if (S.last === "shop" || !DEMO[S.last]) {
      const { winner, card } = laptopView();
      if (!winner) return toast("Add a card before approving.");
      openSheet('<h2 class="sh-t">Confirm order</h2>' +
        '<div class="sum"><div class="sum-i">' + ic("bag") + "</div><div><b>Laptop at " + esc(winner.merchant) + "</b><small>Listed " + inr(winner.listed_price_inr) + "</small></div></div>" +
        '<div class="rows"><div><span>Listed price</span><b>' + inr(winner.listed_price_inr) + "</b></div>" +
        "<div><span>Value back</span><b class=\"g\">−" + inr(winner.net_value_inr) + "</b></div>" +
        '<div class="tot"><span>You pay</span><b>' + inr(winner.effective_cost_inr) + "</b></div></div>" +
        '<div class="payw-c tight">' + cc(card, "sm") + "<div><b>" + esc(winner.card_name) + "</b><small>•••• " + esc(last4(card)) + "</small></div></div>" +
        '<div class="note">' + ic("lock") + "<p>You will confirm on your bank's secure page. Perky never sees your OTP or PIN.</p></div>" +
        '<button class="btn primary lg block" data-act="authorize">Continue to bank</button>', "tall");
      return;
    }
    const r = demoResult(S.last);
    const b = r.best.o;
    openSheet('<h2 class="sh-t">Confirm ' + (r.s.verb === "order" ? "order" : "booking") + "</h2>" +
      '<div class="sum"><div class="sum-i">' + ic(r.s.icon) + "</div><div><b>" + esc(b.name) + "</b><small>" + esc(r.s.ctx) + "</small></div></div>" +
      '<div class="rows"><div><span>Price</span><b>' + inr(b.price) + "</b></div>" + (b.fee ? "<div><span>Booking fee</span><b>+" + inr(b.fee) + "</b></div>" : "") +
      (b.off ? "<div><span>Card offer</span><b class=\"g\">−" + inr(b.off) + "</b></div>" : "") +
      '<div class="tot"><span>You pay</span><b>' + inr(r.best.e) + "</b></div></div>" +
      '<div class="payw-c tight">' + cc(r.card, "sm") + "<div><b>" + esc(r.card?.product?.name || "Your card") + "</b></div></div>" +
      '<div class="note">' + ic("lock") + "<p>You will confirm on your bank's secure page. Perky never sees your OTP or PIN.</p></div>" +
      '<button class="btn primary lg block" data-act="authorize">Continue to bank</button>', "tall");
  }
  function authSheet() {
    const laptop = S.last === "shop" || !DEMO[S.last];
    const amount = laptop ? laptopView().winner?.effective_cost_inr : demoResult(S.last).best.e;
    const card = laptop ? laptopView().card : demoResult(S.last).card;
    const name = laptop ? laptopView().winner?.merchant : demoResult(S.last).best.o.name;
    openSheet('<div class="bank">' + logoImg(card?.product?.logo || logoUrl("bank", card?.product?.bank_id), card?.product?.bank || "Bank", "logo-img lg") + '<b>' + esc(card?.product?.bank || "Bank") + '</b><span class="pill">Secure page</span></div>' +
      '<h2 class="sh-t center">Verify it is you</h2><p class="lede center">Approve a payment of <b>' + inr(amount) + "</b> to " + esc(name) + " with your " + esc(card?.product?.name || "card") + ".</p>" +
      '<button class="fp" data-act="pay" aria-label="Use fingerprint">' + ic("finger") + '</button><p class="fine">Touch to approve · demo only</p>', "tall");
  }
  function paySheetBusy() {
    openSheet('<div class="busy"><i class="spin"></i><h2 class="sh-t center">Confirming with your bank…</h2></div>', "tall nox");
  }

  const VO = { open: false, state: "idle" };
  const L = {
    en: { idle: "Tap the mic and ask Perky", listen: "Listening…", think: "Checking your cards and offers…", speak: "Perky is speaking", wait: "Waiting for your go-ahead", book: "Yes, book it", order: "Yes, place the order", later: "Not now", details: "See details", again: "Ask again", type: "Type", mute: "Mute", end: "End", ph: "Type your request", working: "Perky is working", tryit: "Try asking" },
    hi: { idle: "माइक दबाएँ और Perky से पूछें", listen: "सुन रही हूँ…", think: "आपके कार्ड और ऑफ़र देख रही हूँ…", speak: "Perky बोल रही है", wait: "आपकी मंज़ूरी का इंतज़ार", book: "हाँ, बुक करो", order: "हाँ, ऑर्डर करो", later: "अभी नहीं", details: "विवरण देखें", again: "फिर पूछें", type: "टाइप", mute: "म्यूट", end: "खत्म", ph: "अपनी बात लिखें", working: "Perky काम कर रही है", tryit: "पूछकर देखें" },
    hl: { idle: "Mic dabayein aur Perky se poochein", listen: "Sun rahi hoon…", think: "Aapke cards aur offers dekh rahi hoon…", speak: "Perky bol rahi hai", wait: "Aapki approval ka wait", book: "Haan, book karo", order: "Haan, order karo", later: "Abhi nahi", details: "Details dekhein", again: "Dobara poochein", type: "Type", mute: "Mute", end: "End", ph: "Apni baat likhein", working: "Perky kaam kar rahi hai", tryit: "Poochkar dekhein" },
  };

  function buildVoice() {
    $("#voice").innerHTML =
      '<div class="v-top"><button class="icon-btn" data-act="vclose" aria-label="Close Perky">' + ic("x") + "</button>" +
      '<div class="v-title"><b>Perky</b><span class="live"><i></i>Live · Bolna voice</span></div>' + seg("vlang", [["en", "EN"], ["hi", "हिं"], ["hl", "Hing"]], S.lang, "sm") + "</div>" +
      '<div class="v-scroll" id="v-scroll"><div class="v-orbwrap"><button class="orb orb-xl" id="v-orb" data-act="vmic" aria-label="Start talking">' + orbInner() + "</button>" +
      '<p class="v-state" id="v-state" aria-live="polite"></p><p class="v-live" id="v-live"></p></div>' +
      '<div class="v-idle" id="v-idle"></div>' +
      '<div class="v-feed" id="v-feed"><div class="bub u" id="b-u" hidden></div>' +
      '<div class="tools" id="v-tools" hidden></div><div class="canvas" id="v-canvas" hidden></div>' +
      '<div class="bub p" id="b-p" hidden></div><div class="v-act" id="v-act" hidden></div></div></div>' +
      '<div class="v-foot" id="v-foot"></div>';
    renderVoiceStatic();
  }
  function renderVoiceStatic() {
    const t = L[S.lang];
    const idle = $("#v-idle");
    if (!idle) return;
    idle.innerHTML = '<p class="eyebrow">' + t.tryit + "</p>" +
      [["shop", "bag", "Which card should I use to buy a laptop?"], ["cab", "car", DEMO.cab.q[S.lang]], ["flight", "plane", DEMO.flight.q[S.lang]], ["hotel", "hotel", DEMO.hotel.q[S.lang]]].map((row) =>
        '<button class="try" data-act="vplay" data-arg="' + row[0] + '">' + ic(row[1]) + "<span>" + esc(row[2]) + "</span></button>"
      ).join("");
    $("#v-foot").innerHTML =
      '<button class="vf" data-act="vmute" aria-pressed="' + S.muted + '">' + ic(S.muted ? "micoff" : "mic") + "<span>" + t.mute + "</span></button>" +
      '<button class="vf" data-act="vtype">' + ic("keyboard") + "<span>" + t.type + "</span></button>" +
      '<button class="vf" data-act="vagain">' + ic("spark") + "<span>" + t.again + "</span></button>" +
      '<button class="vf end" data-act="vclose">' + ic("phone") + "<span>" + t.end + "</span></button>";
    const st = $("#v-state");
    if (st && VO.state === "idle") st.textContent = t.idle;
  }
  function setVoiceState(s) {
    VO.state = s;
    const voice = $("#voice");
    if (voice) voice.dataset.state = s;
    const t = L[S.lang];
    const map = { idle: t.idle, listening: t.listen, thinking: t.think, speaking: t.speak, await: t.wait, connecting: "Connecting…" };
    const st = $("#v-state");
    if (st) st.textContent = map[s] || s;
  }
  function openVoice(id) {
    if (!VO.open) buildVoice();
    VO.open = true;
    $("#voice").classList.add("open");
    app.classList.add("vopen");
    $("#scrim-v").classList.add("open");
    closeSheet();
    resetVoice();
    if (id) {
      S.last = id;
      playAssist(id);
    } else $("#v-orb")?.focus({ preventScroll: true });
  }
  function closeVoice() {
    VO.open = false;
    $("#voice").classList.remove("open");
    app.classList.remove("vopen");
    $("#scrim-v").classList.remove("open");
    if (!["idle", "ended", "failed"].includes(S.callState)) S.call?.stop();
  }
  function resetVoice() {
    ["b-u", "v-tools", "v-canvas", "b-p", "v-act"].forEach((id) => {
      const e = $("#" + id);
      if (e) { e.hidden = true; e.innerHTML = ""; }
    });
    const live = $("#v-live");
    if (live) live.textContent = "";
    $("#voice")?.classList.remove("active");
    setVoiceState("idle");
    renderVoiceStatic();
  }

  function ensureCall() {
    if (S.call) return S.call;
    if (!window.BolnaWebCall) return null;
    S.call = new window.BolnaWebCall({ sessionUrl: "/voice/session" });
    S.call.on("state-change", (next) => {
      S.callState = next;
      if (!VO.open) return;
      if (["connecting", "ringing"].includes(next)) setVoiceState("connecting");
      if (["connected", "listening", "active"].includes(next)) setVoiceState("listening");
      if (next === "speaking") setVoiceState("speaking");
      if (["ended", "idle", "failed"].includes(next)) setVoiceState("await");
    });
    S.call.on("error", (error) => {
      toast(error.message || error.code || "Call failed");
      setVoiceState("idle");
    });
    S.call.on("call-end", () => {
      recordTalk("Talked with Perky", "Web call ended");
      refreshTalks();
    });
    return S.call;
  }

  function bolnaLanguage(lang) {
    return lang === "en" ? "en" : "hi";
  }

  async function startBolna() {
    const call = ensureCall();
    if (!call) {
      toast("Bolna web call is unavailable in this browser.");
      return false;
    }
    try {
      setVoiceState("connecting");
      const follow = S.prefs.autolang !== false;
      const startLanguage = bolnaLanguage(S.lang);
      await call.start({
        userData: {
          user_id: S.user?.user_id,
          name: S.user?.name,
          agent_language: startLanguage,
          last_language: startLanguage,
          follow_language: follow,
        },
      });
      return true;
    } catch (error) {
      toast(error.message || "Could not start the web call");
      setVoiceState("idle");
      return false;
    }
  }

  async function playAssist(id, typed) {
    S.last = id || "shop";
    $("#voice")?.classList.add("active");
    const utter = typed || (id === "shop" ? "Which card should I use to buy a laptop?" : (DEMO[id] || DEMO.cab).q[S.lang]);
    const bu = $("#b-u");
    if (bu) { bu.hidden = false; bu.textContent = utter; }
    setVoiceState("thinking");
    const tools = $("#v-tools");
    if (tools) {
      tools.hidden = false;
      const steps = (S.toolLog.length ? S.toolLog : [{ tool: "get_user_wallet" }, { tool: "search_offers" }, { tool: "check_offer_eligibility" }, { tool: "compare_cards" }]);
      tools.innerHTML = '<p class="eyebrow">' + L[S.lang].working + "</p><ul>" +
        steps.map((x) => '<li class="done"><span class="ti"></span><code>' + esc(x.tool) + "()</code><small>Live wallet intelligence</small></li>").join("") + "</ul>";
    }
    try {
      const discovery = await api("/api/orchestrate", { method: "POST", body: JSON.stringify({ utterance: utter, intent: S.last === "shop" ? "purchase" : S.last, amount: S.last === "shop" ? 80000 : undefined, objective: S.objective, city: S.last === "hotel" ? "Goa" : undefined, route: S.last === "flight" ? "Delhi to Goa" : undefined }) });
      S.discovery = discovery;
      S.toolLog = discovery.steps || [];
      if (discovery.comparison) S.compare = discovery.comparison;
      if (discovery.travel) S.travel = discovery.travel;
      if (discovery.cabs) S.travel = discovery.cabs;
      if (S.last === "shop" && !S.compare) {
        S.compare = await api("/api/compare", { method: "POST", body: JSON.stringify({ category: "laptop", amount: 80000, objective: S.objective }) });
      }
      if ((S.last === "hotel" || S.last === "flight") && !S.travel) {
        S.travel = await api("/api/travel", { method: "POST", body: JSON.stringify({ kind: S.last, city: "Goa", route: "Delhi to Goa", objective: S.objective }) });
      }
      if (S.last === "cab" && !S.travel) {
        S.travel = await api("/api/cabs", { method: "POST", body: JSON.stringify({ objective: S.objective }) });
      }
      if (tools && S.toolLog.length) {
        tools.innerHTML = '<p class="eyebrow">' + L[S.lang].working + "</p><ul>" +
          S.toolLog.map((x) => '<li class="done"><span class="ti"></span><code>' + esc(x.tool) + "()</code><small>Live wallet intelligence</small></li>").join("") + "</ul>";
      }
    } catch (error) {
      toast(error.message);
    }
    const cv = $("#v-canvas");
    if (cv) {
      cv.hidden = false;
      cv.innerHTML = canvasHtml();
    }
    const bp = $("#b-p");
    if (bp) {
      bp.hidden = false;
      bp.textContent = spokenLine();
    }
    setVoiceState("await");
    const act = $("#v-act");
    if (act) {
      act.hidden = false;
      const verb = S.last === "shop" || DEMO[S.last]?.verb === "order" ? L[S.lang].order : L[S.lang].book;
      act.innerHTML = '<button class="btn primary lg" data-act="confirm">' + ic("check") + verb + "</button>" +
        '<div class="v-act2"><button class="btn ghost" data-act="vdetails">' + L[S.lang].details + '</button><button class="btn ghost" data-act="startLive">' + ic("mic") + " Talk live</button></div>";
    }
    startBolna();
  }

  function spokenLine() {
    if (S.discovery?.plan?.missing?.length) return S.discovery.spoken || S.discovery.plan.ask;
    if (S.last === "shop") return S.compare?.spoken_recommendation || "Add a card so I can compare your wallet.";
    if (S.travel?.spoken_recommendation) return S.travel.spoken_recommendation + " Shall I book it?";
    const r = demoResult(S.last);
    return r.best.o.name + " comes to " + inr(r.best.e) + " with your card offer. Shall I book it?";
  }
  function canvasHtml() {
    if (S.last === "shop") {
      const { ranking, winner, save } = laptopView();
      return '<div class="cv-h"><span>Live on your screen</span><span class="pill">Wallet ranking</span></div>' +
        '<div class="cv-cards">' + activeCards().slice(0, 3).map((card) =>
          '<div class="cv-c ' + (winner && card.product_id === winner.card_id ? "hi" : "") + '">' + cc(card, "xs") + (winner && card.product_id === winner.card_id ? "<em>Best</em>" : "") + "</div>"
        ).join("") + "</div>" +
        '<ul class="cv-o">' + ranking.slice(0, 4).map((item) =>
          '<li class="' + (winner && item.card_id === winner.card_id && item.merchant_id === winner.merchant_id ? "best" : "") + '"><div><b>' + esc(item.merchant) + "</b><small>" + esc(item.card_name) + "</small></div>" +
          '<div class="cv-p"><b>' + inr(item.effective_cost_inr) + "</b><s>" + inr(item.listed_price_inr) + "</s></div></li>"
        ).join("") + "</ul>" +
        (winner ? '<div class="save-b">' + ic("check") + "<span>Saves <b>" + inr(save) + "</b> with " + esc(winner.card_name) + "</span></div>" : "");
    }
    const r = demoResult(S.last);
    return '<div class="cv-h"><span>Live on your screen</span><span class="pill">Demo flow</span></div>' +
      '<ul class="cv-o">' + r.ranked.map((x) =>
        '<li class="' + (x.o.id === r.best.o.id ? "best" : "") + '"><div><b>' + esc(x.o.name) + "</b><small>" + esc(x.o.meta) + "</small></div><div class=\"cv-p\"><b>" + inr(x.e) + "</b></div></li>"
      ).join("") + "</ul>";
  }

  async function recordTalk(title, outcome) {
    if (!S.user) return;
    try {
      await api("/api/activity", {
        method: "POST",
        body: JSON.stringify({ title, outcome, mode: "In app", lang: S.lastLanguage || S.lang, tools: ["get_user_wallet", "compare_cards"] }),
      });
    } catch (error) {
      toast(error.message || "Could not save this conversation yet.");
    }
  }

  async function refreshTalks() {
    if (!S.user) return;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 1200 : 1800));
      try {
        S.activity = await api("/api/activity");
        const latest = (S.activity.talks || [])[0];
        if (latest?.lang) {
          S.lastLanguage = latest.lang === "hl" ? "hi" : latest.lang;
          store.set("lastLanguage", S.lastLanguage);
          if (S.prefs.autolang !== false) {
            S.lang = latest.lang === "hi" && store.get("lang") === "hl" ? "hl" : (latest.lang === "en" || latest.lang === "hi" ? latest.lang : S.lang);
            store.set("lang", S.lang);
          }
        }
        S.user = await api("/api/me");
        if (latest?.execution_id || latest?.lines?.length) break;
      } catch {
        /* webhook persistence can arrive a few seconds after hangup */
      }
    }
    if (S.route === "activity") render();
    if (VO.open && VO.state === "idle") renderVoiceStatic();
  }

  function guess(text) {
    const t = text.toLowerCase();
    if (/hotel|stay|resort|room|होटल/.test(t)) return "hotel";
    if (/flight|goa|fly|plane|उड़ान|फ्लाइट/.test(t)) return "flight";
    if (/cab|airport|ride|कैब/.test(t)) return "cab";
    if (/food|dinner|eat|खाना/.test(t)) return "food";
    return "shop";
  }

  function stopCamera() {
    S.scanLoop = false;
    S.scanBusy = false;
    S.stream?.getTracks().forEach((track) => track.stop());
    S.stream = null;
  }
  async function startCamera() {
    stopCamera();
    const video = $("#camera");
    if (!video) return;
    try {
      S.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      video.srcObject = S.stream;
      await video.play().catch(() => {});
      S.scanLoop = true;
      S.scanHint = "Loading the on-device reader…";
      setScanStatus(S.scanHint);
      ensureOcrWorker().then(() => liveScan()).catch((error) => setScanStatus(error.message));
    } catch {
      S.error = "Camera permission is needed to scan. You can upload a photo or search instead.";
      toast(S.error);
    }
  }
  function setScanStatus(text) {
    S.scanHint = text;
    const hud = $("#scan-status");
    if (hud) hud.textContent = text;
  }
  async function loadTesseract() {
    if (window.Tesseract) return window.Tesseract;
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load on-device OCR."));
      document.head.appendChild(script);
    });
    return window.Tesseract;
  }
  async function ensureOcrWorker() {
    if (S.ocrWorker) return S.ocrWorker;
    const Tesseract = await loadTesseract();
    S.ocrWorker = await Tesseract.createWorker("eng");
    await S.ocrWorker.setParameters({
      tessedit_pageseg_mode: "6",
      tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789•* /-.",
    });
    return S.ocrWorker;
  }
  function cardCanvas(source) {
    const canvas = document.createElement("canvas");
    const width = source.videoWidth || source.naturalWidth || source.width || 1280;
    const height = source.videoHeight || source.naturalHeight || source.height || 720;
    const sx = width * 0.1;
    const sy = height * 0.18;
    const sw = width * 0.8;
    const sh = height * 0.64;
    canvas.width = 900;
    canvas.height = Math.round(900 * (sh / sw));
    const ctx = canvas.getContext("2d");
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < image.data.length; i += 4) {
      const gray = image.data[i] * 0.3 + image.data[i + 1] * 0.59 + image.data[i + 2] * 0.11;
      const boosted = Math.max(0, Math.min(255, (gray - 128) * 1.35 + 128));
      image.data[i] = image.data[i + 1] = image.data[i + 2] = boosted;
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
  async function liveScan() {
    if (!S.scanLoop || S.route !== "scan") return;
    const video = $("#camera");
    if (!video || !video.videoWidth || S.scanBusy) {
      setTimeout(liveScan, 700);
      return;
    }
    S.scanBusy = true;
    try {
      if (!S.scanHint || /Loading|Hold the card|Reading the card/.test(S.scanHint)) setScanStatus("Reading the card…");
      const text = await ocrImage(cardCanvas(video));
      if (!S.scanLoop || S.route !== "scan") return;
      if (!String(text || "").trim()) {
        setScanStatus("No card text yet. Fill the frame and hold still.");
      } else {
        const redacted = redactClientText(text);
        const result = await api("/api/cards/identify", { method: "POST", body: JSON.stringify({ ocr_text: redacted, query: redacted }) });
        if (result.product && result.confidence >= 0.72 && !result.needs_choice) {
          S.scanHits = S.scanHits?.id === result.product.card_id ? S.scanHits.count + 1 : { id: result.product.card_id, count: 1 };
          setScanStatus(result.product.name + " · " + Math.round(result.confidence * 100) + "%");
          if (S.scanHits.count >= 2) {
            S.pending = { ...result, source: "scan" };
            S.scanLoop = false;
            stopCamera();
            go("confirm");
            return;
          }
        } else if (result.matched) {
          setScanStatus((result.bank || "Card") + " detected. Keep holding or capture to choose the variant.");
        } else {
          setScanStatus("Still reading. Align the bank and card name in the frame.");
        }
      }
    } catch (error) {
      setScanStatus(error.message || "Could not read this frame.");
    }
    S.scanBusy = false;
    if (S.scanLoop && S.route === "scan") setTimeout(liveScan, 500);
  }
  function redactClientText(text) {
    return String(text || "").replace(/\b(?:\d[ -]*?){13,19}\b/g, (match) => {
      const digits = match.replace(/\D/g, "");
      return digits.length >= 13 ? "•••• " + digits.slice(-4) : match;
    });
  }
  async function identifyFromText(text, source) {
    const redacted = redactClientText(text);
    const result = await api("/api/cards/identify", { method: "POST", body: JSON.stringify({ ocr_text: redacted, query: redacted }) });
    if (!result.matched) {
      toast("Could not identify that card. Search the catalogue instead.");
      go("search");
      return result;
    }
    if (!result.product && result.bank_id) {
      S.searchBank = result.bank_id;
      toast("Bank recognised. Choose the exact card.");
      go("search");
      return result;
    }
    S.pending = { ...result, source };
    S.error = "";
    go("confirm");
    return result;
  }
  async function readCardText(image, preferCrop) {
    const cropped = preferCrop ? await ocrImage(cardCanvas(image)) : "";
    if (preferCrop && String(cropped || "").trim().length >= 8) return cropped;
    const full = await ocrImage(image);
    return [cropped, full].filter((part) => String(part || "").trim()).join("\n");
  }
  async function ocrImage(image) {
    const worker = await ensureOcrWorker();
    const { data } = await worker.recognize(image);
    return data?.text || "";
  }
  function relativeTime(value) {
    const stamp = Date.parse(value || "");
    if (Number.isNaN(stamp)) return "just now";
    const minutes = Math.max(0, Math.round((Date.now() - stamp) / 60000));
    if (minutes < 1) return "just now";
    if (minutes < 60) return minutes + " min ago";
    const hours = Math.round(minutes / 60);
    return hours + " hr ago";
  }
  function isStale(value) {
    const stamp = Date.parse(value || "");
    return Number.isNaN(stamp) || Date.now() - stamp > 15 * 60 * 1000;
  }
  function offerFreshness() {
    const matched = (S.user?.cards || []).filter((card) => card.active !== false).length;
    return "Matched to " + matched + " card" + (matched === 1 ? "" : "s") + (S.live?.synced_at ? " · live " + relativeTime(S.live.synced_at) : "");
  }
  async function refreshLiveCatalogue(showToast) {
    if (S.refreshingLive) return;
    S.refreshingLive = true;
    if (showToast) toast("Refreshing live offers…");
    try {
      const result = await api("/api/catalogue/refresh", { method: "POST", body: "{}" });
      S.live = result.live || S.live;
      if (S.user) S.offers = (await api("/api/offers?" + new URLSearchParams({ q: S.offerQ, cat: S.offerCat }))).offers || [];
      if (S.user && S.route === "home") S.home = await api("/api/home").catch(() => S.home);
      if (S.route === "offers" || S.route === "home") render();
      if (showToast) toast("Live offers updated");
    } catch (error) {
      if (showToast) toast(error.message);
    }
    S.refreshingLive = false;
  }
  async function refreshWalletViews() {
    if (!S.user) return;
    S.user = await api("/api/me");
    if (S.route === "home") S.home = await api("/api/home");
    if (S.route === "offers" || S.offers) S.offers = (await api("/api/offers?" + new URLSearchParams({ q: S.offerQ, cat: S.offerCat }))).offers || [];
    if (["home", "wallet", "offers"].includes(S.route)) render();
  }
  async function refreshCatalogue() {
    const query = $("#card-query")?.value || "";
    const bank_id = $("#bank-filter")?.value || S.searchBank || "";
    const type = $("#type-filter")?.value || "";
    const result = await api("/api/catalogue/cards?" + new URLSearchParams({ q: query, bank_id, type }));
    S.catalogue = result.cards || [];
    const target = $("#catalogue-results");
    if (!target) return;
    target.innerHTML = S.catalogue.length
      ? S.catalogue.map((card) => '<button class="choice choice-logo" data-act="choose" data-arg="' + esc(card.card_id) + '">' + logoImg(card.logo || logoUrl("bank", card.bank_id), card.bank, "logo-img") + "<span><b>" + esc(card.name) + "</b><small>" + esc(card.bank) + " · " + esc(card.type) + " · " + esc(card.network) + "</small></span></button>").join("")
      : '<p class="muted">No matching cards.</p>';
  }
  async function chooseProduct(cardId, source) {
    const product = await api("/api/catalogue/cards/" + cardId);
    S.pending = { product, last4: "", alternatives: [], source: source || "manual" };
    go("confirm");
  }
  function bindUpload() {
    $("#card-photo")?.addEventListener("change", async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const preview = $("#upload-preview");
      preview.src = url;
      preview.classList.remove("hidden");
      try {
        toast("Reading the card…");
        await preview.decode?.().catch(() => {});
        const text = await readCardText(preview, true);
        URL.revokeObjectURL(url);
        preview.removeAttribute("src");
        await identifyFromText(text, "upload");
      } catch (error) {
        URL.revokeObjectURL(url);
        toast(error.message);
      }
    });
  }

  const A = {
    talk() { openVoice(); },
    talkTo(id) { openVoice(id); },
    vplay(id) { playAssist(id); },
    async vmic() {
      if (VO.state === "idle" || VO.state === "await") await startBolna();
    },
    vagain() { resetVoice(); },
    vclose() { closeVoice(); },
    vmute() {
      S.muted = !S.muted;
      S.call?.setMuted?.(S.muted);
      renderVoiceStatic();
      toast(S.muted ? "Microphone muted" : "Microphone on");
    },
    vtype() {
      const t = L[S.lang];
      $("#v-foot").innerHTML = '<form class="v-form" id="v-form"><input id="v-in" placeholder="' + t.ph + '" aria-label="' + t.ph + '" autocomplete="off"><button class="btn primary" type="submit">Send</button><button class="icon-btn" type="button" data-act="vtypex" aria-label="Back to voice">' + ic("mic") + "</button></form>";
      $("#v-in").focus();
    },
    vtypex() { renderVoiceStatic(); },
    vdetails() { if (window.innerWidth < 1100) closeVoice(); go("compare"); },
    startLive() { startBolna(); },
    confirm() { confirmSheet(); },
    authorize() { authSheet(); },
    async pay() {
      paySheetBusy();
      const laptop = S.last === "shop" || !DEMO[S.last];
      const payload = laptop
        ? {
          kind: "shop",
          title: "Laptop at " + (laptopView().winner?.merchant || "store"),
          when: "Today",
          paid: laptopView().winner?.effective_cost_inr || 0,
          saved: laptopView().save || 0,
          card_id: laptopView().winner?.card_id,
          card_label: laptopView().winner?.card_name,
          verb: "order",
        }
        : {
          kind: DEMO[S.last].kind,
          title: demoResult(S.last).best.o.name,
          when: DEMO[S.last].ctx.split(" · ").slice(0, 2).join(" · "),
          paid: demoResult(S.last).best.e,
          saved: demoResult(S.last).save,
          card_id: demoResult(S.last).card?.product_id,
          card_label: demoResult(S.last).card?.product?.name,
          verb: DEMO[S.last].verb,
        };
      try {
        const result = await api("/api/bookings", { method: "POST", body: JSON.stringify(payload) });
        S.booking = result.booking;
        S.user = result.wallet;
      } catch (error) {
        toast(error.message);
        return;
      }
      closeVoice();
      go("success");
    },
    closeSheet() { closeSheet(); },
    card(id) { cardSheet(id); },
    async save(id) {
      const result = await api("/api/offers/" + id + "/save", { method: "POST", body: "{}" });
      if (result.saved) toast("Saved. Perky will remind you before it ends.");
      S.offers = (await api("/api/offers?" + new URLSearchParams({ q: S.offerQ, cat: S.offerCat }))).offers || [];
      const list = $("#offer-list");
      if (list) list.innerHTML = offerList(S.offers);
    },
    offerCat(c) { S.offerCat = c; go("offers"); },
    refreshOffers() { refreshLiveCatalogue(true); },
    async offerOpen(id) {
      const offer = (S.offers || []).find((item) => item.id === id);
      if (!offer) return;
      let eligibility = { eligible: offer.eligible, reasons: offer.eligibility_reasons || [], spoken: "" };
      try {
        eligibility = await api("/api/eligibility", { method: "POST", body: JSON.stringify({ offer_id: id, merchant: offer.merchant_id, amount: offer.min_transaction_inr || 80000 }) });
      } catch (error) {
        toast(error.message);
      }
      openSheet("<h2 class=\"sh-t\">" + esc(offer.merchant) + "</h2><p class=\"muted\">" + esc(offer.card_name) + " · " + esc(offer.ends) + "</p>" +
        '<div class="o-meta"><span class="pill ' + (offer.verified ? "save" : "") + '">' + (offer.verified ? "Verified source" : "Unverified") + "</span><span class=\"pill " + (eligibility.eligible ? "save" : "") + '">' + (eligibility.eligible ? "Eligible" : "Not eligible") + "</span></div>" +
        "<p>" + esc(offer.text) + "</p>" +
        (offer.live_snippet ? '<p class="live-note">Live source: ' + esc(offer.live_snippet) + "</p>" : "") +
        '<div class="rows"><div><span>Min spend</span><b>' + inr(offer.min_transaction_inr || 0) + "</b></div><div><span>Cap</span><b>" + (offer.max_discount_inr ? inr(offer.max_discount_inr) : "None") + "</b></div><div><span>Confidence</span><b>" + Math.round((offer.source_confidence || 0) * 100) + "%</b></div></div>" +
        ((eligibility.reasons || []).length ? '<ul class="ben">' + eligibility.reasons.map((reason) => "<li>" + ic("help") + "<div><b>" + esc(reason) + "</b></div></li>").join("") + "</ul>" : '<p class="muted">This card, merchant and wallet pass the current eligibility checks.</p>') +
        '<p class="fine left">Last verified ' + esc((offer.last_verified || "").slice(0, 10) || "today") + ". Confirm the offer at checkout.</p>" +
        '<button class="btn primary block" data-act="talkTo" data-arg="' + (offer.cat === "travel" ? "flight" : offer.cat === "food" ? "food" : "shop") + '">' + ic("mic") + "Ask Perky to use this</button>", "tall");
    },
    async objective(goal) {
      S.objective = goal;
      store.set("objective", goal);
      if (S.route === "compare") render();
    },
    seg(v, el) {
      const n = el.dataset.name;
      if (n === "lang") { S.lang = v; S.lastLanguage = v === "en" ? "en" : "hi"; store.set("lang", v); store.set("lastLanguage", S.lastLanguage); if (S.user) persistPrefs(); if (["home", "profile", "login"].includes(S.route)) render(); if (VO.open && VO.state === "idle") renderVoiceStatic(); }
      if (n === "vlang") { S.lang = v; S.lastLanguage = v === "en" ? "en" : "hi"; store.set("lang", v); store.set("lastLanguage", S.lastLanguage); if (S.user) persistPrefs(); if (VO.state === "idle") renderVoiceStatic(); }
      if (n === "theme") { S.theme = v; store.set("theme", v); applyTheme(); $$("[data-seg=theme] button").forEach((b) => b.setAttribute("aria-selected", b.dataset.val === v)); }
      if (n === "voice") { S.prefs.voice = v; persistPrefs(); toast("Voice changed"); }
      if (n === "freq") { S.prefs.freq = +v; persistPrefs(); }
      if (n === "act") { S.actTab = v; render(); }
    },
    "talk-open"(id) {
      const t = (S.activity.talks || []).find((x) => x.id === id);
      if (!t) return;
      openSheet("<h2 class=\"sh-t\">" + esc(t.title) + "</h2><p class=\"muted\">" + esc(t.when) + " · " + esc(t.mode) + " · " + esc(t.lang) + (t.dur ? " · " + esc(t.dur) : "") + "</p>" +
        '<p class="out big-o">' + esc(t.summary || t.outcome) + "</p>" +
        ((t.lines || []).length ? '<div class="list">' + t.lines.map((line) => "<p class=\"muted\">" + esc(line) + "</p>").join("") + "</div>" : "") +
        '<button class="btn primary block" data-act="talkTo" data-arg="shop">' + ic("mic") + "Continue with Perky</button>");
    },
    booking(id) {
      const b = (S.activity.bookings || S.user?.bookings || []).find((x) => x.id === id);
      if (!b) return;
      openSheet("<h2 class=\"sh-t\">" + esc(b.title) + "</h2><p class=\"muted\">" + esc(b.when) + "</p><div class=\"receipt\"><div><span>Status</span><b>" + esc(b.status) + "</b></div><div><span>Amount</span><b>" + inr(b.paid) + "</b></div><div><span>Reference</span><b class=\"mono-t\">" + esc(b.ref) + "</b></div><div class=\"rs\"><span>You saved</span><b>" + inr(b.saved) + "</b></div></div>");
    },
    viewBookings() { S.actTab = "book"; go("activity"); },
    toast(m) { toast(m); },
    copyNum() {
      const num = S.snapshot.inbound_number || "";
      navigator.clipboard?.writeText(num).then(() => toast("Number copied"), () => toast(num));
    },
    previewCall() { go("call"); },
    callAccept() { go("home"); setTimeout(() => openVoice("shop"), 60); },
    callDecline() { go("home"); toast("Call declined. Perky will message you instead."); },
    callText() { go("home"); toast("Perky will send the offer as a message."); },
    skipOnboard() { store.set("seenWelcome", true); go("login"); },
    slideNext() {
      const sl = $("#slides");
      if (S.slide >= 2) { store.set("seenWelcome", true); return go("login"); }
      sl.scrollTo({ left: sl.clientWidth * (S.slide + 1), behavior: "smooth" });
    },
    async sendOtp() {
      const raw = ($("#phone")?.value || S.phone || "").replace(/\D/g, "");
      if (raw.length !== 10) {
        const err = $("#phone-err");
        if (err) err.textContent = "Enter your 10-digit mobile number.";
        $("#phone")?.classList.add("bad");
        return;
      }
      try {
        S.phone = raw;
        store.set("phone", raw);
        const result = await api("/api/auth/start", { method: "POST", body: JSON.stringify({ phone: raw }) });
        S.otp = result.demo_otp;
        S.error = "";
        go("verify");
      } catch (error) {
        S.error = error.message;
        const err = $("#phone-err");
        if (err) err.textContent = error.message;
      }
    },
    async demoLogin() {
      S.phone = "9000000001";
      const phone = $("#phone");
      if (phone) phone.value = "90000 00001";
      await A.sendOtp();
    },
    fillOtp() {
      const code = String(S.otp || "123456");
      $$(".otp-b").forEach((b, i) => { b.value = code[i] || ""; });
      setTimeout(A.verify, 300);
    },
    async verify() {
      if (S.route !== "verify") return;
      const otp = $$(".otp-b").map((b) => b.value).join("");
      try {
        const result = await api("/api/auth/verify", { method: "POST", body: JSON.stringify({ phone: S.phone, otp }) });
        S.user = result.user;
        S.prefs = { ...S.prefs, ...(result.user.prefs || {}) };
        S.error = "";
        go(result.user.name && result.user.setup_done ? "home" : "setup");
      } catch (error) {
        S.error = error.message;
        const err = $("#otp-err");
        if (err) err.textContent = error.message;
      }
    },
    async finishSetup() {
      try {
        const name = $("#setup-name")?.value || S.user?.name || "";
        const city = $("#setup-city")?.value || S.user?.city || "";
        if (!name.trim()) {
          toast("Add your name so Perky knows who to greet.");
          return;
        }
        S.prefs.mic = $("#s-mic")?.checked !== false;
        S.prefs.calls = $("#s-call")?.checked !== false;
        S.prefs.push = $("#s-push")?.checked !== false;
        S.user = await api("/api/me", {
          method: "PATCH",
          body: JSON.stringify({ name, city, setup_done: true, prefs: S.prefs }),
        });
        go("home");
        toast("You are all set. Tap the mic to start.");
      } catch (error) {
        toast(error.message);
      }
    },
    async saveProfile() {
      try {
        S.user = await api("/api/me", {
          method: "PATCH",
          body: JSON.stringify({
            name: $("#name")?.value,
            email: $("#email")?.value,
            city: $("#city")?.value,
          }),
        });
        toast("Profile saved");
        render();
      } catch (error) {
        toast(error.message);
      }
    },
    async signout() {
      await api("/api/auth/logout", { method: "POST", body: "{}" });
      S.user = null;
      go("welcome");
    },
    install() {
      if (window.__deferredInstall) { window.__deferredInstall.prompt(); window.__deferredInstall = null; return; }
      openSheet('<h2 class="sh-t">Install PerkPilot</h2><p class="lede">Add it to your home screen for a full-screen app.</p>' +
        '<div class="group"><div class="row"><span class="row-t"><b>iPhone and iPad</b><small>Tap Share, then Add to Home Screen</small></span></div><div class="row"><span class="row-t"><b>Android</b><small>Tap the menu, then Install app</small></span></div><div class="row"><span class="row-t"><b>Desktop Chrome or Edge</b><small>Click the install icon in the address bar</small></span></div></div>');
    },
    screens() {
      const items = [
        ["Onboarding", [["welcome", "Welcome slides"], ["login", "Mobile number"], ["verify", "Verify code"], ["setup", "Permissions and cards"]]],
        ["Main", [["home", "Home"], ["wallet", "Wallet"], ["offers", "Offers"], ["activity", "Activity"], ["profile", "Profile and settings"], ["alerts", "Notifications"], ["insights", "Savings insights"]]],
        ["Cards", [["add", "Add a card"], ["scan", "Scan"], ["upload", "Upload"], ["search", "Search"]]],
        ["Perky flows", [["voice", "Voice session"], ["compare", "Best way to pay"], ["confirm", "Confirm and bank approval"], ["success", "Booking done"], ["call", "Perky calls you"]]],
      ];
      openSheet("<h2 class=\"sh-t\">Every screen</h2>" + items.map((g) =>
        "<h3 class=\"sec\">" + g[0] + "</h3><div class=\"chips wrap\">" + g[1].map((i) => '<button class="chip" data-act="jump" data-arg="' + i[0] + '">' + i[1] + "</button>").join("") + "</div>"
      ).join(""));
    },
    jump(r) {
      closeSheet();
      if (r === "voice") return openVoice("shop");
      if (r === "confirm") { go("compare"); return setTimeout(confirmSheet, 80); }
      go(r);
    },
    jumpGo(r) { go(r); },
    sample(text) { identifyFromText(text, "scan"); },
    async capture() {
      const video = $("#camera");
      try {
        toast("Reading the card…");
        S.scanLoop = false;
        const text = await readCardText(video, true);
        stopCamera();
        const result = await identifyFromText(text, "scan");
        if (!result?.matched && S.route === "scan") startCamera();
      } catch (error) {
        toast(error.message);
        if (S.route === "scan") startCamera();
      }
    },
    choose(id) { chooseProduct(id, S.pending?.source || "manual"); },
    async confirmCard() {
      try {
        const result = await api("/api/cards", {
          method: "POST",
          body: JSON.stringify({
            product_id: S.pending.product.card_id,
            last4: $("#last4")?.value,
            nickname: $("#nickname")?.value,
            source: S.pending.source || "manual",
          }),
        });
        S.user = result.wallet;
        S.pending = null;
        S.searchBank = "";
        S.offers = (await api("/api/offers")).offers || [];
        S.home = await api("/api/home").catch(() => S.home);
        go(S.user.setup_done ? "wallet" : "setup");
        toast("Card added. Offers and Perky now use this wallet.");
      } catch (error) {
        toast(error.message);
      }
    },
    async saveNick(id) {
      const result = await api("/api/cards/" + id, { method: "PATCH", body: JSON.stringify({ nickname: $("#edit-nickname")?.value || "" }) });
      S.user = result.wallet;
      closeSheet();
      render();
    },
    async verifyCard(id) {
      const result = await api("/api/cards/" + id + "/verify", { method: "POST", body: "{}" });
      S.user = result.wallet;
      closeSheet();
      render();
      toast("Simulated verification complete");
    },
    async toggleCard(id) {
      const card = findCard(id);
      const result = await api("/api/cards/" + id, { method: "PATCH", body: JSON.stringify({ active: !card.active }) });
      S.user = result.wallet;
      closeSheet();
      render();
    },
    async removeCard(id) {
      const result = await api("/api/cards/" + id, { method: "DELETE" });
      S.user = result.wallet;
      closeSheet();
      go("wallet");
    },
  };

  async function persistPrefs() {
    if (!S.user) return;
    try {
      S.user = await api("/api/me", { method: "PATCH", body: JSON.stringify({ prefs: { ...S.prefs, lang: S.lang, last_language: S.lastLanguage || S.lang } }) });
    } catch { /* keep local prefs */ }
  }

  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g) {
      if (VO.open && window.innerWidth < 1100) closeVoice();
      go(g.dataset.go);
      return;
    }
    const a = e.target.closest("[data-act]");
    if (a && A[a.dataset.act]) {
      if (a.dataset.act === "seg") return A.seg(a.dataset.val, a);
      A[a.dataset.act](a.dataset.arg, a);
    }
  });
  document.addEventListener("submit", (e) => {
    if (e.target.id === "v-form") {
      e.preventDefault();
      const v = $("#v-in").value.trim() || "Which card should I use to buy a laptop?";
      renderVoiceStatic();
      playAssist(guess(v), v);
    }
  });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "oq") {
      S.offerQ = t.value;
      clearTimeout(S.offerSearchTimer);
      S.offerSearchTimer = setTimeout(() => {
        api("/api/offers?" + new URLSearchParams({ q: S.offerQ, cat: S.offerCat })).then((body) => {
          S.offers = body.offers || [];
          const list = $("#offer-list");
          if (list) list.innerHTML = offerList(S.offers);
        }).catch(() => {});
      }, 120);
    }
    if (t.id === "speed") { S.prefs.speed = +t.value; $("#speedv").textContent = (+t.value).toFixed(1) + "x"; persistPrefs(); }
    if (t.id === "phone") {
      const d = t.value.replace(/\D/g, "").slice(0, 10);
      t.value = d.length > 5 ? d.slice(0, 5) + " " + d.slice(5) : d;
      t.classList.remove("bad");
      const err = $("#phone-err");
      if (err) err.textContent = "";
    }
    if (["card-query", "bank-filter", "type-filter"].includes(t.id)) {
      clearTimeout(S.cardSearchTimer);
      S.cardSearchTimer = setTimeout(() => refreshCatalogue().catch(() => {}), 80);
    }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.pref && Object.prototype.hasOwnProperty.call(S.prefs, t.dataset.pref)) {
      S.prefs[t.dataset.pref] = t.checked;
      persistPrefs();
    }
    if (["bank-filter", "type-filter"].includes(t.id)) refreshCatalogue();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if ($("#sheet").classList.contains("open")) closeSheet();
      else if (VO.open) closeVoice();
    }
  });
  $("#scrim").addEventListener("click", closeSheet);
  $("#scrim-v").addEventListener("click", closeVoice);
  window.addEventListener("hashchange", render);
  document.addEventListener("error", (event) => logoFallback(event.target), true);
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); window.__deferredInstall = e; });
  if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);

  $$("[data-i]").forEach((n) => n.insertAdjacentHTML("afterbegin", ic(n.dataset.i)));
  $("#nav-mic").innerHTML = orbInner();
  applyTheme();

  async function boot() {
    const session = await api("/api/session");
    S.user = session.user;
    if (S.user?.prefs) S.prefs = { ...S.prefs, ...S.user.prefs };
    if (S.user?.prefs?.lang) S.lang = S.user.prefs.lang;
    if (S.user?.prefs?.last_language) S.lastLanguage = S.user.prefs.last_language;
    const banks = await api("/api/catalogue/banks");
    S.banks = banks.banks || [];
    S.live = banks.live || null;
    try { S.snapshot = await api("/api/state"); } catch { /* state is optional */ }
    if (!location.hash) {
      if (!S.user) go(store.get("seenWelcome", false) ? "login" : "welcome");
      else if (!S.user.name || !S.user.setup_done) go("setup");
      else go("home");
    } else render();
  }

  function connectEvents() {
  const events = new EventSource("/api/events");
  events.onmessage = (message) => {
    const event = JSON.parse(message.data);
    if (event.type === "hello") S.snapshot = event.payload;
    if (event.type === "tool_call" && VO.open) {
      const tools = $("#v-tools");
      const name = event.payload?.name || "tool";
      S.toolLog = [{ tool: name.replace(/-/g, "_") }].concat(S.toolLog || []).slice(0, 8);
      if (tools) {
        tools.hidden = false;
        tools.innerHTML = '<p class="eyebrow">Perky is working</p><ul>' + S.toolLog.map((item) =>
          '<li class="done"><span class="ti"></span><code>' + esc(item.tool) + "()</code></li>"
        ).join("") + "</ul>";
      }
      if ((event.payload?.name === "compare-cards" || event.payload?.name === "best-payment") && event.payload.response?.winner) {
        S.compare = event.payload.response;
        S.last = "shop";
        const cv = $("#v-canvas");
        if (cv) { cv.hidden = false; cv.innerHTML = canvasHtml(); }
        if (window.innerWidth >= 1100) go("compare");
      }
    }
    if (event.type === "offer_comparison_ready") {
      const payload = event.payload?.payload || event.payload;
      if (payload?.winner) {
        S.compare = payload.ranking ? payload : { ...S.compare, ...payload, ranking: S.compare?.ranking || payload.ranking };
        if (payload.winner) S.compare.winner = payload.winner;
        if (VO.open) {
          const cv = $("#v-canvas");
          if (cv) { cv.hidden = false; cv.innerHTML = canvasHtml(); }
        }
        if (window.innerWidth >= 1100 && S.user) go("compare");
      }
    }
    if (event.type === "travel_options_ready") {
      S.travel = event.payload?.payload || event.payload;
      if (S.travel?.kind === "hotel") S.last = "hotel";
      else if (S.travel?.kind === "cab") S.last = "cab";
      else if (S.travel?.kind) S.last = "flight";
      if (VO.open) {
        const cv = $("#v-canvas");
        if (cv) { cv.hidden = false; cv.innerHTML = canvasHtml(); }
      }
    }
    if (event.type === "approval_needed" && VO.open) {
      setVoiceState("await");
    }
    if (event.type === "add_card_prompt") toast("Perky asked you to add the card in the app.");
    if (event.type === "wallet_updated" && S.user) {
      refreshWalletViews().catch(() => {});
    }
    if (event.type === "catalogue_updated") {
      S.live = { ...(S.live || {}), ...(event.payload || {}) };
      if (S.user && (S.route === "offers" || S.route === "home")) {
        Promise.all([
          S.route === "home" ? api("/api/home") : Promise.resolve(S.home),
          api("/api/offers?" + new URLSearchParams({ q: S.offerQ, cat: S.offerCat })),
        ]).then(([home, offers]) => {
          if (home) S.home = home;
          S.offers = offers.offers || [];
          render();
        }).catch(() => {});
      }
    }
    if (event.type === "webhook" && S.user && ["completed", "stopped"].includes(String(event.payload?.status || "").toLowerCase())) {
      api("/api/activity").then((activity) => {
        S.activity = activity;
        if (S.route === "activity") render();
      }).catch(() => {});
    }
  };
  events.onerror = () => {
    events.close();
    setTimeout(connectEvents, 1500);
  };
  }
  connectEvents();

  boot().catch((error) => {
    view.innerHTML = '<section class="empty"><p class="err">' + esc(error.message) + "</p></section>";
  });

  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });
  }
})();
