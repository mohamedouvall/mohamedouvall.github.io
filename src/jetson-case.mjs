function sensor(s, t) {
  return `<div class="x-pair sensor">
 <div class="x-controls">${s.ranges
   .map(
     (
       [low, high, initial],
       i,
     ) => `<label for="d${i + 1}">D${i + 1} · ${t("raw" + (i + 1))}<output for="d${i + 1}"></output></label>
 <input id="d${i + 1}" type="range" min="${low}" max="${high}" value="${initial}">`,
   )
   .join("")}
 <button class="x-reset" id="reset">↺ ${t("reset")}</button></div>
 <div class="x-meter" data-coeff="${s.coefficients.join(",")}">
 <dl class="x-values" aria-live="polite"><div><dt>${t("pressure")}</dt><dd id="pressure"></dd></div><div><dt>${t("temperature")}</dt><dd id="temperature"></dd></div></dl>
 <p class="x-note x-estimate"><label for="initial-temperature">${t("initialTemperature")}</label> <output id="initial-temperature" for="d2"></output></p>
 <div class="x-scale" aria-hidden="true"><i></i></div><div class="x-ticks"><span>−30 °C</span><span>−15 °C</span><span>20 °C</span><span>45 °C</span></div>
 <p class="x-note" role="status">${t("status")} · <strong id="correction" data-warm="${t("warm")}" data-cold="${t("cold")}" data-ice="${t("ice")}"></strong></p>
 </div></div>
 <p class="x-note">${t("note")} <a href="${s.datasheet}">${t("source")} ↗</a></p>`;
}
function reader(s, t) {
  return `<div class="x-pair x-reader">
 <div>
 <div class="x-field"><div class="x-reader-board" aria-hidden="true"><div class="x-coil"><i></i><i></i><i></i><i></i></div><div class="x-chip"></div><b>RC522</b></div>
 <button id="virtual-tag" aria-pressed="false" data-away="${t("away")}" data-tap="${t("tap")}"><svg viewBox="0 0 72 58" width="56" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 20q6 9 0 18M27 14q10 15 0 30M36 9q15 20 0 40M46 4q20 25 0 50"/></svg><span>${t("tap")}</span></button>
 </div>
 <div id="tag-state" role="status" data-uid="${s.uid}" data-wait="${t("wait")}" data-found="${t("found")}">${t("wait")}</div>
 </div>
 <div class="x-memory">
 <label for="message">${t("label")} <output id="count" for="message"></output></label>
 <input id="message" value="${s.message}" autocomplete="off" spellcheck="false" aria-describedby="tag-feedback">
 <div class="x-actions"><button id="write" disabled>${t("write")}</button><button id="read" disabled>${t("read")}</button><button id="clear" disabled>${t("clear")}</button><button id="reset" class="x-reset">↺ ${t("reset")}</button></div>
 <p id="tag-feedback" role="status" data-saved="${t("saved")}" data-invalid="${t("invalid")}" data-empty="${t("empty")}" data-cleared="${t("cleared")}"></p>
 <div class="x-blocks">${s.blocks.map((n) => `<div><span>${t("block")} ${n}</span><code></code></div>`).join("")}</div>
 </div></div><p class="x-note">${t("note")}</p>`;
}
export function jetsonCase(p, s, common, tr, back) {
  const t = (k) => (s.copy[k] || common[k])[tr];
  const ms = !!s.coefficients;
  return `<article class="workbench jetson ${ms ? "ms" : "rf"}">
 <div class="x-back">${back}</div>
 <section class="x-pair x-hero">
 <div><small>${p.technologies.join(" · ")}</small><h1>${p.title}</h1>
 <p>${t("intro")}</p><div class="x-links"><a href="#demo">${t("start")} ↓</a><a href="${p.repository}">GitHub ↗</a></div></div>
 <div id="wiring" class="x-wiring">
 <div class="x-ends"><b>Jetson · J12</b><b>${s.module}</b></div>
 <div class="x-wires" role="group" aria-label="${t("map")}">
 ${s.pins.map(({ pin, signal, label, hint }, i) => `<button data-hint="${hint[tr]}" aria-pressed="${i === s.selected}"><b aria-label="${t("pin")} ${pin}">${pin}</b><span>${signal}</span><i></i><span>${label}</span></button>`).join("")}
 </div>
 <div class="x-open">${s.open} · ${t("unwired")}</div>
 <p class="x-hint" aria-live="polite">${s.pins[s.selected].hint[tr]}</p>
 <p class="x-note">${t("map")} ${t("hint")} <a href="${common.ref}">${t("pinout")} ↗</a></p>
 </div></section>
 <section id="demo"><small>${t("simulation")}</small><h2>${t("headline")}</h2><p>${t("guide")}</p>
 ${ms ? sensor(s, t) : reader(s, t)}
 </section>
 <section class="x-pair x-story"><div><h2>${t("method")}</h2><button id="sequence" class="x-reset" data-play="${t("play")}" data-replay="${t("replay")}" data-pause="${t("pause")}">▷ ${t("play")}</button></div>
 <div><ol class="x-seq">${s.sequence.map((row, i) => `<li><button aria-pressed="${i === 0}" data-step="${s.steps[i][tr]}">${row[tr]}<b>${row[2]}</b></button></li>`).join("")}</ol>
 <p id="step-note" aria-live="polite">${s.steps[0][tr]}</p>
 ${ms ? `<details><summary>${t("coeff")}</summary><div class="x-coeff">${s.coefficients.map((v, i) => `<code>C${i + 1} = ${v}</code>`).join("")}</div><p>${t("details")}</p></details>` : `<p>${t("details")}</p>`}
 </div>
 </section>
 </article>`;
}
