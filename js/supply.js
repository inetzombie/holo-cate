(function () {
  "use strict";

  var MINT = "Ai66LHZG9MCzg1WKdawwqduVAXpNDUuV8M3uyq5ppump";
  var INITIAL = 1000000000;
  var FALLBACK_SUPPLY = 964138935;
  var RPCS = [
    "https://api.mainnet-beta.solana.com",
    "/rpc"
  ];

  function $(id) {
    return document.getElementById(id);
  }

  function fmt(n, digits) {
    return Number(n).toLocaleString("en-US", {
      maximumFractionDigits: digits == null ? 0 : digits,
      minimumFractionDigits: 0
    });
  }

  function apply(supply, live) {
    var burned = Math.max(0, INITIAL - supply);
    var wholeBurned = Math.floor(burned + 1e-9);
    var holo = Math.floor(wholeBurned / 8);
    var burnedEl = $("stat-burned");
    var supplyEl = $("stat-supply");
    var holoEl = $("stat-holo");
    var badge = $("supply-badge");
    var badgeText = $("supply-badge-text");
    if (burnedEl) burnedEl.textContent = fmt(Math.round(burned));
    if (supplyEl) supplyEl.textContent = fmt(Math.round(supply));
    if (holoEl) holoEl.textContent = fmt(holo);
    if (badge && badgeText) {
      badge.classList.toggle("live", !!live);
      badge.classList.toggle("cached", !live);
      badgeText.textContent = live
        ? "Live from Solana RPC"
        : "Snapshot fallback (Dec 6, 2026)";
    }
  }

  function fetchSupply(url) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 8000);
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTokenSupply",
        params: [MINT]
      }),
      signal: ctrl.signal
    }).then(function (res) {
      if (!res.ok) throw new Error("http " + res.status);
      return res.json();
    }).then(function (data) {
      var ui = data && data.result && data.result.value && data.result.value.uiAmount;
      if (typeof ui !== "number" || !isFinite(ui) || ui <= 0) {
        throw new Error("bad supply");
      }
      return ui;
    }).finally(function () {
      clearTimeout(timer);
    });
  }

  function refresh() {
    var chain = Promise.reject();
    RPCS.forEach(function (url) {
      chain = chain.catch(function () { return fetchSupply(url); });
    });
    return chain.then(function (supply) {
      apply(supply, true);
    }).catch(function () {
      apply(FALLBACK_SUPPLY, false);
    });
  }

  apply(FALLBACK_SUPPLY, false);
  refresh();
  setInterval(refresh, 45000);
})();
