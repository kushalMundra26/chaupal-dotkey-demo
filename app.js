/* Chaupal replay. Plays saved results only: no AI calls, no keys, no tracking. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const main = $("#main"), savedBar = $("#saved"), stepsNav = $("#steps"), dialog = $("#person");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const REPLAY_SECONDS = 36;
  const OP = { yes: "Interested", maybe: "Unsure", no: "Not interested" };
  const STEPS = [["setup", "Set up"], ["watch", "Watch"], ["report", "Report"], ["compare", "Real customers"]];
  let site, runs = {}, player = null, lastAt = null;

  const ART = {
    sunscreen: `<svg viewBox="0 0 108 138" aria-hidden="true"><circle cx="78" cy="36" r="26" fill="#f5a524" opacity=".9"/><g stroke="#f5a524" stroke-width="4" stroke-linecap="round" opacity=".55"><path d="M78 2v-0M108 36h0M55 12l-4-4M101 13l4-4M104 58l4 3"/></g><path d="M26 34h44l-4 78H30z" fill="#f7efe0"/><path d="M26 34h44l-.6 12H26.600z" fill="#e6d8bd"/><rect x="31" y="112" width="34" height="18" rx="4" fill="#e8573a"/><path d="M36 64h24M36 73h17" stroke="#b9a988" stroke-width="4" stroke-linecap="round"/><circle cx="48" cy="92" r="7" fill="#f5a524"/></svg>`,
    mask: `<svg viewBox="0 0 108 138" aria-hidden="true"><path d="M70 22c16-12 34-2 30 18-4 18-24 26-36 16-10-9-6-24 6-34z" fill="#f08a2c"/><path d="M74 20c2-8 8-12 15-12-1 8-7 13-15 12z" fill="#5a9a56"/><rect x="14" y="62" width="76" height="18" rx="6" fill="#e6d8bd"/><path d="M18 80h68v34a12 12 0 0 1-12 12H30a12 12 0 0 1-12-12z" fill="#f7efe0"/><path d="M34 98h36M34 107h22" stroke="#b9a988" stroke-width="4" stroke-linecap="round"/></svg>`,
  };

  /* ---------- pages ---------- */
  const niceDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const oneDec = (x) => (x * 100).toFixed(1) + "%";
  const keys = () => site.products.map((p) => p.key);
  const checked = () => `Checked on ${keys().length} product${keys().length > 1 ? "s" : ""}. This is an early example, not proof of accuracy.`;

  const VN = { new: "Brand name hidden", knows: "Knows the brand" };
  const vills = (key) => ["new", "knows"].filter((v) => runs[key].villages[v]);
  const two = (key) => key ? vills(key).length > 1 : site.villages.length > 1;
  const ADDED = `<span class="added">Added after seeing the results</span>`;
  const HIDDEN = "Residents were told it was an established Indian skincare brand, but not which one.";
  const small = () => innerWidth <= 600;
  const view = (key, v) => ({ ...runs[key], ...runs[key].villages[v] });
  const prod = (key) => site.products.find((p) => p.key === key);
  const link = (key, step, v) => `#/${key}/${step}${v === "knows" ? "/knows" : ""}`;
  const list = (a) => `<ul class="dots">${a.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>`;
  const people = (n) => `${n} resident${n === 1 ? "" : "s"}`;
  const pick = (key, step, v, label) => two(key) ? `<div class="switch" role="group" aria-label="${label}">${vills(key).map((x) =>
    `<a href="${link(key, step, x)}"${x === v ? ' aria-current="true"' : ""}>${VN[x]}</a>`).join("")}</div>` : "";

  function chrome(key, step, v) {
    const r = runs[key];
    savedBar.hidden = !r;
    stepsNav.hidden = !r;
    if (!r) return;
    savedBar.textContent = `Replay of a saved run from ${niceDate(r.villages[v].run.started)}`;
    stepsNav.innerHTML = STEPS.map(([id, label]) => `<a href="${link(key, id, v)}"${id === step ? ' aria-current="step"' : ""}>${label}</a>`).join("");
  }

  function start() {
    chrome(null);
    document.title = "Chaupal: skincare launch test";
    const found = (p) => `<ul class="found">${vills(p.key).map((v) => `<li>${VN[v]}: <b>${esc(p.villages[v].verdict)}</b></li>`).join("")}${two() && !two(p.key) ? "<li>Knows the brand: still running</li>" : ""}</ul>`;
    main.innerHTML = `
      <section class="hero"><h1>Test a product launch on a village of AI shoppers, before you spend on it.</h1>
        <p>${site.residents} invented Indian shoppers see the ad, talk to each other and decide. ${two() ? "One village saw no brand name. A second village saw the Dot & Key name. " : ""}Then we check their objections against what real customers complained about.</p></section>
      <section aria-labelledby="pickh"><h2 class="h2" id="pickh">Choose a product to test</h2>
        <div class="picks">${site.products.map((p) => `<article class="pick">${ART[p.key]}<div>
          <h3>${esc(p.full)}</h3><p class="facts">₹${p.price} for ${esc(p.size)}</p>${found(p)}
          <div class="row"><a class="btn main small" href="#/${p.key}/setup">Test this product</a><a href="#/${p.key}/report">Skip to report</a></div></div></article>`).join("")}</div>
        <p class="sped">This is sped up and uses saved results from ${esc(site.modelName)}. The full version runs new simulations locally.</p></section>
      <section class="video" id="video" hidden><h2 class="h2">Watch the 2-minute walkthrough</h2></section>
      <section class="notes" aria-label="Please note">
        <div><h3>${checked()}</h3><p>Residents are AI-generated, not real customers. Each village was run once and the first result was kept, so small differences may be chance.</p></div>
        <div><h3>The AI may already know ${two() ? "the brand" : "these products"}</h3><p>${two() ? "One village never saw the brand or product names, but the ingredients and price were visible, so the model may have recognised them. In the other village the name was shown." : "Brand and product names were hidden, but the ingredients and price were not, so some answers could come from what the model already knows."}</p></div>
        <div><h3>An older version had a bigger test</h3><p>A previous version, using a different AI model, was tested on 70 past Indian launches. It often ranked hits above flops, but its launch verdicts were right less often than always guessing "launch". Those results do not describe this version.</p></div>
      </section>`;
    if (window.DEMO_VIDEO_URL) {
      const f = document.createElement("iframe");
      f.src = window.DEMO_VIDEO_URL; f.title = "2-minute walkthrough"; f.allowFullscreen = true; f.loading = "lazy";
      $("#video").append(f); $("#video").hidden = false;
    }
  }

  function setup(key, v) {
    const r = view(key, v), p = r.product;
    const chips = (a) => `<ul class="chips">${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    const tally = (f, order) => order.map((x) => [x, r.residents.filter((q) => q.brand[f] === x).length]).filter(([, n]) => n).map(([x, n]) => `${n} ${x}`);
    main.innerHTML = `<div class="page-h"><h1>The launch we tested</h1><p>${v === "knows" ? `${esc(p.full)}, as if it were a new launch, shown with its name to people who know the brand.` : `${esc(p.full)}, as if it were new, with the brand and product names hidden. ${HIDDEN}`} These are the exact inputs of the saved run. They are read-only, because changing them would need a new run.</p></div>
      ${pick(key, "setup", v, "Choose a village")}
      <dl class="form">
        <div class="field s3"><dt>Product, as residents saw it</dt><dd>${esc(r.shownName)}</dd></div>
        <div class="field s3"><dt>Product type</dt><dd>${esc(p.category)}</dd></div>
        <div class="field s2"><dt>Price</dt><dd>₹${p.price}</dd></div>
        <div class="field s2"><dt>Size</dt><dd>${esc(p.size)}</dd></div>
        <div class="field s2"><dt>Price per unit</dt><dd>${esc(p.unit_price.replace("Rs ", "₹"))}</dd></div>
        ${v === "knows" ? `<div class="field"><dt>What residents know about Dot &amp; Key (our assumption)</dt><dd>${chips(tally("level", ["heard of it", "seen its ads", "used before", "prefers a competitor"]).concat(tally("view", ["positive", "neutral", "negative"]).map((x) => x + " view")))}</dd></div>` : ""}
        <div class="field"><dt>Ad message</dt><dd>${esc(p.ad_copy)}</dd></div>
        <div class="field"><dt>Claims</dt><dd>${chips(p.claims)}</dd></div>
        <div class="field"><dt>Key ingredients</dt><dd>${esc(p.ingredients)}</dd></div>
        <div class="field"><dt>Where the ad ran</dt><dd>${chips(p.channels)}</dd></div>
        <div class="field"><dt>Audience</dt><dd>${esc(r.audience)}${two(key) ? " The same 24 people are in both villages." : ""}</dd></div>
      </dl>
      <div class="runbar"><a class="btn main" href="${link(key, "watch", v)}">Run simulation</a>
        <p>Plays the saved ${r.run.days}-day run in about ${REPLAY_SECONDS} seconds. Price, size, ingredients and claims are from the <a href="${esc(r.source.url)}" target="_blank" rel="noopener">official product page</a>, read on ${niceDate(r.source.accessed)}.</p></div>`;
  }

  const brandSplit = (R) => { const b = R.brand, t = b.trust.length; return `${b.never} said they did not know it or had never used it. ${t ? `${t} did not trust it.` : "None said they did not trust it."}`; };

  function sideBySide(key) {
    const r = runs[key], B = r.both, T = B.text, L = B.like, A = r.villages.new.report, K = r.villages.knows.report;
    const pc = (x) => Math.round(x * 100) + "%";
    const col = (v) => { const R = r.villages[v].report; return `<section class="card side"><h2>${VN[v]}</h2>${v === "new" ? `<p class="by">${HIDDEN}</p>` : `<p class="by">Residents saw the Dot &amp; Key name and had some knowledge of it, which we assumed.</p>`}<p class="sv ${R.tone}">${esc(R.verdict)}</p>
        <dl class="kv"><div><dt>Average chance of buying, per week</dt><dd class="num">${oneDec(R.weekly)}</dd></div><div><dt>Decided to buy</dt><dd class="num">${R.bought} of ${r.residents.length}</dd></div><div><dt>Noticed the product</dt><dd class="num">${R.heard} of ${r.residents.length}</dd></div></dl>
        <h3>Top objections</h3><ol class="tops">${R.top.map((o) => `<li><span>${esc(o.title)}</span><span class="num">${o.n}</span></li>`).join("")}</ol></section>`; };
    const themes = (a) => a.length ? `<ul class="pairs">${a.map((t) => `<li><span>${esc(t.title)}</span><span class="num">${t.new} hidden, ${t.knows} knows</span></li>`).join("")}</ul>` : `<p class="txt">None.</p>`;
    return `<div class="page-h"><h1>${esc(T.headline)}</h1><p>${esc(T.overall)}</p></div>
      <section class="card gap0"><h2>What the Dot &amp; Key name changed</h2>
        <p class="lead">Same ${L.n} people, both villages: their average stated chance of buying was ${pc(L.newIntent)} with the name hidden and ${pc(L.knowsIntent)} with it shown. ${L.up} went up, ${L.down} went down and ${L.same} barely moved.</p>
        <p class="warn">Each village ran once, and what residents know about the brand is our assumption. This cannot show whether the Dot &amp; Key name helps or hurts sales.</p>
        <details class="more"${small() ? "" : " open"}><summary>Show the full comparison</summary><div class="wrap"><table class="sig"><thead><tr><th scope="col"></th><th scope="col">${VN.new}</th><th scope="col">${VN.knows}</th></tr></thead><tbody>
          <tr><th scope="row">Same ${L.n} people: stated chance of buying at first sight</th><td class="num">${pc(L.newIntent)}</td><td class="num">${pc(L.knowsIntent)}</td></tr>
          <tr><th scope="row">Whole village: average chance of buying, per week</th><td class="num">${oneDec(A.weekly)}</td><td class="num">${oneDec(K.weekly)}</td></tr>
          <tr><th scope="row">Brand objections, as first counted</th><td class="num">${A.brand.total} of ${A.heard}</td><td class="num">${K.brand.total} of ${K.heard}</td></tr>
          <tr><th scope="row">Did not know it or never used it ${ADDED}</th><td class="num">${A.brand.never}</td><td class="num">${K.brand.never}</td></tr>
          <tr><th scope="row">Did not trust it ${ADDED}</th><td class="num">${A.brand.trust.length}</td><td class="num">${K.brand.trust.length}</td></tr></tbody></table></div>
        <p class="txt">${K.brand.trust.length ? `The ${K.brand.trust.length} who did not trust Dot &amp; Key were mostly repeating views we had given them, so this is not a finding about the real brand. They said: ${K.brand.trust.map((w) => `“${esc(w.text)}” (${esc(w.name)})`).join("; ")}.` : ""} ${B.buying === "close" ? "By the rule we set before the runs, the difference in buying is too close to call." : `By the rule we set before the runs, the chance of buying was ${B.buying === "down" ? "lower" : "higher"} when the name was shown. Only ${L.n} of the same people reacted in both villages, so this can still be chance.`}</p></details></section>
      <div class="cols acts"><section class="card"><h2>When people do not know the brand</h2><p class="by">Our suggestions</p>${list(T.newActions)}</section><section class="card"><h2>When people know the brand</h2><p class="by">Our suggestions</p>${list(T.knowsActions)}</section></div>
      <div class="cols">${vills(key).map(col).join("")}</div>
      <details class="more card gap"${small() ? "" : " open"}><summary>Problems in both villages, and in only one</summary><div class="cols in"><div><h3>In both villages</h3><p class="by">Likely about the product, price or message</p>${themes(B.inBoth)}</div>
        <div><h3>Only when the name was hidden</h3><p class="by">Could be awareness or trust, or just chance</p>${themes(B.onlyNew)}${B.onlyKnows.length ? `<h3 class="sp">Only when people knew the brand</h3>${themes(B.onlyKnows)}` : ""}</div></div>
      <p class="hint">A problem counts for a village when at least 2 residents raised it. Who happened to see the ad also differed between the two runs. The AI may already know the brand.</p></details>
      <h2 class="sub" id="detail">Details for each village</h2>`;
  }

  function report(key, v) {
    const r = view(key, v), R = r.report, X = R.cross, pl = (n, w) => `${n} ${w}`;
    const meter = (n) => Math.round((100 * n) / R.heard);
    const row = (o, l) => `<tr><th scope="row">${l}</th><td class="num"><b>${R.final[o]}</b></td><td class="num">${X[o].bought}</td><td class="num">${X[o].refused}</td><td class="num">${X[o].open}</td></tr>`;
    main.innerHTML = `${two(key) ? sideBySide(key) + pick(key, "report", v, "Choose a village") : ""}<section class="verdict"><div><p class="lab">Verdict for the ${esc(r.product.short)}, ${VN[v].toLowerCase()}</p>
        ${two(key) ? `<p class="big ${R.tone}">${esc(R.verdict)}</p>` : `<h1 class="big ${R.tone}">${esc(R.verdict)}</h1>`}<p>${esc(R.plain)}</p>${v === "new" ? `<p>${HIDDEN}</p>` : ""}${!two(key) && two() ? "<p>The village that knows the brand is still running for this product. It will be added when it finishes.</p>" : ""}<p class="missbox"><b>Biggest miss:</b> ${esc(r.miss[v])}</p></div>
        <dl class="kv"><div><dt>Residents who noticed it</dt><dd class="num">${R.heard} of ${r.residents.length}</dd></div><div><dt>Ended interested</dt><dd class="num">${R.final.yes}</dd></div>
          <div><dt>Decided to buy</dt><dd class="num">${R.bought}</dd></div><div><dt>Decided not to buy</dt><dd class="num">${R.refused}</dd></div></dl></section>
      <details class="more card gap0"${small() ? "" : " open"}><summary>How “interested” and “decided” fit together</summary>
        <p class="txt">“Ended interested” is what residents last said: a 40% or higher chance of buying. “Decided” is what they then did. Residents with little interest drop out. For the rest, the program weighs need, price, budget and family, then makes a random draw. So people can like a product and still not buy it.</p>
        <div class="wrap"><table class="sig tight"><thead><tr><th scope="col">What they last said</th><th scope="col">People</th><th scope="col">Bought</th><th scope="col">Did not buy</th><th scope="col">Undecided</th></tr></thead><tbody>${row("yes", "Interested")}${row("maybe", "Unsure")}${row("no", "Not interested")}</tbody></table></div><p>${ADDED}</p></details>
      <div class="cols">
        <section class="card"><h2>Top 3 objections</h2><ol class="objs">${R.top.map((o) => `<li><div class="t"><span>${esc(o.title)}</span><span class="num">${o.n} of ${R.heard} residents</span></div>
          <div class="meter"><i style="width:${meter(o.n)}%"></i></div><q>“${esc(o.example.text)}”</q> <span class="by">${esc(o.example.name)}, ${o.example.age}</span>${o.id === "brand" ? `<p class="by">${brandSplit(R)} ${ADDED}</p>` : ""}${o.note ? `<p class="by">${esc(o.note)}</p>` : ""}</li>`).join("")}</ol></section>
        <section class="card"><h2>Who ended interested</h2><ul class="dots">${R.interested.map((p) => `<li><b>${esc(p.name)}, ${p.age}</b>, ${esc(p.city)}, ${esc(p.skin)} skin${p.bought ? ". Decided to buy" : ""}</li>`).join("")}</ul></section>
        <section class="card wide"><h2>Claims residents doubted</h2>${R.claims.length ? `<ul class="claims">${R.claims.map((c) => `<li><div class="t"><b>${esc(c.claim)}</b><span class="num">${people(c.residents.length)}</span></div><p class="src">${c.residents.map((w) => `“${esc(w.text)}” (${esc(w.name)})`).join("; ")}</p></li>`).join("")}</ul>` : "<p class='txt'>None.</p>"}<p class="txt">Only doubts that residents listed themselves are shown. ${ADDED}</p></section>
        <section class="card wide ai"><h2>AI suggestions</h2><p class="by">Written by the AI from this one run. Ideas to test, not findings.</p><h3>Ad message</h3><p class="ad">${esc(R.ad)}</p><p class="warn">${esc(R.caution)} ${ADDED}</p><h3 class="sp">Changes to consider</h3>${list(R.changes)}</section>
      </div>
      <div class="row cta"><a class="btn main" href="${link(key, "compare", v)}">Check against real customers</a><a class="btn" href="${link(key, "watch", v)}">Replay</a></div>
      <p class="hint">Verdicts and counts come from fixed rules.${two(key) ? " The summary and suggestions at the top were written by us from the saved numbers." : ""} Residents are AI-generated, not real customers.</p>`;
  }

  function compare(key, v) {
    const r = runs[key], S = r.signals, ks = Object.keys(S.products), vs = vills(key), T2 = two(key);
    const got = (x, t) => r.villages[x].raised[t] || [];
    const hit = (c, x) => got(x, c.id).length >= 2;
    const score = (x) => { const m = r.complaints.filter((c) => hit(c, x)); return { n: m.length, named: m.filter((c) => c.named).length }; };
    const badge = (kind, text) => `<span class="badge ${kind}">${text}</span>`;
    const mark = (e) => esc(e).replace(/\[\[(.+?)\]\]/g, "<mark>$1</mark>");
    const said = (t, x) => { const w = got(x, t); return `<div class="said"><p class="who-l">${VN[x]}</p>${w.length ? `<q>“${esc(w[0].text)}”</q><p class="src">${esc(w[0].name)}, ${w[0].age}${w.length > 1 ? `, and ${people(w.length - 1).replace("resident", "other resident")}` : ". Only 1 resident, so it is not a match"}</p>` : `<p class="src">Nobody raised this.</p>`}</div>`; };
    const stars = (n) => `<span role="img" aria-label="${n} out of 5 stars">${"★".repeat(n)}${"☆".repeat(5 - n)}</span>`;
    const real = (c) => { const q = c.quote; return `<div class="real"><p class="who-l">A real customer</p>${q.excerpt ? `<q>“${mark(q.excerpt)}”</q>` : `<p class="noq">${esc(q.no_quote)}</p>`}
        <p class="src">${q.site}, ${stars(q.stars)}, ${niceDate(q.date)}. <a href="${esc(q.url)}" target="_blank" rel="noopener">Open the review page</a></p><p class="src">${esc(q.find)}</p></div>`; };
    const open = small() ? "" : " open";
    const item = (c, i) => { const any = vs.some((x) => hit(c, x)), all = vs.every((x) => hit(c, x));
      return `<li style="animation-delay:${(i * 0.1).toFixed(1)}s" data-id="${c.id}"><div class="ch"><h3>${esc(c.title)}</h3>${all ? badge("matched", T2 ? "Matched in both" : "Matched") : any ? badge("matched", `Matched: ${VN[vs.find((x) => hit(c, x))].toLowerCase()} only`) : badge("missed", "Missed")}</div>
        <p class="src cnt">${c.n} of the ${r.check.lowStar} low-star reviews we read mention this.</p>
        <details class="ev"${open}><summary>Show the evidence</summary><div class="qs"><div class="sayers">${vs.map((x) => said(c.id, x)).join("")}</div>${real(c)}</div>
        <p class="why"><b>${any ? "Why they match:" : "Why it was missed:"}</b> ${esc(c.why)}</p>${c.named ? `<p class="src">Residents' instructions mentioned this topic: “${esc(c.named)}”. ${any ? "So this match is weaker evidence." : "Even so, the village missed it."} ${ADDED}</p>` : ""}</details></li>`; };
    const extra = (t) => `<li data-id="${t.id}"><div class="ch"><h3>${esc(t.title)}</h3>${badge("extra", esc(t.badge))}</div><details class="ev"${open}><summary>Show what they said</summary><div class="sayers two">${vs.map((x) => said(t.id, x)).join("")}</div>${t.id === "brand" ? vs.map((x) => `<p class="src"><b>${VN[x]}:</b> ${r.villages[x].report.brand.total} in the original count. ${brandSplit(r.villages[x].report)}</p>`).join("") + ADDED : ""}${t.note ? `<p class="src">${esc(t.note)}</p>` : ""}</details></li>`;
    const order = [...r.complaints].sort((a, b) => b.n - a.n);
    const o = keys().find((x) => x !== key);
    const word = (s) => s.n === 0 ? "" : s.named === s.n ? (s.n === 1 ? "That topic was" : `All ${s.n} topics were`) + " named in the residents' instructions" : `${s.named} of those topics were named in the residents' instructions`;
    main.innerHTML = `<div class="page-h"><h1>Did the village sound like real customers?</h1></div>
      <div class="scores">${vs.map((x) => { const s = score(x); return `<div class="score"><p class="who-l">${VN[x]}</p><p class="sc"><b class="num">${s.n} of ${r.complaints.length}</b> common complaints matched</p><p class="src">${word(s)}. ${s.n ? "This is weaker evidence than raising them unprompted." : ""}</p></div>`; }).join("")}</div>
      ${vs.map((x) => `<p class="missbox"><b>Biggest miss${T2 ? `, ${VN[x].toLowerCase()}` : ""}:</b> ${esc(r.miss[x])}</p>`).join("")}
      <p class="txt2 top">Ordered by how many of the reviews we read mention each complaint.</p>
      <ul class="cmp">${order.map(item).join("")}</ul>
      <h2 class="sub">Extra objections</h2><p class="txt2">Raised by at least 2 residents${T2 ? " in a village" : ""}, but not on our list of common complaints.</p>
      <ul class="cmp">${r.extras.map(extra).join("")}</ul>
      <details class="more card gap"${open}><summary>How we checked</summary><p class="txt">We read ${r.check.lowStar} low-star reviews and wrote down the complaints and the matching rules before running anything, then did not change them. ${T2 ? "Both villages use the same list and rules. " : ""}A match needs at least 2 residents, and only objections residents listed themselves count. ${esc(r.check.sampleNote)} ${esc(r.check.note.replace("S4", "the sun protection complaint"))}</p>
        <p class="txt">Review quotes are short, exact excerpts, checked on the review pages on ${niceDate(r.check.date)}. Spelling is the customer's own. The shops have no direct link to one review, so we say how to find each.</p>
        <p class="txt">The residents' instructions asked them to consider price, ingredients, skin type, texture, white cast, claims and what they already use. They only saw an ad, while reviewers had used the product. We read only low-star reviews, and most real reviews of both products are positive.</p></details>
      ${ks.length > 1 ? `<details class="more card gap"${open}><summary>Which product is stronger?</summary><div class="wrap"><table class="sig"><thead><tr><th scope="col">Public signals, ${niceDate(S.date)}</th>${ks.map((k) => `<th scope="col">${esc(S.products[k].short)}</th>`).join("")}</tr></thead><tbody>
        <tr><th scope="row">Nykaa ratings</th>${ks.map((k) => `<td class="num">${S.products[k].nykaa_ratings.toLocaleString("en-IN")} (average ${S.products[k].nykaa_rating})</td>`).join("")}</tr>
        <tr><th scope="row">Purplle ratings</th>${ks.map((k) => `<td class="num">${S.products[k].purplle_ratings.toLocaleString("en-IN")} (average ${S.products[k].purplle_rating.toFixed(1)})</td>`).join("")}</tr>
        ${["new", "knows"].filter((x) => ks.some((k) => S.products[k][x])).map((x) => `<tr><th scope="row">${VN[x]}: average chance of buying, per week</th>${ks.map((k) => `<td class="num">${S.products[k][x] ? oneDec(S.products[k][x].weekly) : "Still running"}</td>`).join("")}</tr><tr><th scope="row">${VN[x]}: decided to buy</th>${ks.map((k) => `<td class="num">${S.products[k][x] ? `${S.products[k][x].bought} of ${r.residents.length}` : "Still running"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
        <p class="txt">${esc(S.conclusion)}</p></details>` : ""}
      <div class="row cta"><a class="btn main" href="${o ? `#/${o}/setup` : link(key, "watch", v)}">${o ? `Test the ${esc(prod(o).noun)}` : "Replay"}</a>
        ${o ? `<a class="btn" href="${link(key, "watch", v)}">Replay this one</a>` : ""}<a class="btn" href="#/">Back to start</a></div>
      <p class="hint">${checked()}</p>`;
  }

  /* ---------- the village ---------- */
  const ICON = {
    mandir: "M21 3v5M10 30V18l11-11 11 11v12zM17 30v-7h8v7", school: "M5 30V15l16-9 16 9v15zM17 30v-8h8v8M10 19h4M28 19h4", college: "M3 13l18-8 18 8-18 8zM10 17v9c6 5 16 5 22 0v-9",
    coworking: "M8 7h26v16H8zM3 29h36", office: "M11 30V4h20v26M16 10h3M23 10h3M16 16h3M23 16h3M16 22h3M23 22h3", clinic: "M6 30V10h30v20zM21 14v10M16 19h10", bank: "M4 13L21 4l17 9zM8 14v13M17 14v13M25 14v13M34 14v13M4 30h34",
    park: "M14 30V18M14 20a8 8 0 1 1 0-14 8 8 0 0 1 0 14M31 30v-9M31 22a5 5 0 1 1 0-10 5 5 0 0 1 0 10", chai_tapri: "M9 12h20v9a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8zM29 15h5v7h-5M15 8V4M22 8V4", dhaba: "M5 17h32c0 8-7 13-16 13S5 25 5 17zM15 12V6M22 12V4M28 12V7",
    gym: "M12 17h18M7 10v14M12 7v20M30 7v20M35 10v14", kirana: "M6 14l3-9h24l3 9M8 14v16h26V14M6 14h30M14 30V20h8v10", bus_stand: "M6 8h30v17H6zM6 16h30M12 29v-4M30 29v-4", market: "M4 14l4-9h26l4 9zM8 14v16M34 14v16M4 14h34M14 24h14", home: "M5 17L21 4l16 13M10 14v16h22V14M17 30v-9h8v9",
  };
  const COLOR = { park: "#2a4a35", mandir: "#54402a", chai_tapri: "#5a4227", dhaba: "#5a4227", market: "#443a5e", kirana: "#443a5e", homes: "#3d352b", bus_stand: "#3b3c42" };
  // x, y, w, h in % of the map
  const WIDE = { mandir: [1, 2, 17, 21], school: [20, 2, 18, 21], college: [40, 2, 19, 21], coworking: [61, 2, 18, 21], office: [81, 2, 18, 21],
    clinic: [1, 27, 14, 20], bank: [17, 27, 15, 20], park: [34, 27, 24, 20], chai_tapri: [60, 27, 24, 20], dhaba: [86, 27, 13, 20],
    gym: [1, 51, 15, 18], kirana: [18, 51, 20, 18], bus_stand: [40, 51, 25, 18], market: [67, 51, 32, 18], homes: [1, 73, 98, 25] };
  const TALL = { mandir: [1.5, .8, 48, 13.4], office: [50.5, .8, 48, 13.4], chai_tapri: [1.5, 15.1, 64, 13.4], gym: [67.5, 15.1, 31, 13.4],
    dhaba: [1.5, 29.4, 31, 13.4], park: [34.5, 29.4, 64, 13.4], college: [1.5, 43.7, 31, 13.4], school: [34.5, 43.7, 31, 13.4], clinic: [67.5, 43.7, 31, 13.4],
    bank: [1.5, 58, 31, 13.4], kirana: [34.5, 58, 31, 13.4], coworking: [67.5, 58, 31, 13.4], bus_stand: [1.5, 72.6, 31, 7.8], market: [34.5, 72.6, 64, 7.8], homes: [1.5, 80.8, 97, 18.6] };
  const initials = (n) => n.split(" ").map((w) => w[0]).join("");
  const zone = (loc) => (loc && loc.startsWith("home_") ? "homes" : loc);

  class Player {
    constructor(key, v) {
      this.r = view(key, v); this.key = key; this.v = v; this.by = Object.fromEntries(this.r.residents.map((p) => [p.id, p]));
      const W = { tick: 0.8, bubble: 1.7, talk: 0.4, state: 0.2 };
      let t = 0;
      this.steps = this.r.steps.map((s) => { const d = s.t === "tick" ? W.tick : s.bubble ? W.bubble : s.t === "state" ? W.state : W.talk; const o = { s, at: t, d }; t += d; return o; });
      const k = REPLAY_SECONDS / t;
      this.steps.forEach((o) => { o.at *= k; o.d *= k; });
      this.speed = 1; this.playing = true; this.time = 0; this.i = 0; this.dead = false;
      this.render(); this.reset();
      this.last = performance.now();
      this.raf = requestAnimationFrame((n) => this.loop(n));
      this.onSize = () => this.layout(); addEventListener("resize", this.onSize);
    }
    destroy() { this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.endTimer); removeEventListener("resize", this.onSize); }
    render() {
      main.innerHTML = `${pick(this.key, "watch", this.v, "Choose a village")}<div class="watch"><section aria-label="Village replay">
        <div class="clock"><h1 id="clock">Day 1</h1><a class="btn small" href="${link(this.key, "report", this.v)}">Skip to report</a></div>
        <div class="bar" aria-hidden="true"><i id="bar"></i></div>
        <div class="counts" id="counts">${[["yes", "Interested"], ["maybe", "Unsure"], ["no", "Not interested"], ["none", "Not reached yet"]].map(([k, l]) => `<div class="${k}"><b class="num" data-c="${k}">0</b><span>${l}</span></div>`).join("")}</div>
        <div class="map" id="map"></div>
        <div class="ctl"><button class="btn small" id="pause">Pause</button><button class="btn small" id="speed" aria-pressed="false">2x speed</button><button class="btn small" id="again">Restart</button></div>
        <details class="more roster"><summary>All 24 residents</summary><div class="rgrid" id="roster"></div></details><p class="hint">Select any resident to see who they are and why they reacted that way. ✓ decided to buy, ✕ decided not to. Colours show how likely they said they were to buy.</p></section>
        <aside class="feed" aria-label="What happened"><h2>What happened, newest first</h2><ol id="feed" tabindex="0"></ol></aside></div>
        <p class="hint">${esc(this.r.bubbleNote)}</p>`;
      this.map = $("#map"); this.feed = $("#feed");
      this.who = {};
      this.r.residents.forEach((p) => {
        const b = document.createElement("button"); b.className = "who"; b.dataset.id = p.id; b.textContent = initials(p.name);
        b.onclick = () => this.open(p.id); this.who[p.id] = b;
        const c = document.createElement("button"); c.className = "rb"; c.dataset.r = p.id; c.onclick = () => this.open(p.id); $("#roster").append(c);
      });
      $("#pause").onclick = () => this.toggle();
      $("#speed").onclick = () => { this.speed = this.speed === 1 ? 2 : 1; $("#speed").setAttribute("aria-pressed", this.speed === 2); };
      $("#again").onclick = () => { this.reset(); this.setPlaying(true); };
    }
    reset() {
      clearTimeout(this.endTimer); this.time = 0; this.i = 0; this.ended = false;
      this.mind = {}; this.r.residents.forEach((p) => (this.mind[p.id] = { op: null, log: [], dec: null }));
      this.pos = {}; this.feed.innerHTML = ""; this.live = null;
      this.layout(); Object.keys(this.who).forEach((id) => this.paint(id)); this.count();
    }
    setPlaying(v) { this.playing = v; const b = $("#pause"); if (b) b.textContent = v ? "Pause" : "Play"; }
    toggle() { if (this.ended) { this.reset(); this.setPlaying(true); } else this.setPlaying(!this.playing); }
    loop(now) {
      if (this.dead) return;
      const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
      if (this.playing && !this.ended) {
        this.time += dt * this.speed;
        while (this.i < this.steps.length && this.steps[this.i].at <= this.time) this.apply(this.steps[this.i++]);
        $("#bar").style.width = Math.min(100, (100 * this.time) / REPLAY_SECONDS) + "%";
        if (this.time >= REPLAY_SECONDS) {
          this.ended = true; this.clearLive(); $("#pause").textContent = "Play again";
          this.endTimer = setTimeout(() => { if (!this.dead && !dialog.open) location.hash = link(this.key, "report", this.v); }, 1400);
        }
      }
      this.raf = requestAnimationFrame((n) => this.loop(n));
    }
    layout() {
      const L = this.map.clientWidth < 720 ? TALL : WIDE; this.map.style.height = L === TALL ? "700px" : "";
      this.map.querySelectorAll(".plot,.road").forEach((e) => e.remove());
      const add = (c, st, html = "") => { const d = document.createElement("div"); d.className = c; Object.assign(d.style, st); d.innerHTML = html; this.map.prepend(d); };
      const names = this.r.places;
      Object.entries(L).forEach(([k, [x, y, w, h]]) => add("plot", { left: x + "%", top: y + "%", width: w + "%", height: h + "%", background: COLOR[k] || "#2c3a4e" },
        `<span>${esc(k === "homes" ? "Homes" : names[k])}</span><svg viewBox="0 0 42 34" fill="none" stroke="#f4efe6" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${ICON[k === "homes" ? "home" : k]}"/></svg>`));
      (L === WIDE ? [23.9, 47.9, 69.9] : [71.7]).forEach((y) => add("road h", { top: y + "%" }));
      Object.values(this.who).forEach((b) => { if (!b.parentNode) this.map.append(b); });
      this.L = L; this.place();
    }
    place() {
      const W = this.map.clientWidth, H = this.map.clientHeight, size = 34, groups = {};
      this.r.residents.forEach((p) => { const z = zone(this.pos[p.id]) || "homes"; (groups[z] = groups[z] || []).push(p.id); });
      this.xy = {};
      Object.entries(groups).forEach(([z, ids]) => {
        const [x, y, w, h] = this.L[z], px = (x * W) / 100 + 7, py = (y * H) / 100 + (this.L === TALL ? 19 : 25), pw = (w * W) / 100 - 14, ph = (h * H) / 100 - (this.L === TALL ? 19 : 30);
        const rows = Math.max(1, Math.min(Math.floor((ph + 4) / (size + 4)), Math.ceil(ids.length / Math.max(1, Math.floor((pw + 5) / (size + 5))))));
        const per = Math.ceil(ids.length / rows), gap = per > 1 ? Math.min(size + 8, (pw - size) / (per - 1)) : 0;
        ids.forEach((id, n) => { this.xy[id] = [px + (n % per) * gap, py + Math.floor(n / per) * (size + 4)]; });
      });
      Object.entries(this.who).forEach(([id, b]) => (b.style.transform = `translate(${this.xy[id][0]}px,${this.xy[id][1]}px)`));
    }
    paint(id) {
      const m = this.mind[id], b = this.who[id], p = this.by[id];
      b.className = "who " + (m.op || "");
      b.innerHTML = esc(initials(p.name)) + (m.dec ? `<i aria-hidden="true">${m.dec === "buy" ? "✓" : "✕"}</i>` : "");
      const c = $(`[data-r="${id}"]`); if (c) { c.className = "rb " + (m.op || ""); c.textContent = p.name; }
      b.setAttribute("aria-label", `${p.name}, ${p.age}: ${m.op ? OP[m.op] : "has not heard about it yet"}${m.dec ? (m.dec === "buy" ? ", decided to buy" : ", decided not to buy") : ""}`);
    }
    count() {
      const c = { yes: 0, maybe: 0, no: 0, none: 0 };
      Object.values(this.mind).forEach((m) => c[m.op || "none"]++);
      Object.entries(c).forEach(([k, n]) => ($(`[data-c="${k}"]`).textContent = n));
    }
    clearLive() { this.map.querySelectorAll(".bub,.links").forEach((e) => e.remove()); Object.values(this.who).forEach((b) => b.classList.remove("live")); }
    log(html, cls = "") { const li = document.createElement("li"); li.className = cls; li.innerHTML = html; this.feed.prepend(li); }
    bubble(ids, html, op) {
      const size = 34, W = this.map.clientWidth;
      const b = document.createElement("div"); b.className = "bub " + (op || ""); b.innerHTML = html; this.map.append(b);
      const [x, y] = this.xy[ids[0]], bw = b.offsetWidth, bh = b.offsetHeight;
      b.style.left = Math.max(8, Math.min(W - bw - 8, x + size / 2 - bw / 2)) + "px";
      const low = Math.max(...ids.map((i) => this.xy[i][1])), high = Math.min(...ids.map((i) => this.xy[i][1]));
      b.style.top = (high - bh - 10 > 6 ? high - bh - 10 : Math.min(this.map.clientHeight - bh - 6, low + size + 10)) + "px";
    }
    links(from, to) {
      const h = 17;
      this.map.insertAdjacentHTML("beforeend", `<svg class="links" aria-hidden="true">${to.map((t) => `<line x1="${this.xy[from][0] + h}" y1="${this.xy[from][1] + h}" x2="${this.xy[t][0] + h}" y2="${this.xy[t][1] + h}"/>`).join("")}</svg>`);
    }
    tag(id) { const op = this.mind[id].op; return op ? `<span class="tag ${op}">${OP[op]}</span>` : ""; }
    apply({ s }) {
      const name = (id) => esc(this.by[id].name), first = (id) => esc(this.by[id].name.split(" ")[0]);
      if (s.t !== "state") this.clearLive();
      const live = (...ids) => ids.forEach((i) => this.who[i].classList.add("live"));
      if (s.t === "tick") {
        this.pos = s.pos; this.map.dataset.slot = s.slot; this.place();
        $("#clock").innerHTML = `Day ${s.day} <span>of ${this.r.run.days}, ${s.slot}</span>`;
        this.log(`Day ${s.day}, ${s.slot}`, "day"); return;
      }
      if (s.t === "reaction") {
        const m = this.mind[s.who]; m.op = s.op; m.log.push(s); this.paint(s.who); live(s.who);
        const via = s.from ? `got a message from ${name(s.from)}` : `saw the ad: ${esc(s.via)}`;
        this.log(`<b>${name(s.who)}</b> ${via}<q>“${esc(s.quote)}”</q><span class="meta">Thought: ${esc(s.thought)}</span><br>${this.tag(s.who)}`);
        if (s.bubble) this.bubble([s.who], `<b>${first(s.who)}, ${this.by[s.who].age}</b>${esc(s.quote)}`, s.op);
      } else if (s.t === "conversation") {
        s.people.forEach((id) => { if (s.ops[id]) { this.mind[id].op = s.ops[id]; } this.mind[id].log.push(s); this.paint(id); });
        live(...s.people); this.links(s.people[0], [s.people[1]]);
        this.log(`<b>${name(s.people[0])}</b> and <b>${name(s.people[1])}</b> talked: ${esc(s.place)}${s.lines.map((l) => `<q><b>${first(l.who)}:</b> ${esc(l.text)}</q>`).join("")}<span class="meta">Afterwards: ${s.people.map((i) => `<span class="aft">${first(i)} ${this.tag(i)}</span>`).join("")}</span>`);
        if (s.bubble) this.bubble(s.people, s.lines.slice(0, 2).map((l) => `<b>${first(l.who)}</b>${esc(l.text)}`).join(""));
      } else if (s.t === "forward") {
        live(s.who); this.links(s.who, s.to); this.mind[s.who].log.push(s);
        this.log(`<b>${name(s.who)}</b> messaged ${s.to.map(name).join(", ")} about it<q>“${esc(s.text)}”</q>`);
      } else if (s.t === "again") {
        live(s.who); this.log(`<b>${name(s.who)}</b> saw the ad again and remembered it`);
      } else if (s.t === "state") {
        const m = this.mind[s.who]; m.log.push(s);
        if (s.state === "purchased") m.dec = "buy"; else if (s.state === "rejected") m.dec = "no";
        this.paint(s.who); this.log(`<b>${name(s.who)}</b>: ${esc(s.text)}`);
      }
      this.count();
    }
    open(id) {
      const resume = this.playing && !this.ended; this.setPlaying(false); clearTimeout(this.endTimer);
      const p = this.by[id], m = this.mind[id];
      const seen = m.log.map((s) => {
        if (s.t === "reaction") return `<h3>Day ${s.day}: ${s.from ? "heard from " + esc(this.by[s.from].name) : esc(s.via)}</h3><q>“${esc(s.quote)}”</q><p><b>Thought:</b> ${esc(s.thought)}</p>${s.objections.length ? `<p><b>Objections:</b> ${s.objections.map(esc).join("; ")}</p>` : ""}`;
        if (s.t === "conversation") return `<h3>Day ${s.day}: talked to ${esc(this.by[s.people.find((x) => x !== id)].name)}</h3>${s.lines.filter((l) => l.who === id).map((l) => `<q>“${esc(l.text)}”</q>`).join("")}${s.objs[id] ? `<p><b>Objection:</b> ${esc(s.objs[id])}</p>` : ""}`;
        if (s.t === "forward") return `<h3>Day ${s.day}: told ${s.to.map((t) => esc(this.by[t].name)).join(", ")}</h3>`;
        return `<h3>Day ${s.day}</h3><p>${esc(s.text)}</p>`;
      }).join("");
      dialog.innerHTML = `<button class="x" aria-label="Close">✕</button><h2 id="personName">${esc(p.name)}, ${p.age}</h2><p class="lead">${esc(p.job)}, ${esc(p.city)}. ${m.op ? this.tag(id) : ""}</p>
        <dl><dt>Skin</dt><dd>${esc(p.skin)}, ${esc(p.tone)} tone</dd><dt>Concern</dt><dd>${esc(p.concerns)}</dd><dt>Uses now</dt><dd>${esc(p.uses)}</dd><dt>Spends</dt><dd>about ₹${p.spend} a month, from ${esc(p.shops)}</dd><dt>Creators</dt><dd>${esc(p.creators)}</dd>${this.v === "knows" ? `<dt>Dot &amp; Key</dt><dd>${esc(p.brand.fact)}</dd>` : ""}</dl>
        ${seen || "<h3>So far</h3><p>Has not heard about the product yet at this point in the replay.</p>"}<p class="hint">Invented person. AI-generated reactions.${this.v === "knows" ? " What they know about the brand is our assumption." : ""}</p>`;
      dialog.querySelector(".x").onclick = () => dialog.close();
      dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
      dialog.onclose = () => { if (this.dead) return; if (resume) this.setPlaying(true); else if (this.ended) $("#pause").textContent = "Play again"; };
      dialog.showModal();
    }
  }

  /* ---------- routing ---------- */
  function route() {
    if (player) { player.destroy(); player = null; }
    if (dialog.open) dialog.close();
    const [key, step, vill] = location.hash.replace(/^#\/?/, "").split("/");
    const at = [key, step].join("/"), same = at === lastAt && step !== "watch"; lastAt = at;
    const go = () => {
      if (!runs[key]) start();
      else {
        const s = STEPS.some(([x]) => x === step) ? step : "setup";
        const v = vills(key).includes(vill) ? vill : "new";
        chrome(key, s, v); document.title = `${STEPS.find(([x]) => x === s)[1]}: ${runs[key].product.short} | Chaupal`;
        if (s === "watch") player = new Player(key, v); else ({ setup, report, compare })[s](key, v);
      }
      if (same) { const c = $(".switch [aria-current]"); if (c) c.focus({ preventScroll: true }); return; }   // switching village keeps your place
      scrollTo({ top: 0, behavior: "instant" });
      if (location.hash) main.focus({ preventScroll: true });
    };
    if (document.startViewTransition && !calm.matches && main.dataset.ready) document.startViewTransition(go); else go();
    main.dataset.ready = "1";
  }

  async function boot() {
    try {
      const get = (f) => fetch(f).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
      site = await get("data/site.json");
      await Promise.all(site.products.map(async (p) => { runs[p.key] = await get(`data/${p.key}.json`); }));
    } catch (e) { main.innerHTML = "<p class='loading'>The saved results did not load. Please refresh the page.</p>"; return; }
    $("#foot").innerHTML = `<div><p>Independent demo by Kushal Mundra. Not affiliated with or endorsed by Dot &amp; Key.</p><p>Residents are AI-generated, not real customers. ${checked()}</p></div>`;
    addEventListener("hashchange", route); route();
    window.__player = () => player;   // used by the automated checks
  }
  boot();
})();
