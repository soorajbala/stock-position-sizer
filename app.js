const $ = id => document.getElementById(id);
const money = n => "₹" + (Number.isFinite(n)?n:0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const num = id => Number($(id).value);
let mode = "delivery";
const brokerDefaults = {
 zerodha:{brokerage:20,brokeragePct:0.03,stt:0.1,txnNse:0.00307,txnBse:0.00375,sebi:0.0001,stamp:0.015,dp:15.34},
 groww:{brokerage:20,brokeragePct:0.1,stt:0.1,txnNse:0.00307,txnBse:0.00375,sebi:0.0001,stamp:0.015,dp:23.60},
 angel:{brokerage:20,brokeragePct:0.03,stt:0.1,txnNse:0.00307,txnBse:0.00375,sebi:0.0001,stamp:0.015,dp:20},
 upstox:{brokerage:20,brokeragePct:0.05,stt:0.1,txnNse:0.00307,txnBse:0.00375,sebi:0.0001,stamp:0.015,dp:20},
 dhan:{brokerage:20,brokeragePct:0.03,stt:0.1,txnNse:0.00307,txnBse:0.00375,sebi:0.0001,stamp:0.015,dp:15.34},
 fyers:{brokerage:20,brokeragePct:0.03,stt:0.1,txnNse:0.00307,txnBse:0.00375,sebi:0.0001,stamp:0.015,dp:20},
 custom:{brokerage:20,brokeragePct:0.03,stt:0.1,txnNse:0.00307,txnBse:0.00375,sebi:0.0001,stamp:0.015,dp:15.34}
};
function showMessage(id,msg){$(id).textContent=msg;$(id).style.display=msg?"block":"none"}
function setOut(id,val){$(id).textContent=val}
function clearOutputs(){["riskBudget","riskPerShare","riskQty","marginQty","finalQty","tradeValue","marginRequired","grossLoss","grossProfit","rr","charges","netLoss","netProfit","netRR","riskPctActual"].forEach(id=>setOut(id,"—"))}
function direction(){return document.querySelector('input[name="direction"]:checked').value}
function setMode(next){
 mode=next;
 $("deliveryTab").setAttribute("aria-selected",String(mode==="delivery"));
 $("intradayTab").setAttribute("aria-selected",String(mode==="intraday"));
 $("leverage").value=mode==="delivery"?"1":"5";
 $("leverage").disabled=mode==="delivery";
 $("leverageHint").textContent=mode==="delivery"?"Delivery uses 1× funds by default.":"Illustrative leverage only; confirm actual product margin with your broker.";
 calculate();
}
$("deliveryTab").addEventListener("click",()=>setMode("delivery"));
$("intradayTab").addEventListener("click",()=>setMode("intraday"));
function applyBroker(){
 const d=brokerDefaults[$("broker").value]||brokerDefaults.custom;
 $("brokerage").value=d.brokerage;$("brokeragePct").value=d.brokeragePct;
 $("stt").value=d.stt;$("txn").value=$("exchange").value==="nse"?d.txnNse:d.txnBse;
 $("sebi").value=d.sebi;$("stamp").value=d.stamp;$("dp").value=d.dp;
 calculate();
}
$("broker").addEventListener("change",applyBroker);
$("exchange").addEventListener("change",applyBroker);
document.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",calculate));
document.querySelectorAll('input[name="direction"]').forEach(el=>el.addEventListener("change",calculate));
function chargesFor(q,entry,exit){
 if(q<=0)return 0;
 const buyTurn=direction()==="long"?entry*q:exit*q;
 const sellTurn=direction()==="long"?exit*q:entry*q;
 const totalTurn=buyTurn+sellTurn;
 const brokerageRate=num("brokeragePct")/100;
 const brokerId=$("broker").value;
 const orderFee=turnover=> {
  if(mode==="delivery" && brokerId==="zerodha") return 0;
  const fee=Math.min(num("brokerage"),turnover*brokerageRate);
  return brokerId==="groww" && fee>0 ? Math.max(5,fee) : fee;
 };
 const brokerage=orderFee(buyTurn)+orderFee(sellTurn);
 const sttRate=num("stt")/100;
 // Equity delivery: STT on both sides. Intraday: sell side only.
 const stt=mode==="delivery"?(buyTurn+sellTurn)*sttRate:sellTurn*sttRate;
 const txn=totalTurn*num("txn")/100;
 const sebi=totalTurn*num("sebi")/100;
 // Stamp duty is estimated on buy-side turnover.
 const stamp=buyTurn*(mode==="intraday"?0.003:num("stamp"))/100;
 const gst=(brokerage+txn+sebi)*0.18;
 const dp=mode==="delivery"?num("dp"):0;
 return brokerage+stt+txn+sebi+stamp+gst+dp;
}
function calculate(){
 showMessage("error","");showMessage("warning","");
 const capital=num("capital"),risk=num("risk"),entry=num("entry"),sl=num("sl"),target=num("target");
 const lev=mode==="delivery"?1:num("leverage"),slippage=num("slippage"),daily=num("dailyLimit");
 if(!Number.isFinite(capital)||capital<=0||!Number.isFinite(risk)||risk<=0||risk>100||!Number.isFinite(lev)||lev<1||!Number.isFinite(slippage)||slippage<0){
  clearOutputs();showMessage("error","Enter valid capital, risk percentage, leverage and non-negative slippage.");return;
 }
 if(!entry||!sl||entry<=0||sl<=0){clearOutputs();return}
 const dir=direction();
 if((dir==="long"&&sl>=entry)||(dir==="short"&&sl<=entry)){clearOutputs();showMessage("error",dir==="long"?"For a long trade, stop-loss must be below entry.":"For a short trade, stop-loss must be above entry.");return}
 if(target>0&&((dir==="long"&&target<=entry)||(dir==="short"&&target>=entry))){clearOutputs();showMessage("error",dir==="long"?"For a long trade, target must be above entry.":"For a short trade, target must be below entry.");return}
 const riskBudget=capital*risk/100;
 const riskPerShare=Math.abs(entry-sl)+slippage;
 const riskQty=Math.floor(riskBudget/riskPerShare);
 const marginQty=Math.floor(capital*lev/entry);
 const qty=Math.max(0,Math.min(riskQty,marginQty));
 const tradeValue=qty*entry, marginRequired=tradeValue/lev;
 const grossLoss=qty*(Math.abs(entry-sl)+slippage);
 const grossProfit=target>0?qty*(Math.abs(target-entry)-slippage):0;
 const costs=chargesFor(qty,entry,target>0?target:entry);
 const netLoss=grossLoss+costs, netProfit=grossProfit-costs;
 const rr=target>0?(Math.abs(target-entry)/riskPerShare):NaN;
 const netRR=target>0&&netLoss>0?netProfit/netLoss:NaN;
 setOut("riskBudget",money(riskBudget));setOut("riskPerShare",money(riskPerShare));
 setOut("riskQty",riskQty.toLocaleString("en-IN")+" shares");
 setOut("marginQty",marginQty.toLocaleString("en-IN")+" shares");
 setOut("finalQty",qty.toLocaleString("en-IN")+" shares");
 setOut("tradeValue",money(tradeValue));setOut("marginRequired",money(marginRequired));
 setOut("grossLoss",money(grossLoss));setOut("grossProfit",target>0?money(grossProfit):"Enter target");
 setOut("rr",Number.isFinite(rr)?rr.toFixed(2)+" : 1":"—");
 setOut("charges",money(costs));setOut("netLoss",money(netLoss));setOut("netProfit",target>0?money(netProfit):"—");
 setOut("netRR",Number.isFinite(netRR)?netRR.toFixed(2)+" : 1":"—");
 setOut("riskPctActual",capital>0?(netLoss/capital*100).toFixed(2)+"%":"—");
 let warnings=[];
 if(mode==="delivery"&&dir==="short")warnings.push("Delivery short selling requires an eligible borrowing/other permitted arrangement; confirm availability and costs.");
 if(marginQty<riskQty)warnings.push("Available capital/margin limits the risk-based quantity.");
 if(netLoss>riskBudget)warnings.push("Estimated net stop-loss risk exceeds your selected risk budget after charges. Consider reducing quantity.");
 if(daily>0&&netLoss>capital*daily/100)warnings.push("This position's estimated stop-loss exceeds your daily maximum-loss setting.");
 if(qty===0)warnings.push("No whole-share quantity fits both your risk budget and available funds.");
 showMessage("warning",warnings.join(" "));
}
setMode("delivery");
let installPrompt;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").style.display="block"});
$("installBtn").addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installBtn").style.display="none"});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
