function pricing(s, tr) {
  const field = (f) => {
    const rate = f.key.endsWith("_rate");
    return `<label class="l-field"><span>${f.label[tr]}</span><span class="l-input"><input name="${f.key}" inputmode="decimal" maxlength="24" autocomplete="off" spellcheck="false" value="${f.value}" aria-describedby="price-error"><span>${rate ? "%" : "₺"}</span></span></label>`;
  };
  return `<form class="l-pricing l-split" novalidate>
 <div class="l-fields">
 ${s.fields.slice(0, 6).map(field).join("")}
 <div class="l-discount">${field(s.fields[6])}<input type="range" id="discount" min="0" max="100" step="1" value="0" aria-label="${s.fields[6].label[tr]} (%)"></div>
 <details><summary>${s.more[tr]}</summary><div class="l-fields">${s.fields.slice(7).map(field).join("")}</div></details>
 <p id="price-error" role="alert" hidden>${s.invalid[tr]}</p>
 </div>
 <div class="l-results">
 <div aria-live="polite" aria-atomic="true"><div id="outcome" data-result="${s.result[tr]}" data-even="${s.even[tr]}" data-loss="${s.loss[tr]}">${s.result[tr]}</div>
 <output id="profit"></output>
 <dl class="l-ratios"><div><dt>${s.margin[tr]}</dt><dd id="margin" data-empty="${s.undefined[tr]}"></dd></div><div><dt>${s.breakEven[tr]}</dt><dd id="break-even" data-empty="${s.impossible[tr]}"></dd></div></dl></div>
 <div class="l-bar" aria-hidden="true">${s.groups.map(() => "<i></i>").join("")}</div>
 <dl class="l-lines">${s.groups.map((g) => `<div><dt>${g[tr]}</dt><dd></dd></div>`).join("")}</dl>
 <dl class="l-sums"><div><dt>${s.revenue[tr]}</dt><dd id="revenue"></dd></div><div><dt>${s.expenses[tr]}</dt><dd id="expenses"></dd></div></dl>
 </div></form>`;
}
function operations(s, tr, c) {
  return `<div class="l-warehouse l-split" data-stock="${s.initial}" data-units="${s.quantity}" data-return="${s.returnQty}">
 <div class="l-action">
 <ol class="l-stages">${s.steps.map((step) => `<li>${step[tr]}</li>`).join("")}</ol>
 <div aria-live="polite" class="l-stories">${Object.entries(s.states)
   .map(
     ([key, state]) =>
       `<div data-state="${key}" data-stage="${state.stage}" ${key === "start" ? "" : "hidden"}><h3>${state.title[tr]}</h3>${
         key === "closed"
           ? `<p data-restocked="${state.body[tr]}" data-unsellable="${state.unsellableBody[tr]}"></p>`
           : `<p>${state.body[tr]}</p>`
       }</div>`,
   )
   .join("")}</div>
 <div class="l-actions">${Object.entries(s.actions)
   .map(
     ([key, label]) =>
       `<button data-move="${key}" ${key === "imported" ? "" : "hidden"}>${label[tr]}</button>`,
   )
   .join("")}<button data-move="start" hidden>${c.again[tr]}</button></div>
 </div>
 <div class="l-inventory"><div class="l-code"><b>${s.item[tr]}</b><small>${s.sku} / ${s.ref}</small></div>
 <div class="l-shelf" aria-hidden="true">${Array.from({ length: s.initial }, () => '<i><svg viewBox="0 0 40 42"><path d="M2 10 20 1 38 10V31L20 41 2 31Z" fill="currentColor"/><path d="M2 10 20 19 38 10 20 1Z" fill="white" opacity=".26"/><path d="M20 19 38 10V31L20 41Z" fill="#15265c" opacity=".2"/><path d="M2 10 20 19 38 10M20 19V41" stroke="var(--bg)" fill="none" stroke-width="1.4"/><path d="m9 6.5 18 9v7l4-2v-7l-18-9Z" fill="var(--bg)" opacity=".85"/></svg></i>').join("")}</div>
 <dl class="l-counts" aria-live="polite" aria-atomic="true">${[
   ["stock", "onHand"],
   ["reserved", "reserved"],
   ["available", "available"],
 ]
   .map(([k, id]) => `<div><dt>${s[k][tr]}</dt><dd id="${id}"></dd></div>`)
   .join("")}</dl>
 <p class="l-small">${s.shelf[tr]}</p></div></div>`;
}
export function productCase(p, s, c, tr, back, partner, adjacent) {
  const seller = p.slug === "sellerlens";
  const screen = (key) =>
    "/images/projects/" +
    p.slug +
    "/" +
    key +
    "-" +
    (tr ? "tr" : "en") +
    ".webp";
  const buttons = s.tour
    .map(
      (v, i) =>
        `<button aria-pressed="${!i}" data-panel="${i}">${v.name[tr]}</button>`,
    )
    .join("");
  return `<article class="lens ${p.slug}">
 <div class="l-back">${back}</div>
 <section class="l-hero">
 <div class="l-text"><h1>${p.title}</h1>
 <h2>${s.intro[tr]}</h2><p>${s.description[tr]}</p>
 <div class="l-links"><a href="#demo">${s.action[tr]} ↓</a><a href="${p.repository}">GitHub ↗</a></div></div>
 <div class="l-tour">
 <div role="group" class="l-tabs" aria-label="${c.screens[tr]}">${buttons}</div>
 <div class="l-shots" aria-live="polite">${s.tour
   .map(
     (v, i) => `<figure ${i ? "hidden" : ""}>
 <img src="${screen(v.key)}" alt="${p.title} · ${v.name[tr]}" width="1440" height="960" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>
 <figcaption>${v.caption[tr]}</figcaption></figure>`,
   )
   .join("")}</div>
 <div class="l-arrows"><button aria-label="${c.prev[tr]}">←</button><button aria-label="${c.next[tr]}">→</button></div>
 </div>
 </section>
 <section id="demo"><div class="l-heading"><small>${c.demo[tr]}</small><button id="reset">↺ ${c.reset[tr]}</button></div>
 <h2>${s.title[tr]}</h2><p data-scenario="">${s.brief[tr]}</p>
 ${Object.entries(s.scenarios).map(([name, prompt]) =>
   `<p hidden data-scenario="${name}">${prompt[tr]}</p>`).join("")}
 ${seller ? pricing(s, tr) : operations(s, tr, c)}
 <p class="l-small l-note">${s.note[tr]}</p></section>
 <section class="l-tech"><h3>${c.build[tr]}</h3><div><div>${p.technologies.join(" · ")}</div><p>${s.tech[tr]}</p></div></section>
 <div class="l-footer">${seller ? adjacent : ""}<a class="l-partner" href="${tr ? "/tr" : ""}/projects/${partner.slug}/"><span>${s.next[tr]}</span><b>${seller ? partner.title + " →" : "← " + partner.title}</b></a>${seller ? "" : adjacent}</div>
</article>`;
}
