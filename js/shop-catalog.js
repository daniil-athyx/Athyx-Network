(function () {
  const STATS_KEY = "athyx_game_stats";
  const OWNED_KEY = "athyx_shop_owned";
  const EQUIPPED_KEY = "athyx_name_color";
  const SPENT_KEY = "athyx_shop_spent";

  const SHOP_ITEMS = [
    // Solid Name Colors
    { id: "solid-crimson", name: "Crimson Red", category: "solid", rarity: "common", price: 15, css: "#ff4d5a" },
    { id: "solid-cyan", name: "Electric Cyan", category: "solid", rarity: "common", price: 15, css: "#22d3ee" },
    { id: "solid-mint", name: "Neon Mint", category: "solid", rarity: "common", price: 15, css: "#34d399" },
    { id: "solid-gold", name: "Solar Gold", category: "solid", rarity: "common", price: 20, css: "#facc15" },
    { id: "solid-pink", name: "Hot Pink", category: "solid", rarity: "common", price: 20, css: "#f472b6" },
    { id: "solid-purple", name: "Royal Violet", category: "solid", rarity: "common", price: 20, css: "#a78bfa" },
    { id: "solid-tangerine", name: "Tangerine", category: "solid", rarity: "common", price: 20, css: "#fb923c" },
    { id: "solid-ice", name: "Arctic Ice", category: "solid", rarity: "common", price: 20, css: "#93c5fd" },
    { id: "solid-lime", name: "Acid Lime", category: "solid", rarity: "rare", price: 25, css: "#a3e635" },
    { id: "solid-coral", name: "Coral Glow", category: "solid", rarity: "rare", price: 25, css: "#fb7185" },

    // Gradient Name Colors
    { id: "grad-sunset", name: "Sunset Blaze", category: "gradient", rarity: "rare", price: 45, css: "linear-gradient(90deg, #ff512f 0%, #f09819 100%)" },
    { id: "grad-cyber", name: "Cyber Neon", category: "gradient", rarity: "rare", price: 50, css: "linear-gradient(90deg, #00f5d4 0%, #00bbf9 50%, #9b5de5 100%)" },
    { id: "grad-sakura", name: "Sakura Dream", category: "gradient", rarity: "rare", price: 50, css: "linear-gradient(90deg, #ff9a9e 0%, #fecfef 50%, #f6a6ff 100%)" },
    { id: "grad-ocean", name: "Ocean Depths", category: "gradient", rarity: "rare", price: 50, css: "linear-gradient(90deg, #38bdf8 0%, #6366f1 100%)" },
    { id: "grad-emerald", name: "Emerald Pulse", category: "gradient", rarity: "rare", price: 55, css: "linear-gradient(90deg, #10b981 0%, #34d399 50%, #a3e635 100%)" },
    { id: "grad-cotton", name: "Cotton Candy", category: "gradient", rarity: "epic", price: 75, css: "linear-gradient(90deg, #f472b6 0%, #c084fc 50%, #60a5fa 100%)" },
    { id: "grad-inferno", name: "Inferno Flame", category: "gradient", rarity: "epic", price: 80, css: "linear-gradient(90deg, #ef4444 0%, #f97316 50%, #fde047 100%)" },
    { id: "grad-aurora", name: "Aurora Borealis", category: "gradient", rarity: "epic", price: 90, css: "linear-gradient(90deg, #22d3ee 0%, #34d399 45%, #a78bfa 100%)" },
    { id: "grad-molten-gold", name: "Molten Gold", category: "gradient", rarity: "epic", price: 100, css: "linear-gradient(90deg, #fef08a 0%, #facc15 45%, #ea580c 100%)" },
    { id: "grad-galaxy", name: "Galaxy Nova", category: "gradient", rarity: "epic", price: 110, css: "linear-gradient(90deg, #c084fc 0%, #ec4899 50%, #38bdf8 100%)" },

    // Animated Mythic Gradients
    { id: "grad-rainbow", name: "Rainbow Prism", category: "gradient", rarity: "mythic", price: 180, animated: true, css: "linear-gradient(90deg, #ff4d4d, #facc15, #4ade80, #38bdf8, #c084fc, #f472b6, #ff4d4d)" },
    { id: "grad-hypernova", name: "Hypernova", category: "gradient", rarity: "mythic", price: 220, animated: true, css: "linear-gradient(90deg, #0affce, #38bdf8, #a855f7, #ec4899, #facc15, #0affce)" },
    { id: "grad-plasma", name: "Toxic Plasma", category: "gradient", rarity: "mythic", price: 200, animated: true, css: "linear-gradient(90deg, #a3e635, #10b981, #06b6d4, #22d3ee, #a3e635)" },
    { id: "grad-royal-flame", name: "Royal Flame", category: "gradient", rarity: "mythic", price: 250, animated: true, css: "linear-gradient(90deg, #fde047, #f97316, #ef4444, #ec4899, #fde047)" }
  ];

  const ITEM_MAP = new Map(SHOP_ITEMS.map((item) => [item.id, item]));

  function injectAnimatedGradientStyles() {
    if (typeof document === "undefined" || document.getElementById("athyx-name-color-styles")) return;
    const style = document.createElement("style");
    style.id = "athyx-name-color-styles";
    style.textContent = `
      @keyframes athyxNameFlow {
        0% { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
      }
      .athyx-name-gradient {
        -webkit-background-clip: text !important;
        background-clip: text !important;
        -webkit-text-fill-color: transparent !important;
        color: transparent !important;
      }
      .athyx-name-animated {
        background-size: 200% auto !important;
        animation: athyxNameFlow 3.2s linear infinite !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function getItemById(id) {
    if (!id || typeof id !== "string") return null;
    return ITEM_MAP.get(id) || null;
  }

  function applyNameColorToElement(el, colorId) {
    if (!el) return;
    injectAnimatedGradientStyles();
    el.classList.remove("athyx-name-gradient", "athyx-name-animated");
    el.style.color = "";
    el.style.backgroundImage = "";
    el.style.backgroundSize = "";
    el.style.webkitTextFillColor = "";

    const item = getItemById(colorId);
    if (!item) return;

    if (item.category === "gradient") {
      el.style.backgroundImage = item.css;
      el.classList.add("athyx-name-gradient");
      if (item.animated) {
        el.classList.add("athyx-name-animated");
      }
    } else {
      el.style.color = item.css;
    }
  }

  function getEarnedPoints() {
    try {
      const raw = localStorage.getItem(STATS_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      if (!obj || typeof obj !== "object") return 0;
      const totalSeconds = Object.values(obj).reduce((sum, e) => sum + (Number(e && e.totalSeconds) || 0), 0);
      return Math.floor(totalSeconds / 60) * 5;
    } catch (_) {
      return 0;
    }
  }

  function getSpentPoints() {
    try {
      const val = parseInt(localStorage.getItem(SPENT_KEY) || "0", 10);
      return Number.isFinite(val) && val > 0 ? val : 0;
    } catch (_) {
      return 0;
    }
  }

  function setSpentPoints(val) {
    try {
      localStorage.setItem(SPENT_KEY, String(Math.max(0, Math.floor(Number(val) || 0))));
    } catch (_) {}
  }

  function getAvailablePoints() {
    return Math.max(0, getEarnedPoints() - getSpentPoints());
  }

  function getOwnedColorIds() {
    try {
      const raw = localStorage.getItem(OWNED_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter((id) => ITEM_MAP.has(id)) : [];
    } catch (_) {
      return [];
    }
  }

  function setOwnedColorIds(ids) {
    try {
      const unique = Array.from(new Set((ids || []).filter((id) => ITEM_MAP.has(id))));
      localStorage.setItem(OWNED_KEY, JSON.stringify(unique));
    } catch (_) {}
  }

  function getEquippedColorId() {
    try {
      const id = localStorage.getItem(EQUIPPED_KEY) || "";
      return ITEM_MAP.has(id) ? id : "";
    } catch (_) {
      return "";
    }
  }

  function setEquippedColorId(id) {
    try {
      if (id && ITEM_MAP.has(id)) {
        localStorage.setItem(EQUIPPED_KEY, id);
      } else {
        localStorage.removeItem(EQUIPPED_KEY);
      }
    } catch (_) {}
  }

  window.AthyxShop = {
    ITEMS: SHOP_ITEMS,
    STATS_KEY,
    OWNED_KEY,
    EQUIPPED_KEY,
    SPENT_KEY,
    getItemById,
    applyNameColorToElement,
    getEarnedPoints,
    getSpentPoints,
    setSpentPoints,
    getAvailablePoints,
    getOwnedColorIds,
    setOwnedColorIds,
    getEquippedColorId,
    setEquippedColorId
  };
})();
