import { getHighestBuyOrder, getLowestSellOffer, hasMinimumSamples, hasOpportunityScoreHistory, isShardProduct, parseSkytrackHistory, skytrackSlugFor, timeWeightedAverage } from "./market-data.js";

(()=>{"use strict";

const BAZAAR="https://api.hypixel.net/v2/skyblock/bazaar",ITEMS="https://api.hypixel.net/v2/resources/skyblock/items",HISTORY="https://skytrack.twango.dev/data/items/",FKEY="shardScoutWatchlist_v1",MIN_HISTORY_POINTS=4,HISTORY_WINDOW_MS=30*24*60*60*1000,BAZAAR_MIN_INTERVAL_MS=60*1000;

const $=id=>document.getElementById(id);
let products=[],names={},skytrackInstantSellHistory={},skytrackInstantBuyHistory={},historyLoaded=new Set(),historyUnavailable=new Set(),historyStatus={},historyRetryAfter={},favorites=new Set(loadStringArray(FKEY)),selected="",busy=false,watchOnly=false,historyBusy=false,storageWarning=false,lastSuccessfulRefresh=0,lastBazaarRequestAt=0,nextBazaarRequestAt=0,lastHistoryRefreshAt=0;

function load(k,f){try{let raw=localStorage.getItem(k);
return raw===null?f:JSON.parse(raw)??f}catch{return f}}function loadStringArray(k){let v=load(k,[]);
return Array.isArray(v)?v.filter(x=>typeof x==="string"):[]}function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));
return true}catch(e){storageWarning=true;
console.warn("Shard Scout storage error:",e);
return false}}
function num(v,d=0){let x=Number(v);
return Number.isFinite(x)?x:d}function money(v){return Number.isFinite(v)?v.toLocaleString(undefined,{maximumFractionDigits:2}):"—"}function compact(v){return Number.isFinite(v)?Intl.NumberFormat(undefined,{notation:"compact",maximumFractionDigits:1}).format(v):"—"}function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setStatus(t,type="ok"){$("status").textContent=t;
$("dot").className="dot "+type}
function wanted(id){return isShardProduct(id)}
function fallbackName(id){return id.replace(/:[^:]+$/,"").replaceAll("_"," ").toLowerCase().replace(/\b\w/g,c=>c.toUpperCase())}
function lowestSellOffer(p){return getLowestSellOffer(p)}
function highestBuyOrder(p){return getHighestBuyOrder(p)}
function averagePrice(samples){return timeWeightedAverage(samples,Date.now(),HISTORY_WINDOW_MS)}
function priceRange(samples){let low=Infinity,high=-Infinity;
for(const sample of samples){if(sample.p<low)low=sample.p;
if(sample.p>high)high=sample.p}return samples.length?{low,high}:{low:null,high:null}}
function histStats(id){let buySamples=skytrackInstantSellHistory[id]||[],sellSamples=skytrackInstantBuyHistory[id]||[],buyRange=priceRange(buySamples),sellRange=priceRange(sellSamples);
return{buySamples,sellSamples,avgBuy:averagePrice(buySamples),avgSell:averagePrice(sellSamples),lowBuy:buyRange.low,highBuy:buyRange.high,lowSell:sellRange.low,highSell:sellRange.high,source:buySamples.length||sellSamples.length?"Skytrack instant-trade data · last 30 days":"No Skytrack history available"}}
function skytrackStats(id){let instantBuy=skytrackInstantBuyHistory[id]||[],instantSell=skytrackInstantSellHistory[id]||[];
return{avgInstantBuy:averagePrice(instantBuy),avgInstantSell:averagePrice(instantSell),instantBuyCount:instantBuy.length,instantSellCount:instantSell.length}}
function historyDescription(samples,average){if(!samples.length)return "No price observations are available in the last 30 days.";
let range=priceRange(samples),first=new Date(samples[0].t).toLocaleDateString(),last=new Date(samples[samples.length-1].t).toLocaleDateString();
return "Last 30 days: "+samples.length+" observations from "+first+" to "+last+". Time-weighted average "+money(average)+" coins; observed range "+money(range.low)+" to "+money(range.high)+" coins."}
function sellAdvice(p,h=histStats(p.id)){if(!hasMinimumSamples(h.sellSamples,MIN_HISTORY_POINTS))return{premium:null,label:h.sellSamples.length?"Building Buy Instantly history":"No historical Buy Instantly data",kind:"none",target:null};
if(!h.avgSell||!p.sellOffer)return{premium:null,label:"No current comparison available",kind:"none",target:null};
let premium=(p.sellOffer-h.avgSell)/h.avgSell;
if(premium>=.2)return{premium,label:"Far above average",kind:"hot",target:p.sellOffer};
if(premium>=.1)return{premium,label:"Above average",kind:"warm",target:p.sellOffer};
if(premium>=.03)return{premium,label:"Slightly above average",kind:"warm",target:p.sellOffer};
if(premium<=-.1)return{premium,label:"Below average",kind:"cold",target:p.sellOffer};
return{premium,label:"Near average",kind:"none",target:p.sellOffer}}
function activity(p){let q=p.quick_status||{};
return Math.max(num(q.buyMovingWeek),num(q.sellMovingWeek))}
function evaluate(p){let h=histStats(p.id);
if(!hasOpportunityScoreHistory(h.buySamples,p.buyOrder,MIN_HISTORY_POINTS)||!h.avgBuy)return{score:null,discount:null,history:h};
let discount=(h.avgBuy-p.buyOrder)/h.avgBuy;
let price=Math.max(0,Math.min(65,discount*180));
let liquidity=Math.min(25,Math.log10(1+Math.max(0,p.weekly))*5);
let gap=p.sellOffer>0?Math.max(0,(p.sellOffer-p.buyOrder)/p.sellOffer):1;
let spread=p.sellOffer>0&&p.sellOffer>=p.buyOrder?Math.min(10,Math.max(0,10-gap*100)):0;
let score=Math.min(100,Math.max(0,Math.round(price+liquidity+spread)));
return{score,discount,history:h}}
async function getJson(url,expectSuccess=true){let controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
try{let r=await fetch(url,{signal:controller.signal});
if(!r.ok){let error=Error("HTTP "+r.status);error.status=r.status;throw error;}
if(url===BAZAAR){let cacheControl=r.headers.get("Cache-Control")||"",match=cacheControl.match(/(?:^|,)\s*max-age=(\d+)/i),serverMaxAge=match?Number(match[1])*1000:0;
nextBazaarRequestAt=Date.now()+Math.max(BAZAAR_MIN_INTERVAL_MS,Number.isFinite(serverMaxAge)?serverMaxAge:0)}
let j=await r.json();
if(expectSuccess&&j.success===false)throw Error(j.cause||"The API returned an unsuccessful response");
return j}catch(e){if(e.name==="AbortError")throw Error("Request timed out after 12 seconds");
throw e}finally{clearTimeout(timer)}}
async function loadNames(){try{let d=await getJson(ITEMS);
let arr=Array.isArray(d.items)?d.items:Object.values(d.items||{});
for(let item of arr)if(item&&item.id&&item.name)names[item.id]=item.name}catch(e){console.warn("Could not load Hypixel item names:",e)}}
function build(data){if(!data||!data.products||typeof data.products!=="object"||Array.isArray(data.products))throw Error("Hypixel response did not contain Bazaar products");let out=[];
for(let [id,p] of Object.entries(data.products||{})){if(!p||typeof p!=="object"||!wanted(id))continue;
let buyEntry=highestBuyOrder(p),sellEntry=lowestSellOffer(p),buyOrder=buyEntry?num(buyEntry.pricePerUnit):0,sellOffer=sellEntry?num(sellEntry.pricePerUnit):0,q=p.quick_status||{};
out.push({id,name:names[id]||fallbackName(id),buyOrder,sellOffer,gap:buyOrder>0&&sellOffer>0?sellOffer-buyOrder:null,weekly:activity(p),buyVolume:num(q.buyVolume),sellVolume:num(q.sellVolume),buyOrders:num(q.buyOrders),sellOrders:num(q.sellOrders)})}return out}
function slugFor(id){return skytrackSlugFor(id)}
async function loadExternalHistory(force=false){if(historyBusy)return;
if(force&&lastHistoryRefreshAt&&Date.now()-lastHistoryRefreshAt<5*60000)return;
historyBusy=true;
let now=Date.now(),queue=products.filter(p=>!historyUnavailable.has(p.id)&&(force||((!historyLoaded.has(p.id)||historyStatus[p.id]==="error")&&(historyRetryAfter[p.id]||0)<=now)));
let cursor=0;
let workers=Array.from({length:6},async()=>{while(cursor<queue.length){let p=queue[cursor++];
historyStatus[p.id]="loading";
try{let d=await getJson(HISTORY+encodeURIComponent(slugFor(p.id))+".json",false),history=parseSkytrackHistory(d,Date.now(),HISTORY_WINDOW_MS),points=history.sellInstantSamples,asks=history.buyInstantSamples;
if(points.length||asks.length){skytrackInstantSellHistory[p.id]=points;
skytrackInstantBuyHistory[p.id]=asks}else{delete skytrackInstantSellHistory[p.id];
delete skytrackInstantBuyHistory[p.id]}
historyLoaded.add(p.id);
historyStatus[p.id]="loaded";
delete historyRetryAfter[p.id]}catch(e){if(e.status===404){historyUnavailable.add(p.id);historyLoaded.add(p.id);historyStatus[p.id]="unavailable";delete historyRetryAfter[p.id];}else{historyStatus[p.id]="error";historyRetryAfter[p.id]=Date.now()+60000;console.warn("Historical price lookup failed for "+p.id,e);}}}});
await Promise.all(workers);
lastHistoryRefreshAt=Date.now();
historyBusy=false;
render()}
function filtered(){let q=$("search").value.trim().toLowerCase(),min=Math.max(0,num($("minVolume").value)),max=num($("maxBuyOrder").value,Infinity),hide=$("hideUntracked").checked;
let a=products.filter(p=>{let h=histStats(p.id);
return(p.name.toLowerCase().includes(q)||p.id.toLowerCase().includes(q))&&p.weekly>=min&&(!Number.isFinite(max)||max<=0||p.buyOrder<=max)&&(!hide||(h.buySamples.length>=MIN_HISTORY_POINTS&&h.sellSamples.length>=MIN_HISTORY_POINTS))&&(!watchOnly||favorites.has(p.id))});
let mode=$("sort").value;
a.sort((x,y)=>{let a=evaluate(x),b=evaluate(y);
if(mode==="score")return(b.score??-1)-(a.score??-1)||(b.discount??-Infinity)-(a.discount??-Infinity);
if(mode==="buyOrder")return(x.buyOrder||Infinity)-(y.buyOrder||Infinity);
if(mode==="discount")return(b.discount??-Infinity)-(a.discount??-Infinity);
if(mode==="sell")return(sellAdvice(y).premium??-Infinity)-(sellAdvice(x).premium??-Infinity);
if(mode==="low")return(a.history.lowBuy??Infinity)-(b.history.lowBuy??Infinity);
if(mode==="volume")return y.weekly-x.weekly;
if(mode==="spread")return(y.gap??-Infinity)-(x.gap??-Infinity);
return 0});
return a}
function scoreStatus(id,h){if(historyStatus[id]==="loading")return "Loading history";if(historyStatus[id]==="error")return "History fetch failed · retrying";if(historyStatus[id]==="unavailable")return "Not tracked by Skytrack";if(h.buySamples.length<MIN_HISTORY_POINTS)return "Insufficient Sell Instantly history ("+h.buySamples.length+"/"+MIN_HISTORY_POINTS+")";return "Current Highest Buy Order unavailable"}
function render(){let a=filtered(),qty=Math.max(1,Math.floor(num($("quantity").value,1)));
$("count").textContent=products.length.toLocaleString();
$("cheapest").textContent=products.filter(p=>p.buyOrder>0).length?money(Math.min(...products.filter(p=>p.buyOrder>0).map(p=>p.buyOrder))):"—";
let scores=products.map(p=>evaluate(p).score).filter(x=>x!==null);
$("topScore").textContent=scores.length?Math.max(...scores)+"/100":"—";
$("historyCount").textContent=products.filter(p=>{let h=histStats(p.id);
return h.buySamples.length>=MIN_HISTORY_POINTS&&h.sellSamples.length>=MIN_HISTORY_POINTS}).length;
$("shown").textContent=a.length+" shown";

if(selected&&!a.some(p=>p.id===selected)){selected="";
$("detail").innerHTML='<div class="empty">The selected shard is hidden by the current filters.</div>'}if(!a.length){$("rows").innerHTML='<tr><td colspan="9" class="empty">No shards match these filters. Try clearing a filter or changing your search.</td></tr>';
return}
$("rows").innerHTML=a.map(p=>{let e=evaluate(p),h=e.history;
let below=e.discount===null?"—":(e.discount*100).toFixed(1)+"%",sell=sellAdvice(p,h),sellCell=sell.premium===null?"—":'<span class="sell-signal sell-'+sell.kind+'">'+esc(sell.label)+' · '+(sell.premium>=0?"+":"")+(sell.premium*100).toFixed(1)+"%</span>";
let score=e.score===null?'<span class="no-score">'+esc(scoreStatus(p.id,h))+'</span>':'<span class="score">'+e.score+'</span>';
return '<tr data-id="'+esc(p.id)+'" tabindex="0" aria-label="Inspect '+esc(p.name)+'" class="'+(p.id===selected?"selected":"")+'"><td data-label="Shard"><button class="star '+(favorites.has(p.id)?"active":"")+'" data-star="'+esc(p.id)+'" title="Toggle watchlist" aria-label="'+(favorites.has(p.id)?"Remove ":"Add ")+esc(p.name)+(favorites.has(p.id)?" from":" to")+' watchlist">'+(favorites.has(p.id)?"★":"☆")+'</button><span class="item-name">'+esc(p.name)+'</span><div class="item-id">'+esc(p.id)+'</div></td><td data-label="Score">'+score+'</td><td data-label="Highest Buy Order">'+money(p.buyOrder)+'</td><td data-label="Lowest Sell Offer">'+money(p.sellOffer)+'</td><td data-label="30-day Sell Instantly average">'+(h.avgBuy===null?"—":money(h.avgBuy))+'</td><td data-label="Buy Order vs. average" class="'+(e.discount>0?"positive":e.discount<0?"negative":"")+'">'+below+'</td><td data-label="Sell Offer vs. average">'+sellCell+'</td><td data-label="Weekly volume">'+compact(p.weekly)+'</td><td data-label="Buy Order cost">'+(p.buyOrder?money(p.buyOrder*qty):"—")+'</td></tr>'}).join("");

$("rows").querySelectorAll("tr[data-id]").forEach(tr=>{tr.addEventListener("click",ev=>{if(ev.target.closest("[data-star]"))return;
select(tr.dataset.id)});
tr.addEventListener("keydown",ev=>{if(ev.target!==tr)return;
if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();
select(tr.dataset.id)}})});
$("rows").querySelectorAll("[data-star]").forEach(b=>b.addEventListener("click",ev=>{ev.stopPropagation();
toggleFavorite(b.dataset.star)}));
if(selected&&a.some(p=>p.id===selected))detail(selected)}
function toggleFavorite(id){if(favorites.has(id))favorites.delete(id);
else favorites.add(id);
save(FKEY,[...favorites]);
$("favoritesOnly").textContent=watchOnly?"★ Showing watchlist":"☆ Watchlist only";
render()}
function select(id){selected=id;
render();
detail(id)}
function detail(id){let p=products.find(x=>x.id===id);
if(!p)return;
let e=evaluate(p),h=e.history,sell=sellAdvice(p,h),instant=skytrackStats(id),chartDescription=historyDescription(h.buySamples,h.avgBuy),qty=Math.max(1,Math.floor(num($("quantity").value,1))),tax=1.25,target=p.sellOffer>0?p.sellOffer:0;

$("detail").innerHTML=`<div class="panel-title"><h2>${esc(p.name)}</h2><button class="btn secondary icon" id="detailStar" title="Toggle watchlist" aria-label="${favorites.has(id)?"Remove ":"Add "}${esc(p.name)}${favorites.has(id)?" from":" to"} watchlist">${favorites.has(id)?"★":"☆"}</button></div><div class="detail-id">${esc(id)}</div><div class="pricegrid"><div class="metric"><span>Highest Buy Order<br><small>Suggested Buy Order price / shard</small></span><strong>${money(p.buyOrder)}</strong></div><div class="metric"><span>Lowest Sell Offer<br><small>Suggested Sell Offer price / shard</small></span><strong>${money(p.sellOffer)}</strong></div><div class="metric"><span>Highest Buy Order vs. 30-day Sell Instantly average</span><strong class="${e.discount>0?"positive":e.discount<0?"negative":""}">${e.discount===null?"Collecting history":(e.discount*100).toFixed(1)+"%"}</strong></div><div class="metric"><span>Opportunity score</span><strong>${e.score===null?(scoreStatus(id,h)):e.score+"/100"}</strong></div></div><div class="section"><h3>Sell Offer recommendation</h3><div class="resultbox"><div class="sub">Compare the current Lowest Sell Offer with Skytrack last-30-day time-weighted Buy Instantly prices.</div><div class="big ${sell.kind==="hot"?"positive":sell.kind==="cold"?"negative":""}">${sell.premium===null?(historyStatus[id]==="loading"?"Loading Skytrack history":historyStatus[id]==="error"?"Skytrack request failed · retrying":historyStatus[id]==="unavailable"?"Not tracked by Skytrack":esc(sell.label)):esc(sell.label)+" · "+(sell.premium>=0?"+":"")+(sell.premium*100).toFixed(1)+"%"}</div><div class="sub">${sell.target?"Suggested Sell Offer: "+money(sell.target)+" coins per shard (current lowest posted Sell Offer).":"Skytrack history is unavailable for this shard."}</div></div><p class="tiny muted">A low Sell Offer is the best currently posted listing price, not a price buyers are guaranteed to pay. It may take longer to fill or may not fill at all. Compare the Highest Buy Order and market activity before choosing your price.</p></div><div class="section"><h3>Market activity</h3><div class="kv"><span>Weekly Bazaar volume*</span><b>${compact(p.weekly)} items</b></div><div class="kv"><span>Buy Orders</span><b>${compact(p.buyOrders)}</b></div><div class="kv"><span>Sell Offers</span><b>${compact(p.sellOrders)}</b></div><div class="kv"><span>Buy Order volume</span><b>${compact(p.buyVolume)}</b></div><div class="kv"><span>Sell Offer volume</span><b>${compact(p.sellVolume)}</b></div><div class="kv"><span>30-day time-weighted Sell Instantly average (historical highest Buy Order proxy)</span><b>${h.avgBuy===null?"Collecting history":money(h.avgBuy)}</b></div><div class="kv"><span>30-day time-weighted Buy Instantly average (historical lowest Sell Offer proxy)</span><b>${h.avgSell===null?"Collecting history":money(h.avgSell)}</b></div><div class="kv"><span>30-day Sell Instantly range</span><b>${h.lowBuy===null?"—":money(h.lowBuy)+" / "+money(h.highBuy)}</b></div><div class="kv"><span>30-day Buy Instantly range</span><b>${h.lowSell===null?"—":money(h.lowSell)+" / "+money(h.highSell)}</b></div><div class="kv"><span>Historical price source</span><b>${esc(h.source)}</b></div><div class="kv"><span>Sell Instantly samples</span><b>${h.buySamples.length}</b></div><div class="kv"><span>Buy Instantly samples</span><b>${h.sellSamples.length}</b></div><p class="tiny muted">*Weekly volume uses the higher of Hypixel's Buy Order and Sell Offer moving-week totals, avoiding double-counting the same traded items.</p></div><div class="section"><h3>Instant trade reference · Skytrack</h3><div class="kv"><span>30-day average Buy Instantly</span><b>${instant.avgInstantBuy===null?"Unavailable":money(instant.avgInstantBuy)}</b></div><div class="kv"><span>30-day average Sell Instantly</span><b>${instant.avgInstantSell===null?"Unavailable":money(instant.avgInstantSell)}</b></div><p class="tiny muted">Skytrack history is used as the historical trend baseline: Sell Instantly (tuple index 2) tracks the best Buy Order side, while Buy Instantly (tuple index 1) tracks the best Sell Offer side. Skytrack's source prices are weighted instant-trade prices, not exact historical top-of-book quotes. Shard Scout time-weights these observations across the last 30 days.</p></div><div class="section"><h3>Bazaar calculator</h3><div class="calcgrid"><div class="field"><label for="calcQty">Shard quantity</label><input class="control" id="calcQty" type="number" min="1" value="${qty}"></div><div class="field"><label for="buyPrice">Buy Order target price / shard</label><input class="control" id="buyPrice" type="number" min="0" step="any" value="${p.buyOrder||0}"></div><div class="field"><label for="sellPrice">Sell Offer target price / shard</label><input class="control" id="sellPrice" type="number" min="0" step="any" value="${target?target.toFixed(2):0}"></div><div class="field"><label for="tax">Bazaar tax (%)</label><input class="control" id="tax" type="number" min="0" max="100" step=".05" value="${tax}"></div></div><div class="resultbox"><div class="sub">Estimated profit after Bazaar tax</div><div class="big" id="profit">—</div><div class="sub" id="profitMeta">Enter your intended prices and quantity.</div></div><p class="tiny muted">Assumes your Buy Order fills at the target price and your Sell Offer later fills at its target price. The Lowest Sell Offer may still be above the Highest Buy Order, and neither order is guaranteed to fill. Does not account for waiting time, orders ahead of yours, price changes, or other costs.</p></div><div class="section"><h3>Highest Buy Order history</h3><canvas id="historyChart" width="620" height="180" role="img" aria-label="Line chart of Buy Order-side instant-trade prices over the last 30 days"></canvas><p class="chart-summary" id="historyChartSummary">${esc(chartDescription)}</p><div class="chart-meta"><span id="chartCount">${h.buySamples.length} price samples</span><span>Last 30 days of Skytrack history · ${esc(h.source)}</span></div></div><p class="tiny muted">The score is a sorting heuristic, not a recommendation or a guaranteed return. Historical trend data is loaded from Skytrack; live best-order prices refresh automatically from Hypixel no more often than every 60 seconds.</p>`;

$("detailStar").addEventListener("click",()=>toggleFavorite(id));
["calcQty","buyPrice","sellPrice","tax"].forEach(x=>$(x).addEventListener("input",calcProfit));
calcProfit();
drawChart(h.buySamples)}
function calcProfit(){let qty=Math.max(0,num($("calcQty").value)),buy=Math.max(0,num($("buyPrice").value)),sell=Math.max(0,num($("sellPrice").value)),tax=Math.min(100,Math.max(0,num($("tax").value)))/100,cost=qty*buy,proceeds=qty*sell*(1-tax),profit=proceeds-cost,roi=cost>0?profit/cost*100:0;
$("profit").textContent=money(profit)+" coins";
$("profit").className="big "+(profit>0?"positive":profit<0?"negative":"");
$("profitMeta").textContent="Buy cost "+money(cost)+" · after-tax proceeds "+money(proceeds)+" · ROI "+(cost>0?roi.toFixed(2)+"%":"—")}
function drawChart(arr){let c=$("historyChart");
if(!c)return;
let x=c.getContext("2d"),w=c.width,h=c.height,rootStyle=getComputedStyle(document.documentElement),font=getComputedStyle(document.body).fontFamily,token=(name,fallback)=>rootStyle.getPropertyValue(name).trim()||fallback;
x.clearRect(0,0,w,h);
x.fillStyle=token("--chart-bg","#091321");
x.fillRect(0,0,w,h);
if(arr.length<2){x.fillStyle=token("--chart-label","#9fb0c7");
x.font="14px "+font;
x.fillText("Waiting for more price history…",18,92);
return}let lo=Infinity,hi=-Infinity;
for(const point of arr){if(point.p<lo)lo=point.p;
if(point.p>hi)hi=point.p}let span=hi-lo||Math.max(1,hi*.02),pad=28;
x.strokeStyle=token("--chart-grid","#2b405e");
for(let i=0;
i<4;
i++){let y=pad+i*(h-2*pad)/3;
x.beginPath();
x.moveTo(pad,y);
x.lineTo(w-pad,y);
x.stroke()}x.strokeStyle=token("--chart-line","#75a9e8");
x.lineWidth=2.5;
x.beginPath();
arr.forEach((a,i)=>{let px=pad+i*(w-2*pad)/(arr.length-1),py=h-pad-(a.p-lo)/span*(h-2*pad);
i?x.lineTo(px,py):x.moveTo(px,py)});
x.stroke();
x.fillStyle=token("--chart-label","#9fb0c7");
x.font="12px "+font;
x.fillText(money(hi),pad,17);
x.fillText(money(lo),pad,h-7)}
function renderNoData(message="Loading shard market…"){ $("rows").innerHTML='<tr><td colspan="9" class="empty">'+esc(message)+'</td></tr>'}
async function refresh(){if(busy||document.visibilityState==="hidden")return;
if(lastBazaarRequestAt&&Date.now()<nextBazaarRequestAt){let seconds=Math.ceil((nextBazaarRequestAt-Date.now())/1000);
setStatus("Using cached Bazaar data · next automatic update in "+seconds+"s","ok");
return}
busy=true;
try{if(!Object.keys(names).length)await loadNames();
lastBazaarRequestAt=Date.now();
nextBazaarRequestAt=lastBazaarRequestAt+BAZAAR_MIN_INTERVAL_MS;
let data=await getJson(BAZAAR);
products=build(data);
lastSuccessfulRefresh=Date.now();
$("updated").textContent="Updated "+new Date(lastSuccessfulRefresh).toLocaleTimeString();
$("staleNotice").hidden=true;
$("staleNotice").textContent="";
setStatus("Live Bazaar data loaded · "+products.length+" eligible shards","ok");
render();
if(storageWarning)setStatus("This browser cannot save your watchlist. Changes may not be saved.","error");
loadExternalHistory()}catch(e){setStatus("Could not refresh Bazaar data: "+e.message,"error");
if(products.length&&lastSuccessfulRefresh){let lastTime=new Date(lastSuccessfulRefresh).toLocaleTimeString();
$("staleNotice").hidden=false;
$("staleNotice").textContent="Showing stale prices · last successful update "+lastTime;
$("updated").textContent="Last successful update "+lastTime}else{$("staleNotice").hidden=true;
$("updated").textContent="Waiting for a successful update";
renderNoData("Could not load Bazaar data. Check your connection; the app will retry automatically.");
$("detail").innerHTML='<div class="empty">Market details will appear after Bazaar data loads.</div>'}}finally{busy=false;}}
function renderSelected(){if(selected&&products.some(p=>p.id===selected))detail(selected)}
$("favoritesOnly").addEventListener("click",()=>{watchOnly=!watchOnly;
$("favoritesOnly").setAttribute("aria-pressed",String(watchOnly));
$("favoritesOnly").textContent=watchOnly?"★ Showing watchlist":"☆ Watchlist only";
render()});
["search","sort","minVolume","maxBuyOrder","hideUntracked"].forEach(id=>$(id).addEventListener(id==="search"?"input":"change",render));
$("quantity").addEventListener("input",()=>{render();
renderSelected()});
refresh();
setInterval(refresh,60000);
setInterval(()=>{if(document.visibilityState==="visible")loadExternalHistory(true)},5*60000);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){refresh();loadExternalHistory(true)}});

})();
