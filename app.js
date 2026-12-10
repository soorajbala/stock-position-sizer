const ids = ["capital", "risk", "entry", "sl", "leverage"];
ids.forEach(id => document.getElementById(id).addEventListener("input", calculate));
const money = n => "₹" + n.toLocaleString("en-IN", {minimumFractionDigits:2, maximumFractionDigits:2});
const put = (id, value) => document.getElementById(id).textContent = value;
function reset() {
  ["riskQty","marginQty","finalQty"].forEach(id => put(id, "—"));
  ["riskLoss","riskMargin","riskTradeValue","marginLoss","marginTradeValue","marginRequired"].forEach(id => put(id, "₹0.00"));
  put("marginRiskPct", "—");
}
function message(id, text) {
  const el = document.getElementById(id);
  el.textContent = text;
  el.style.display = text ? "block" : "none";
}
function calculate() {
  const capital = Number(document.getElementById("capital").value);
  const riskPct = Number(document.getElementById("risk").value);
  const entry = Number(document.getElementById("entry").value);
  const sl = Number(document.getElementById("sl").value);
  const leverage = Number(document.getElementById("leverage").value);
  message("error", ""); message("warning", "");
  if (!Number.isFinite(capital) || capital <= 0 || !Number.isFinite(riskPct) ||
      riskPct <= 0 || riskPct > 100 || !Number.isFinite(leverage) || leverage < 1) {
    reset();
    message("error", "Enter positive capital, risk above 0% (up to 100%), and leverage of at least 1×.");
    return;
  }
  if (!Number.isFinite(entry) || !Number.isFinite(sl) || entry <= 0 || sl <= 0) { reset(); return; }
  if (entry === sl) { reset(); message("error", "Entry price and stop-loss price cannot be the same."); return; }

  const perShare = Math.abs(entry - sl);
  const riskBudget = capital * riskPct / 100;

  // Plan A: size limited by selected risk budget.
  const riskQty = Math.floor(riskBudget / perShare);
  const riskTradeValue = riskQty * entry;
  const riskLoss = riskQty * perShare;
  const riskMargin = riskTradeValue / leverage;

  // Plan B: maximum size affordable with estimated leveraged buying power.
  const marginQty = Math.floor((capital * leverage) / entry);
  const marginTradeValue = marginQty * entry;
  const marginLoss = marginQty * perShare;
  const marginRequired = marginTradeValue / leverage;
  const marginRiskPct = (marginLoss / capital) * 100;

  // Quantity respecting both constraints.
  const finalQty = Math.min(riskQty, marginQty);

  put("riskQty", riskQty.toLocaleString("en-IN") + " shares");
  put("riskLoss", money(riskLoss));
  put("riskMargin", money(riskMargin));
  put("riskTradeValue", money(riskTradeValue));
  put("marginQty", marginQty.toLocaleString("en-IN") + " shares");
  put("marginLoss", money(marginLoss));
  put("marginRiskPct", marginRiskPct.toFixed(2) + "% of capital");
  put("marginTradeValue", money(marginTradeValue));
  put("marginRequired", money(marginRequired));
  put("finalQty", finalQty.toLocaleString("en-IN") + " shares");

  if (marginQty < riskQty) {
    message("warning", "Available margin limits the risk-based quantity. The risk-controlled quantity is reduced to fit estimated margin.");
  } else if (marginLoss > riskBudget) {
    message("warning", "The maximum margin-based quantity exceeds your selected risk budget. Its stop-loss risk is shown above; the risk-controlled quantity stays within your risk limit.");
  }
}
calculate();

let installPrompt;
const installBtn = document.getElementById("installBtn");
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault(); installPrompt = event; installBtn.style.display = "block";
});
installBtn.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt(); await installPrompt.userChoice;
  installPrompt = null; installBtn.style.display = "none";
});
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}