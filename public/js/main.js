// CryptoVault — Frontend JS
// Handles: live price polling, card interactions, number formatting

const POLL_INTERVAL = 30000; // 30 seconds

// ---- Utility: Flash a price element ----
function flashPrice(el, direction) {
  el.classList.remove("flash-up", "flash-down");
  void el.offsetWidth; // reflow
  el.classList.add(direction === "up" ? "flash-up" : "flash-down");
  setTimeout(() => el.classList.remove("flash-up", "flash-down"), 600);
}

// ---- Format number as USD ----
function formatPrice(price, decimals = 2) {
  const n = Number(price);
  if (isNaN(n)) return "—";
  if (n >= 1000) return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (n >= 1) return "$" + n.toFixed(4);
  return "$" + n.toFixed(6);
}

// ---- Live poll ----
async function updatePrices() {
  const priceEls = document.querySelectorAll("[data-symbol]");
  if (!priceEls.length) return;

  for (const el of priceEls) {
    const symbol = el.getAttribute("data-symbol");
    try {
      const res = await fetch(`/api/price/${symbol}`);
      const json = await res.json();
      if (json.success && json.data) {
        const newPrice = json.data.last_trade_price || json.data.price || 0;
        const currentText = el.textContent.replace(/[$,]/g, "");
        const currentPrice = parseFloat(currentText);
        const direction = newPrice > currentPrice ? "up" : "down";

        if (Math.abs(newPrice - currentPrice) > 0.000001) {
          el.textContent = formatPrice(newPrice);
          flashPrice(el, direction);
        }
      }
    } catch (e) {
      // Silent fail on network errors
    }
  }
}

// ---- Make cards clickable — search on click ----
function initCardClicks() {
  document.querySelectorAll(".ticker-card").forEach((card) => {
    card.addEventListener("click", () => {
      const symbol = card.querySelector("[data-symbol]")?.getAttribute("data-symbol");
      if (symbol) {
        const short = symbol.replace("-USD", "");
        window.location.href = `/search?symbol=${short}`;
      }
    });
    card.style.cursor = "pointer";
  });
}

// ---- Search input: uppercase transform ----
function initSearch() {
  const input = document.querySelector(".search-input");
  if (!input) return;
  input.addEventListener("input", (e) => {
    const pos = e.target.selectionStart;
    e.target.value = e.target.value.toUpperCase();
    e.target.setSelectionRange(pos, pos);
  });
}

// ---- Inject flash styles ----
function injectFlashStyles() {
  const style = document.createElement("style");
  style.textContent = `
    @keyframes flashUp {
      0% { color: #00ff88; text-shadow: 0 0 12px rgba(0,255,136,0.6); }
      100% { color: inherit; text-shadow: none; }
    }
    @keyframes flashDown {
      0% { color: #ff4466; text-shadow: 0 0 12px rgba(255,68,102,0.6); }
      100% { color: inherit; text-shadow: none; }
    }
    .flash-up { animation: flashUp 0.6s ease forwards; }
    .flash-down { animation: flashDown 0.6s ease forwards; }
  `;
  document.head.appendChild(style);
}

// ---- Staggered bar fill animation ----
function animateBars() {
  const bars = document.querySelectorAll(".ticker-bar-fill");
  bars.forEach((bar, i) => {
    const target = bar.style.width;
    bar.style.width = "0%";
    setTimeout(() => { bar.style.width = target; }, i * 80 + 300);
  });
}

// ---- Init ----
document.addEventListener("DOMContentLoaded", () => {
  injectFlashStyles();
  initCardClicks();
  initSearch();
  animateBars();

  // Start polling
  setInterval(updatePrices, POLL_INTERVAL);

  // Show last-updated time
  const liveBadge = document.querySelector(".live-badge");
  if (liveBadge) {
    setInterval(() => {
      const now = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      liveBadge.title = `Last updated: ${now}`;
    }, 1000);
  }

  console.log("⬡ CryptoVault initialized — polling every 30s");
});
