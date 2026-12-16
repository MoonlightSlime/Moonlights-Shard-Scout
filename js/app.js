i {
  g, g, h, i, r, t
}
f "./market-data.js";
(()=>{
  "use strict";
  c B="https://api.hypixel.net/v2/skyblock/bazaar",I="https://api.hypixel.net/v2/resources/skyblock/items",H="https://skytrack.twango.dev/data/items/",F="shardScoutWatchlist_v1",M=8,H=3*2*6*6*1;
  c $=i=>d.g(i);l p=[],n={
  }
  ,s={
  }
  ,s={
  }
  ,h=n S(),f=n S(l(F)),s="",b=f,w=f,h=f,s=f,l=0;
  f l(k,f){
    t{
      l r=l.g(k);r r===n?f:J.p(r)??f
    }
    c{
      r f
    }
  }
  f l(k){
    l v=l(k,[]);r A.i(v)?v.f(x=>t x==="string"):[]
  }
  f s(k,v){
    t{
      l.s(k,J.s(v));r t
    }
    c(e){
      s=t;c.w("Shard Scout storage error:",e);r f
    }
  }
  f n(v,d=0){
    l x=N(v);r N.i(x)?x:d
  }
  f m(v){
    r N.i(v)?v.t(u,{
      m:2
    }
    ):"—"
  }
  f c(v){
    r N.i(v)?I.N(u,{
      n:"compact",m:1
    }
    ).f(v):"—"
  }
  f e(s){
    r S(s).r(/[&<>"']/g,c=>({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }
    [c]))
  }
  f s(t,t="ok"){
    $("status").t=t;$("dot").c="dot "+t
  }
  f w(i){
    r i(i)
  }
  f f(i){
    r i.r(/:[^:]+$/,"").r("_"," ").t().r(/\b\w/g,c=>c.t())
  }
  f l(p){
    r g(p)
  }
  f h(p){
    r g(p)
  }
  f a(s){
    r t(s,D.n(),H)
  }
  f p(s){
    l l=I,h=-I;f(c s o s){
      i(s.p<l)l=s.p;i(s.p>h)h=s.p
    }
    r s.l?{
      l,h
    }
    :{
      l:n,h:n
    }
  }
  f h(i){
    l b=s[i]||[],s=s[i]||[],b=p(b),s=p(s);r{
      b,s,a:a(b),a:a(s),l:b.l,h:b.h,l:s.l,h:s.h,s:b.l||s.l?"Skytrack instant-trade data · last 30 days":"No Skytrack history available"
    }
  }
  f s(i){
    l i=s[i]||[],i=s[i]||[];r{
      a:a(i),a:a(i),i:i.l,i:i.l
    }
  }
  f h(s,a){
    i(!s.l)r "No price observations are available in the last 30 days.";l r=p(s),f=n D(s[0].t).t(),l=n D(s[s.l-1].t).t();r "Last 30 days: "+s.l+" observations from "+f+" to "+l+". Time-weighted average "+m(a)+" coins; observed range "+m(r.l)+" to "+m(r.h)+" coins."
  }
  f s(p,h=h(p.i)){
    i(!h(h.s,M))r{
      p:n,l:h.s.l?"Building Buy Instantly history":"No historical Buy Instantly data",k:"none",t:n
    }
    ;i(!h.a||!p.s)r{
      p:n,l:"No current comparison available",k:"none",t:n
    }
    ;l p=(p.s-h.a)/h.a;i(p>=.2)r{
      p,l:"Far above average",k:"hot",t:p.s
    }
    ;i(p>=.1)r{
      p,l:"Above average",k:"warm",t:p.s
    }
    ;i(p>=.0)r{
      p,l:"Slightly above average",k:"warm",t:p.s
    }
    ;i(p<=-.1)r{
      p,l:"Below average",k:"cold",t:p.s
    }
    ;r{
      p,l:"Near average",k:"none",t:p.s
    }
  }
  f a(p){
    l q=p.q||{
    }
    ;r n(q.b)+n(q.s)
  }
  f e(p){
    l h=h(p.i);i(!h(h.b,M)||!h(h.s,M)||!h.a||!p.b)r{
      s:n,d:n,h:h
    }
    ;l d=(h.a-p.b)/h.a;l p=M.m(0,M.m(6,d*1));l l=M.m(2,M.l(1+M.m(0,p.w))*5);l g=p.s>0?M.m(0,(p.s-p.b)/p.s):1;l s=p.s>0&&p.s>=p.b?M.m(1,M.m(0,1-g*1)):0;l s=M.m(1,M.m(0,M.r(p+l+s)));r{
      s,d,h:h
    }
  }
  a f g(u,e=t){
    l c=n A(),t=s(()=>c.a(),1);t{
      l r=a f(u,{
        c:"no-store",s:c.s
      }
      );i(!r.o)t E("HTTP "+r.s);l j=a r.j();i(e&&j.s===f)t E(j.c||"The API returned an unsuccessful response");r j
    }
    c(e){
      i(e.n==="AbortError")t E("Request timed out after 12 seconds");t e
    }
    f{
      c(t)
    }
  }
  a f l(){
    t{
      l d=a g(I);l a=A.i(d.i)?d.i:O.v(d.i||{
      }
      );f(l i o a)i(i&&i.i&&i.n)n[i.i]=i.n
    }
    c(e){
      c.w("Could not load Hypixel item names:",e)
    }
  }
  f b(d){
    l o=[];f(l [i,p] o O.e(d.p||{
    }
    )){
      i(!p||t p!=="object"||!w(i))c;l b=h(p),s=l(p),b=b?n(b.p):0,s=s?n(s.p):0,q=p.q||{
      }
      ;o.p({
        i,n:n[i]||f(i),b,s,g:b>0&&s>0?s-b:n,w:a(p),b:n(q.b),s:n(q.s),b:n(q.b),s:n(q.s)
      }
      )
    }
    r o
  }
  f s(i){
    r i.t().r("_","-").r(":",".")
  }
  a f l(f=f){
    i(h)r;h=t;l q=p.f(p=>f||!h.h(p.i));l c=0;l w=A.f({
      l:6
    }
    ,a()=>{
      w(c<q.l){
        l p=q[c++];h.a(p.i);t{
          l d=a g(H+e(s(p.i))+".json",f),b=d.b||{
          }
          ,b=n M();f(c s o [b.r||[],b.h||[],b.d||[]])f(c p o s)i(A.i(p)&&p.l>=3&&N.i(N(p[0]))&&!b.h(N(p[0])))b.s(N(p[0]),p);l a=[...b.v()],p=r(a.f(x=>N.i(N(x[2]))&&N(x[2])>0).m(x=>({
            t:N(x[0])*1,p:N(x[2])
          }
          )).s((a,b)=>a.t-b.t),D.n(),H),a=r(a.f(x=>N.i(N(x[1]))&&N(x[1])>0).m(x=>({
            t:N(x[0])*1,p:N(x[1])
          }
          )).s((a,b)=>a.t-b.t),D.n(),H);i(p.l||a.l){
            s[p.i]=p;s[p.i]=a
          }
          e{
            d s[p.i];d s[p.i]
          }
        }
        c(e){
          c.w("Historical price lookup failed for "+p.i,e)
        }
      }
    }
    );a P.a(w);h=f;r()
  }
  f f(){
    l q=$("search").v.t().t(),m=M.m(0,n($("minVolume").v)),m=n($("maxBuyOrder").v,I),h=$("hideUntracked").c;l a=p.f(p=>{
      l h=h(p.i);r(p.n.t().i(q)||p.i.t().i(q))&&p.w>=m&&(!N.i(m)||m<=0||p.b<=m)&&(!h||(h.b.l>=M&&h.s.l>=M))&&(!w||f.h(p.i))
    }
    );l m=$("sort").v;a.s((x,y)=>{
      l a=e(x),b=e(y);i(m==="score")r(b.s??-1)-(a.s??-1)||(b.d??-I)-(a.d??-I);i(m==="buyOrder")r(x.b||I)-(y.b||I);i(m==="discount")r(b.d??-I)-(a.d??-I);i(m==="sell")r(s(y).p??-I)-(s(x).p??-I);i(m==="low")r(a.h.l??I)-(b.h.l??I);i(m==="volume")r y.w-x.w;i(m==="spread")r(y.g??-I)-(x.g??-I);r 0
    }
    );r a
  }
  f r(){
    l a=f(),q=M.m(1,M.f(n($("quantity").v,1)));$("count").t=p.l.t();$("cheapest").t=p.f(p=>p.b>0).l?m(M.m(...p.f(p=>p.b>0).m(p=>p.b))):"—";l s=p.m(p=>e(p).s).f(x=>x!==n);$("topScore").t=s.l?M.m(...s)+"/100":"—";$("historyCount").t=p.f(p=>{
      l h=h(p.i);r h.b.l>=2&&h.s.l>=2
    }
    ).l;$("shown").t=a.l+" shown";
    i(s&&!a.s(p=>p.i===s)){
      s="";$("detail").i='<div class="empty">The selected shard is hidden by the current filters.</div>'
    }
    i(!a.l){
      $("rows").i='<tr><td colspan="9" class="empty">No shards match these filters. Try clearing a filter or changing your search.</td></tr>';r
    }
    $("rows").i=a.m(p=>{
      l e=e(p),h=e.h;l b=e.d===n?"—":(e.d*1).t(1)+"%",s=s(p,h),s=s.p===n?"—":'<span class="sell-signal sell-'+s.k+'">'+e(s.l)+' · '+(s.p>=0?"+":"")+(s.p*1).t(1)+"%</span>";l s=e.s===n?'<span class="no-score">Building history</span>':'<span class="score">'+e.s+'</span>';r '<tr data-id="'+e(p.i)+'" tabindex="0" aria-label="Inspect '+e(p.n)+'" class="'+(p.i===s?"selected":"")+'"><td data-label="Shard"><button class="star '+(f.h(p.i)?"active":"")+'" data-star="'+e(p.i)+'" title="Toggle watchlist" aria-label="'+(f.h(p.i)?"Remove ":"Add ")+e(p.n)+(f.h(p.i)?" from":" to")+' watchlist">'+(f.h(p.i)?"★":"☆")+'</button><span class="item-name">'+e(p.n)+'</span><div class="item-id">'+e(p.i)+'</div></td><td data-label="Score">'+s+'</td><td data-label="Highest Buy Order">'+m(p.b)+'</td><td data-label="Lowest Sell Offer">'+m(p.s)+'</td><td data-label="30-day Sell Instantly average">'+(h.a===n?"—":m(h.a))+'</td><td data-label="Buy Order vs. average" class="'+(e.d>0?"positive":e.d<0?"negative":"")+'">'+b+'</td><td data-label="Sell Offer vs. average">'+s+'</td><td data-label="Weekly volume">'+c(p.w)+'</td><td data-label="Buy Order cost">'+(p.b?m(p.b*q):"—")+'</td></tr>'
    }
    ).j("");
    $("rows").q("tr[data-id]").f(t=>{
      t.a("click",e=>{
        i(e.t.c("[data-star]"))r;s(t.d.i)
      }
      );t.a("keydown",e=>{
        i(e.t!==t)r;i(e.k==="Enter"||e.k===" "){
          e.p();s(t.d.i)
        }
      }
      )
    }
    );$("rows").q("[data-star]").f(b=>b.a("click",e=>{
      e.s();t(b.d.s)
    }
    ));i(s&&a.s(p=>p.i===s))d(s)
  }
  f t(i){
    i(f.h(i))f.d(i);e f.a(i);s(F,[...f]);$("favoritesOnly").t=w?"★ Watchlist only":"☆ Watchlist only";r()
  }
  f s(i){
    s=i;r();d(i)
  }
  f d(i){
    l p=p.f(x=>x.i===i);i(!p)r;l e=e(p),h=e.h,s=s(p,h),i=s(i),c=h(h.b,h.a),q=M.m(1,M.f(n($("quantity").v,1))),t=1.2,t=p.s>0?p.s:0;
    $("detail").i=`<div class="panel-title"><h2>${esc(p.name)}</h2><button class="btn secondary icon" id="detailStar" title="Toggle watchlist" aria-label="${favorites.has(id)?"Remove ":"Add "}${esc(p.name)}${favorites.has(id)?" from":" to"} watchlist">${favorites.has(id)?"★":"☆"}</button></div><div class="detail-id">${esc(id)}</div><div class="pricegrid"><div class="metric"><span>Highest Buy Order<br><small>Suggested Buy Order price / shard</small></span><strong>${money(p.buyOrder)}</strong></div><div class="metric"><span>Lowest Sell Offer<br><small>Suggested Sell Offer price / shard</small></span><strong>${money(p.sellOffer)}</strong></div><div class="metric"><span>Highest Buy Order vs. 30-day Sell Instantly average</span><strong class="${e.discount>0?"positive":e.discount<0?"negative":""}">${e.discount===null?"Collecting history":(e.discount*100).toFixed(1)+"%"}</strong></div><div class="metric"><span>Opportunity score</span><strong>${e.score===null?"Collecting":e.score+"/100"}</strong></div></div><div class="section"><h3>Sell Offer recommendation</h3><div class="resultbox"><div class="sub">Compare the current Lowest Sell Offer with Skytrack last-30-day time-weighted Buy Instantly prices.</div><div class="big ${sell.kind==="hot"?"positive":sell.kind==="cold"?"negative":""}">${sell.premium===null?"Loading Skytrack Buy Instantly history":esc(sell.label)+" · "+(sell.premium>=0?"+":"")+(sell.premium*100).toFixed(1)+"%"}</div><div class="sub">${sell.target?"Suggested Sell Offer: "+money(sell.target)+" coins per shard (current lowest posted Sell Offer).":"Skytrack history is unavailable for this shard."}</div></div><p class="tiny muted">A low Sell Offer is the best currently posted listing price, not a price buyers are guaranteed to pay. It may take longer to fill or may not fill at all. Compare the Highest Buy Order and market activity before choosing your price.</p></div><div class="section"><h3>Market activity</h3><div class="kv"><span>Weekly Bazaar volume*</span><b>${compact(p.weekly)} items</b></div><div class="kv"><span>Buy Orders</span><b>${compact(p.buyOrders)}</b></div><div class="kv"><span>Sell Offers</span><b>${compact(p.sellOrders)}</b></div><div class="kv"><span>Buy Order volume</span><b>${compact(p.buyVolume)}</b></div><div class="kv"><span>Sell Offer volume</span><b>${compact(p.sellVolume)}</b></div><div class="kv"><span>30-day time-weighted Sell Instantly average (historical highest Buy Order proxy)</span><b>${h.avgBuy===null?"Collecting history":money(h.avgBuy)}</b></div><div class="kv"><span>30-day time-weighted Buy Instantly average (historical lowest Sell Offer proxy)</span><b>${h.avgSell===null?"Collecting history":money(h.avgSell)}</b></div><div class="kv"><span>30-day Sell Instantly range</span><b>${h.lowBuy===null?"—":money(h.lowBuy)+" / "+money(h.highBuy)}</b></div><div class="kv"><span>30-day Buy Instantly range</span><b>${h.lowSell===null?"—":money(h.lowSell)+" / "+money(h.highSell)}</b></div><div class="kv"><span>Historical price source</span><b>${esc(h.source)}</b></div><div class="kv"><span>Sell Instantly samples</span><b>${h.buySamples.length}</b></div><div class="kv"><span>Buy Instantly samples</span><b>${h.sellSamples.length}</b></div><p class="tiny muted">*Combined weekly Buy Order and Sell Offer volume from Hypixel. These are item-volume figures, not a count of unique trades.</p></div><div class="section"><h3>Instant trade reference · Skytrack</h3><div class="kv"><span>30-day average Buy Instantly</span><b>${instant.avgInstantBuy===null?"Unavailable":money(instant.avgInstantBuy)}</b></div><div class="kv"><span>30-day average Sell Instantly</span><b>${instant.avgInstantSell===null?"Unavailable":money(instant.avgInstantSell)}</b></div><p class="tiny muted">Skytrack history is used as the historical trend baseline: Sell Instantly (tuple index 2) tracks the best Buy Order side, while Buy Instantly (tuple index 1) tracks the best Sell Offer side. Skytrack's source prices are weighted instant-trade prices, not exact historical top-of-book quotes. Shard Scout time-weights these observations across the last 30 days.</p></div><div class="section"><h3>Bazaar calculator</h3><div class="calcgrid"><div class="field"><label for="calcQty">Shard quantity</label><input class="control" id="calcQty" type="number" min="1" value="${qty}"></div><div class="field"><label for="buyPrice">Buy Order target price / shard</label><input class="control" id="buyPrice" type="number" min="0" step="any" value="${p.buyOrder||0}"></div><div class="field"><label for="sellPrice">Sell Offer target price / shard</label><input class="control" id="sellPrice" type="number" min="0" step="any" value="${target?target.toFixed(2):0}"></div><div class="field"><label for="tax">Bazaar tax (%)</label><input class="control" id="tax" type="number" min="0" max="100" step=".05" value="${tax}"></div></div><div class="resultbox"><div class="sub">Estimated profit after Bazaar tax</div><div class="big" id="profit">—</div><div class="sub" id="profitMeta">Enter your intended prices and quantity.</div></div><p class="tiny muted">Assumes your Buy Order fills at the target price and your Sell Offer later fills at its target price. The Lowest Sell Offer may still be above the Highest Buy Order, and neither order is guaranteed to fill. Does not account for waiting time, orders ahead of yours, price changes, or other costs.</p></div><div class="section"><h3>Highest Buy Order history</h3><canvas id="historyChart" width="620" height="180" role="img" aria-label="Line chart of Buy Order-side instant-trade prices over the last 30 days"></canvas><p class="chart-summary" id="historyChartSummary">${esc(chartDescription)}</p><div class="chart-meta"><span id="chartCount">${h.buySamples.length} price samples</span><span>Last 30 days of Skytrack history · ${esc(h.source)}</span></div></div><p class="tiny muted">The score is a sorting heuristic, not a recommendation or a guaranteed return. Historical trend data is loaded from Skytrack; live best-order prices refresh from Hypixel every 30 seconds.</p>`;
    $("detailStar").a("click",()=>t(i));["calcQty","buyPrice","sellPrice","tax"].f(x=>$(x).a("input",c));c();d(h.b)
  }
  f c(){
    l q=M.m(0,n($("calcQty").v)),b=M.m(0,n($("buyPrice").v)),s=M.m(0,n($("sellPrice").v)),t=M.m(1,M.m(0,n($("tax").v)))/1,c=q*b,p=q*s*(1-t),p=p-c,r=c>0?p/c*1:0;$("profit").t=m(p)+" coins";$("profit").c="big "+(p>0?"positive":p<0?"negative":"");$("profitMeta").t="Buy cost "+m(c)+" · after-tax proceeds "+m(p)+" · ROI "+(c>0?r.t(2)+"%":"—")
  }
  f d(a){
    l c=$("historyChart");i(!c)r;l x=c.g("2d"),w=c.w,h=c.h,r=g(d.d),f=g(d.b).f,t=(n,f)=>r.g(n).t()||f;x.c(0,0,w,h);x.f=t("--chart-bg","#091321");x.f(0,0,w,h);i(a.l<2){
      x.f=t("--chart-label","#9fb0c7");x.f="14px "+f;x.f("Waiting for more price history…",1,9);r
    }
    l l=I,h=-I;f(c p o a){
      i(p.p<l)l=p.p;i(p.p>h)h=p.p
    }
    l s=h-l||M.m(1,h*.0),p=2;x.s=t("--chart-grid","#2b405e");f(l i=0;i<4;i++){
      l y=p+i*(h-2*p)/3;x.b();x.m(p,y);x.l(w-p,y);x.s()
    }
    x.s=t("--chart-line","#75a9e8");x.l=2.5;x.b();a.f((a,i)=>{
      l p=p+i*(w-2*p)/(a.l-1),p=h-p-(a.p-l)/s*(h-2*p);i?x.l(p,p):x.m(p,p)
    }
    );x.s();x.f=t("--chart-label","#9fb0c7");x.f="12px "+f;x.f(m(h),p,1);x.f(m(l),p,h-7)
  }
  f r(m="Loading shard market…"){
    $("rows").i='<tr><td colspan="9" class="empty">'+e(m)+'</td></tr>'
  }
  a f r(){
    i(b)r;b=t;$("refresh").d=t;t{
      i(!O.k(n).l)a l();l d=a g(B);p=b(d);l=D.n();$("updated").t="Updated "+n D(l).t();$("staleNotice").h=t;$("staleNotice").t="";s("Live Bazaar data loaded · "+p.l+" eligible shards","ok");r();i(s)s("This browser cannot save your watchlist. Changes may not be saved.","error");l()
    }
    c(e){
      s("Could not refresh Bazaar data: "+e.m,"error");i(p.l&&l){
        l l=n D(l).t();$("staleNotice").h=f;$("staleNotice").t="Showing stale prices · last successful update "+l;$("updated").t="Last successful update "+l
      }
      e{
        $("staleNotice").h=t;$("updated").t="Waiting for a successful update";r("Could not load Bazaar data. Check your connection and try refreshing.");$("detail").i='<div class="empty">Market details will appear after Bazaar data loads.</div>'
      }
    }
    f{
      b=f;$("refresh").d=f
    }
  }
  f r(){
    i(s&&p.s(p=>p.i===s))d(s)
  }
  $("refresh").a("click",r);$("favoritesOnly").a("click",()=>{
    w=!w;$("favoritesOnly").s("aria-pressed",S(w));$("favoritesOnly").t=w?"★ Showing watchlist":"☆ Watchlist only";r()
  }
  );["search","sort","minVolume","maxBuyOrder","hideUntracked"].f(i=>$(i).a(i==="search"?"input":"change",r));$("quantity").a("input",()=>{
    r();r()
  }
  );r();s(r,3);s(()=>l(t),5*6);
}
)();
