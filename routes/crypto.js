const express = require("express");
const axios = require("axios");
const router = express.Router();

const BASE_URL = "https://api.blockchain.com/v3/exchange";

// Supported symbols with metadata
const CRYPTO_LIST = [
  { symbol: "BTC-USD", name: "Bitcoin", short: "BTC", color: "#F7931A", emoji: "₿" },
  { symbol: "ETH-USD", name: "Ethereum", short: "ETH", color: "#627EEA", emoji: "Ξ" },
  { symbol: "SOL-USD", name: "Solana", short: "SOL", color: "#9945FF", emoji: "◎" },
  { symbol: "XRP-USD", name: "XRP", short: "XRP", color: "#00AAE4", emoji: "✕" },
  { symbol: "DOGE-USD", name: "Dogecoin", short: "DOGE", color: "#C3A634", emoji: "Ð" },
  { symbol: "LTC-USD", name: "Litecoin", short: "LTC", color: "#BFBBBB", emoji: "Ł" },
  { symbol: "LINK-USD", name: "Chainlink", short: "LINK", color: "#2A5ADA", emoji: "⬡" },
  { symbol: "DOT-USD", name: "Polkadot", short: "DOT", color: "#E6007A", emoji: "●" },
];

// Fetch ticker from Blockchain.com API
async function fetchTicker(symbol) {
  const response = await axios.get(`${BASE_URL}/tickers/${symbol}`, {
    timeout: 8000,
    headers: { Accept: "application/json" },
  });
  return response.data;
}

// Home route — fetch all default tickers
router.get("/", async (req, res) => {
  try {
    const tickerPromises = CRYPTO_LIST.map(async (crypto) => {
      try {
        const data = await fetchTicker(crypto.symbol);
        return {
          ...crypto,
          price: data.last_trade_price || data.price || 0,
          volume: data.volume_24h || 0,
          priceChange: data.price_24h || 0,
          bid: data.bid || 0,
          ask: data.ask || 0,
          error: null,
        };
      } catch (err) {
        return { ...crypto, price: null, error: "Unavailable" };
      }
    });

    const tickers = await Promise.all(tickerPromises);
    res.render("index", { tickers, cryptoList: CRYPTO_LIST, searchResult: null });
  } catch (err) {
    res.render("index", { tickers: [], cryptoList: CRYPTO_LIST, searchResult: null });
  }
});

// Search a specific symbol
router.get("/search", async (req, res) => {
  const symbol = req.query.symbol?.toUpperCase();

  if (!symbol) {
    return res.redirect("/");
  }

  // Auto-append -USD if not present
  const formattedSymbol = symbol.includes("-") ? symbol : `${symbol}-USD`;

  try {
    const data = await fetchTicker(formattedSymbol);
    const meta = CRYPTO_LIST.find((c) => c.symbol === formattedSymbol) || {
      symbol: formattedSymbol,
      name: formattedSymbol.replace("-USD", ""),
      short: formattedSymbol.replace("-USD", ""),
      color: "#00FF88",
      emoji: "◈",
    };

    const searchResult = {
      ...meta,
      price: data.last_trade_price || data.price || 0,
      volume: data.volume_24h || 0,
      priceChange: data.price_24h || 0,
      bid: data.bid || 0,
      ask: data.ask || 0,
      raw: data,
    };

    const tickerPromises = CRYPTO_LIST.map(async (crypto) => {
      try {
        const d = await fetchTicker(crypto.symbol);
        return { ...crypto, price: d.last_trade_price || d.price || 0, volume: d.volume_24h || 0, priceChange: d.price_24h || 0, bid: d.bid || 0, ask: d.ask || 0, error: null };
      } catch {
        return { ...crypto, price: null, error: "Unavailable" };
      }
    });

    const tickers = await Promise.all(tickerPromises);
    res.render("index", { tickers, cryptoList: CRYPTO_LIST, searchResult });
  } catch (err) {
    const tickerPromises = CRYPTO_LIST.map(async (crypto) => {
      try {
        const d = await fetchTicker(crypto.symbol);
        return { ...crypto, price: d.last_trade_price || d.price || 0, volume: d.volume_24h || 0, priceChange: d.price_24h || 0, bid: d.bid || 0, ask: d.ask || 0, error: null };
      } catch {
        return { ...crypto, price: null, error: "Unavailable" };
      }
    });
    const tickers = await Promise.all(tickerPromises);
    res.render("index", {
      tickers,
      cryptoList: CRYPTO_LIST,
      searchResult: { error: `Symbol "${formattedSymbol}" not found or API unavailable.`, symbol: formattedSymbol },
    });
  }
});

// API endpoint for live price (used by frontend JS)
router.get("/api/price/:symbol", async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  try {
    const data = await fetchTicker(symbol);
    res.json({ success: true, data });
  } catch (err) {
    res.status(404).json({ success: false, message: "Symbol not found or API error." });
  }
});

module.exports = router;
