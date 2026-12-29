function circuit(t, study) {
  // Positive conventional current. Keep component symbols clear of the animated wiring.
  return `<svg class="b-circuit" viewBox="0 0 620 286" role="img" aria-label="${t("diagram")}">
  <defs>
    <pattern id="b-grid" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1.2" fill="var(--rule)"/></pattern>
  </defs>
  <rect width="620" height="286" fill="url(#b-grid)"/>
  <g class="b-wire">
    <path d="M56 109V63H114 a12 12 0 0 1 24 0 a12 12 0 0 1 24 0 a12 12 0 0 1 24 0 a12 12 0 0 1 24 0 H319 M355 63H548V100 M548 190V225H56V169 M250 225V244 M232 244H268 M239 251H261 M246 258H254"/>
    <circle cx="56" cy="139" r="30"/><path d="M49 127h14m-7 -7v14M49 151h14"/>
    <path class="b-diode" d="M319 45V81L355 63Z M355 45V81"/>
    <path d="M433 63V133 M412 133H454 M412 147H454 M433 147V225"/>
    <path d="M548 100v5l-12 8 24 16-24 16 24 16-24 16 12 8v5"/>
    <g class="b-mos">
      <path d="M250 63V112H222 M222 166H250V225 M211 112V166 M211 139H147"/>
      <path d="M222 102v20 M222 130v18 M222 156v20 M222 139H250V166"/>
      <path d="M224 139l13 -6v12z" fill="currentColor"/>
      <path class="b-on" d="M222 112V166" stroke-width="5"/>
    </g>
  </g>
  <g fill="currentColor"><circle cx="250" cy="63" r="5"/><circle cx="250" cy="225" r="5"/><circle cx="433" cy="63" r="5"/><circle cx="433" cy="225" r="5"/><circle cx="250" cy="166" r="4"/></g>
  <g class="b-flow">
    <path d="M56 109V63H114 M210 63H250 M250 225H56V169"/>
    <path class="b-on" d="M250 63V112H222V166H250V225 M433 133V63H548V100 M548 190V225H433V147"/>
    <path class="b-off" d="M250 63H319 M355 63H548V100 M548 190V225H250 M433 63V133 M433 147V225"/>
  </g>
  <g class="b-arrows">
    <path d="M97 63l-15 -8v16z M135 225l15 -8v16z M548 211l-8 -14h16z"/>
    <path class="b-on" d="M250 100l-8 -14h16z M433 91l-8 14h16z M491 63l-15 -8v16z M433 175l-8 14h16z"/>
    <path class="b-off" d="M294 63l-15 -8v16z M400 63l-15 -8v16z M433 105l-8 -14h16z M433 189l-8 -14h16z M337 225l15 -8v16z"/>
  </g>
  <g class="b-symbols"><text x="55" y="37">${study.vin} V</text><text x="162" y="30">${study.inductance} µH</text><text x="337" y="30">D</text>
  <text x="548" y="37">V<tspan dy="5" font-size="16">out</tspan></text>
  <text x="355" y="148">${study.capacitance} µF</text><text x="475" y="122">+</text><text x="548" y="264">${t("load")}</text>
  <text x="147" y="124">PWM</text><text x="178" y="199">MOSFET</text></g>
  </svg>`;
}
function feedback(t) {
  return `<div class="b-loop" role="img" aria-label="${[t("target"), t("error"), "Arduino PID", "PWM", t("plant"), t("sense"), t("error")].join(" → ")}">
    <span>V<sub>ref</sub></span><i></i><b>Σ</b><i><em>e</em></i><strong>PID</strong><i></i><span>PWM</span><i></i><strong>${t("plant")}</strong><i></i><span>V<sub>out</sub></span>
    <div><span>${t("sense")}</span></div>
    </div>`;
}
export function boostCase(project, s, tr, back) {
  const t = (key) => s.copy[key][tr];
  const fmt = (n, dp = 0) => n.toFixed(dp).replace(".", tr ? "," : ".");
  const pct = (n) => (tr ? "%" + n : n + "%");
  const [a, b] = s.tests;
  const relativeError = ({ target, mean }) =>
    pct(fmt((Math.abs(target - mean) / target) * 100, 2));
  const settlingTime = (test) => fmt(test.seconds, 1) + "\u00a0s";
  const limitPosition = (s.duty.limit - s.duty.min) / (s.duty.max - s.duty.min);
  const D = 1 - s.vin / a.target,
    f = s.frequency * 1000,
    period = 1e6 / f;
  const io = a.target / s.loads[0].ohms;
  const ripple = (s.vin * D) / (s.inductance * 1e-6 * f);
  const peak = io / (1 - D) + ripple / 2;
  const dv = (io * D) / (f * s.capacitance * 1e-6);
  const fields = {
    vin: s.vin + " V",
    first: a.target + " V",
    second: b.target + " V",
    firstTime: settlingTime(a),
    secondTime: settlingTime(b),
    firstError: relativeError(a),
    secondError: relativeError(b),
    period: fmt(period, 1) + " µs",
    duty: pct(Math.round(100 * D)),
    range: pct(s.duty.min + "–" + s.duty.limit),
    resistance: fmt(s.loads[0].ohms, 1) + " Ω",
    amps: fmt(io, 3) + " A",
    recovery: s.recovery.join("–") + " s",
  };
  const fill = (str) => str.replace(/\{(\w+)\}/g, (_, key) => fields[key]);
  function picture(id, caption = "", rotate = false) {
    const m = s.media[id],
      src = "/images/projects/" + project.slug + "/" + m.file;
    return `<div class="b-photo${rotate ? " b-rotated" : ""}">
  <img src="${src}" width="${m.width}" height="${m.height}" alt="${m.alt[tr]} ${caption}" ${id === "board" ? "" : 'loading="lazy"'}></div>`;
  }
  function choices(id, labels, index = 0) {
    return `<div class="b-options" role="group" data-choice="${id}" aria-label="${t(id)}">${labels.map((label, i) => `<button type="button" aria-pressed="${i === index}">${label}</button>`).join("")}</div>`;
  }
  const duty = Math.round(D * 100);
  const calculations = [
    ["duty", "D = 1 − V<sub>in</sub> / V<sub>out</sub>", fields.duty],
    [
      "ripple",
      "ΔI<sub>L</sub> = V<sub>in</sub>D / (L f<sub>s</sub>)",
      fmt(ripple, 2) + " A",
    ],
    [
      "peak",
      "I<sub>pk</sub> = I<sub>out</sub> / (1 − D) + ΔI<sub>L</sub> / 2",
      fmt(peak, 2) + " A",
    ],
    [
      "drop",
      "ΔV<sub>out</sub> ≈ I<sub>out</sub>D / (C f<sub>s</sub>)",
      fmt(dv * 1000, 1) + " mV",
    ],
  ];
  const caption = (n) => t("fig") + " " + n;
  return `<article class="boost">
 <div class="b-back">${back}</div>
 <section class="b-intro b-split">
 <div><small>${project.category.slice(0, 2).join(" / ")}</small>
 <h1>${project.title.replace(/(DC-DC|DA-DA)/g, '<span style="white-space:nowrap">$1</span>')}</h1>
 <p>${fill(t("intro"))}</p>
 <dl>${[
   ["input", fields.vin + " DC"],
   ["targets", s.tests.map((x) => x.target).join(" / ") + " V"],
   ["switching", s.frequency + " kHz"],
 ]
   .map(([key, val]) => `<div><dt>${t(key)}</dt><dd>${val}</dd></div>`)
   .join("")}</dl>
 <a class="b-link" href="#results">${t("see")} ↓</a></div>
 <figure class="b-prototype">
 <div class="b-faces">${picture("board", "", true)}${picture("solder")}</div>
 <figcaption><span data-front="${t("board")}" data-reverse="${t("back")}">${t("board")}</span><button id="flip-board" aria-pressed="false">↻ ${t("flip")}</button></figcaption>
 </figure>
 </section>
 <section id="switching" data-mode="on">
 <h2>${t("circuit")}</h2>
 <div class="b-split b-lab">
 <div><div class="b-toolbar">${choices("state", [t("on"), t("off")])}<button id="b-play" data-play="${t("play")}" data-pause="${t("pause")}">▷ ${t("play")}</button></div>
 ${circuit(t, s)}
 <p class="b-note">${fill(t("slow"))}</p></div>
 <div class="b-duty">
 <div class="b-read"><div><label for="duty">${t("duty")}</label><output for="duty" id="duty-pct">${fields.duty}</output></div>
 <span>${t("output")}<output for="duty" id="ideal">${fmt(a.target, 2)} V</output></span></div>
 <input type="range" id="duty" min="${s.duty.min}" max="${s.duty.max}" value="${duty}" data-vin="${s.vin}" data-period="${period}">
 <div class="b-scale b-limits" style="--limit:${limitPosition}">
   <span>${pct(s.duty.min)}</span>
   <span id="duty-limit" data-limit="${s.duty.limit}" data-label="${t("prototypeLimit")}" data-simulation="${t("simulationOnly")}">
     <span>${t("prototypeLimit")}</span> ${pct(s.duty.limit)}
   </span>
   <span>${pct(s.duty.max)}</span>
 </div>
 <div class="b-scale b-timing"><span>PWM · ${s.frequency} kHz</span><span>${t("high")} <output for="duty" id="on-time">${fmt(D * period, 2)} µs</output></span></div>
 <svg class="b-pwm" viewBox="0 0 400 67" aria-hidden="true" preserveAspectRatio="none">
 <defs><pattern id="b-ticks" width="100" height="67" patternUnits="userSpaceOnUse"><path d="M0 0V67M0 33H100" stroke="var(--rule)" stroke-width="1.5" fill="none"/></pattern></defs>
 <rect width="400" height="67" fill="url(#b-ticks)"/><path class="b-wave" fill="none" stroke="var(--blue)" stroke-width="2.5"/><path class="b-cursor" d="M0 1V66" stroke="var(--copper)" stroke-width="3"/></svg>
 <div class="b-formula">V<sub>out</sub> = V<sub>in</sub> / (1 − D)</div><p class="b-note">${fill(t("ideal"))}</p></div>
 <div class="b-message"><p class="b-on">${t("store")}</p><p class="b-off">${t("release")}</p></div>
 </div>
 <details><summary>${t("calc")}</summary><p>${fill(t("assume"))}</p>
 <dl class="b-math">${calculations.map(([key, eq, val]) => `<div><dt>${t(key)}</dt><dd>${eq}</dd><dd>${val}</dd></div>`).join("")}</dl></details>
 </section>
 <section id="development"><h2>${t("development")}</h2>
 <div class="b-build">
 ${choices(
   "stages",
   s.stages.map((x) => x.name[tr]),
 )}
 <div class="b-slides">${s.stages
   .map(
     (stage, i) => `<figure class="b-stage" ${i ? "hidden" : ""}>
 <div class="b-assets" data-count="${stage.images.length}">${stage.images.map((id) => picture(id)).join("")}</div>
 <figcaption><b>${caption(stage.fig)}</b> · ${fill(stage.body[tr])}</figcaption>
 </figure>`,
   )
   .join("")}</div>
 </div></section>
 <section id="control" class="b-split">
 <div><h2>${t("loop")}</h2><p>${t("feedback")}</p></div>
 <div>${feedback(t)}
 <dl class="b-terms">${["p", "i", "d"].map((k) => `<div><dt>${k.toUpperCase()}</dt><dd>${t(k)}</dd></div>`).join("")}</dl></div>
 </section>
 <section id="results">
 <div class="b-heading"><h2>${t("results")}</h2>${choices(
   "target",
   s.tests.map((x) => (tr ? x.target + " V hedefi" : x.target + " V target")),
 )}</div>
 <div class="b-tests" aria-live="polite">${s.tests
   .map((row, i) => {
     const target = row.target + " V";
     return `<div class="b-result b-split" ${i ? "hidden" : ""}>
 <figure>${picture(row.trace, target)}<figcaption>${caption(row.fig)} · ${t("trace").replace("{target}", target)}</figcaption></figure>
 <div><dl>${[
   ["mean", fmt(row.mean, 2) + " V"],
   ["time", "≈ " + settlingTime(row)],
   ["reported", (row.duty.length === 1 ? "≈ " : "") + pct(row.duty.join("–"))],
   ["relative", relativeError(row)],
 ]
   .map(([key, val]) => `<div><dt>${t(key)}</dt><dd>${val}</dd></div>`)
   .join("")}</dl>
 <p class="b-note">${t("formula")}</p>
 <figure class="b-supply">${picture(row.supply, target)}<figcaption>${t("supply")} · ${caption(row.fig - 1)}</figcaption></figure>
 </div></div>`;
   })
   .join("")}</div>
 <div class="b-load b-split"><div><h3>${t("change")}</h3><p>${fill(t("test"))}</p></div>
 <div><div class="b-pair">${s.loads.map((l) => `<div>${fmt(l.ohms, 1)} Ω <span>→</span> <b>${fmt(l.volts, 2)} V</b></div>`).join("")}</div>
 <details><summary>${t("meters")} · ${caption(11)}</summary><div class="b-pair">${s.loads.map((l) => picture(l.meter, fmt(l.volts, 2) + " V")).join("")}</div></details></div></div>
 <p class="b-ending">${fill(t("conclusion"))}</p>
 </section>
 </article>`;
}
