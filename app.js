const ids = ["capital", "risk", "entry", "sl", "leverage"];
ids.forEach(id => document.getElementById(id).addEventListener("input", calculate));
const money = n => "₹" + n.toLocaleString("en-IN", {minimumFractionDigits:2, maximumFractionDigits:2});
const put = (id, value) => document.getElementById(id).textContent = value;

function reset() {
  put("qty","—"); put("riskQty","—"); put("marginQty","—");
  put("loss","₹0.00"); put("perShare","₹0.00"); put("tradeValue","₹0.00");
  put("margin","₹0.00"); put("unused","₹0.00");
}
function message(id, text) {
  const el = document.getElementById(id); el.textContent = text; el.style.display = text ? "block" : "none";
}
function calculate() {
  const capital = Number(document.getElementById("capital").value);
  const riskPct = Number(document.getElementById("risk").value);
  const entry = Number(document.getElementById("entry").value);
  const sl = Number(document.getElementById("sl").value);
  const leverage = Number(document.getElementById("leverage").value);
  message("error",""); message("warning","");

  if (!Number.isFinite(capital) || capital <= 0 || !Number.isFinite(riskPct) ||
      riskPct <= 0 || riskPct > 100 || !Number.isFinite(leverage) || leverage < 1) {
    reset(); message("error","Enter positive capital, risk from above 0% to 100%, and leverage of at least 1×."); return;
  }
  if (!Number.isFinite(entry) || !Number.isFinite(sl) || entry <= 0 || sl <= 0) { reset(); return; }
  if (entry === sl) { reset(); message("error","Entry price and stop-loss price cannot be the same."); return; }

  const perShare = Math.abs(entry - sl);
  const budget = capital * riskPct / 100;
  const riskQty = Math.floor(budget / perShare);
  const marginQty = Math.floor((capital * leverage) / entry);
  const qty = Math.max(0, Math.min(riskQty, marginQty));
  const loss = qty * perShare;
  const tradeValue = qty * entry;

  put("qty", qty.toLocaleString("en-IN") + " shares");
  put("riskQty", riskQty.toLocaleString("en-IN"));
  put("marginQty", marginQty.toLocaleString("en-IN"));
  put("loss", money(loss)); put("perShare", money(perShare));
  put("tradeValue", money(tradeValue)); put("margin", money(tradeValue / leverage));
  put("unused", money(Math.max(0, budget - loss)));
  if (marginQty < riskQty) message("warning","Margin availability limits the quantity below the risk-based quantity.");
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