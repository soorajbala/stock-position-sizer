// Pure calculation functions; UI and persistence are handled by app.js.
window.StockCalc = (() => {
 const floorStep=(n,step)=>Math.floor((n+1e-10)/step)*step;
 function size({capital,riskPct,entry,stop,leverage,slippage=0,step=1}){
  const riskBudget=capital*riskPct/100, riskShare=Math.abs(entry-stop)+slippage;
  const riskQty=riskShare>0?floorStep(riskBudget/riskShare,step):0;
  const capitalQty=entry>0?floorStep(capital*leverage/entry,step):0;
  const qty=Math.max(0,Math.min(riskQty,capitalQty));
  return {riskBudget,riskShare,riskQty,capitalQty,qty,tradeValue:qty*entry,funds:qty*entry/leverage};
 }
 function pnl({direction,entry,stop,target,qty,slippage=0}){
  const loss=qty*(Math.abs(entry-stop)+slippage);
  const profit=target>0?qty*(Math.abs(target-entry)-slippage):null;
  return {grossLoss:loss,grossProfit:profit,rr:target>0?(Math.abs(target-entry)/(Math.abs(entry-stop)+slippage)):null};
 }
 function fees({mode,direction,qty,entry,exit,exchange,charges,broker}){
  if(qty<=0)return 0;
  const buy=direction==="long"?entry*qty:exit*qty, sell=direction==="long"?exit*qty:entry*qty, turnover=buy+sell;
  const brokerageFor=turn=>{
   if(broker==="zerodha"&&mode==="delivery")return 0;
   const raw=turn*charges.brokeragePct/100;
   return Math.min(charges.brokerageCap,Math.max(charges.minBrokerage,raw));
  };
  const brokerage=brokerageFor(buy)+brokerageFor(sell);
  const stt=mode==="delivery"?turnover*charges.sttDelivery/100:sell*charges.sttIntraday/100;
  const txn=turnover*charges.txn/100, sebi=turnover*charges.sebi/100;
  const stamp=buy*(mode==="delivery"?charges.stampDelivery:charges.stampIntraday)/100;
  const gstBase=brokerage+txn+sebi, gst=gstBase*charges.gst/100;
  const dp=mode==="delivery"?charges.dp:0; // DP input is already GST-inclusive.
  return brokerage+stt+txn+sebi+stamp+gst+dp;
 }
 return {size,pnl,fees,floorStep};
})();