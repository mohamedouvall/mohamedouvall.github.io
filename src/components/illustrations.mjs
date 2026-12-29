const range = (n) => Array.from({ length: n }, (_, i) => i);
const traces = range(10)
  .map((i) => `<path d="M${40 + i * 7} 125v-${20 + i * 3}l20-18h30"/>`)
  .join("");

export function plate(id) {
  const layer = (y, color) =>
    `<path fill="${color}" d="m42 ${y} 134 -55 109 40 -139 63z"/>`;
  const drawings = {
    2:
      layer(125, "#748ea7") +
      layer(114, "#c2cfda") +
      layer(102, "#dce7ed") +
      `<g transform="matrix(1 -.38 1 .4 152 96)" stroke="#ba6847">${range(10)
        .map(
          (i) =>
            `<circle r="${4 + i * 3.5}" fill="none" opacity="${1 - i * 0.055}"/>`,
        )
        .join(
          "",
        )}</g><path d="M132 7l20 89 18-89" fill="#f1b09b" opacity=".66"/><path d="M152 4v91" stroke="#d56d4a"/>`,
    3: `<path d="M20 76h32q4-24 12 0q4-24 12 0q4-24 12 0h57m0 0h25m12 0h92v58H30V87M122 76v21m0 27v10m-8-16 16-14m-19-4v23m-14-11h14M226 76v22m-10 0h20m-20 7h20m-10 0v29"/><path d="m160 67 19 9-19 9zM182 66v20"/><circle cx="122" cy="76" r="3"/><circle cx="226" cy="76" r="3"/>`,
    4: `<g transform="translate(75 23) rotate(-6 70 70)"><path fill="#e9e9fd" d="M0 0h139v128l-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5-11-5z"/><path d="M16 24h48m-48 13h80m-80 17h107m-107 17h50m29 0h28m-107 14h43m36 0h28m-107 17h107"/></g>`,
    6: `<rect x="46" y="24" width="209" height="125" rx="3"/><path d="m60 130 48-49 32 28 28-38 71 59"/><path stroke="#3b70ce" stroke-width="3" d="M117 48h-13v15m39-15h13v15m-52 24v14h13m26 0h13V87"/>`,
    7: `<rect x="74" y="32" width="150" height="108" rx="9" fill="#dce6e4"/><rect x="118" y="62" width="58" height="45" rx="3"/><circle cx="147" cy="83" r="8"/>${range(
      5,
    )
      .map((i) => `<circle cx="${96 + i * 27}" cy="125" r="4"/>`)
      .join("")}`,
    8: `<rect x="74" y="24" width="154" height="128" rx="7" fill="#e4e9f4"/>${range(
      6,
    )
      .map(
        (i) =>
          `<rect x="${87 + i * 4}" y="${36 + i * 4}" width="${128 - i * 8}" height="${86 - i * 8}" rx="7"/>`,
      )
      .join("")}<path d="M95 136h38m12 0h54"/>`,
    10: `<rect x="26" y="60" width="244" height="66" rx="5" fill="#e5e8e5"/>${range(
      8,
    )
      .map(
        (i) =>
          `<circle cx="${49 + i * 28}" cy="90" r="9" fill="${i < 3 ? "#4b73c9" : "#c6d0d4"}"/><path d="M${49 + i * 28} 100v13"/>`,
      )
      .join("")}`,
  };
  return `<svg viewBox="0 0 300 178" aria-hidden="true"><g fill="none" stroke="#3a5063" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${drawings[id] || traces}</g></svg>`;
}

// The diminishing contours echo the signal surface on the homepage. The
// milestone positions and motion still follow the original trail geometry.
function contourLines() {
  const lines = Array.from({length:28}, (_,i) => {
    const t = i / 28;
    const y = (h) => (h + (332 - h) * t).toFixed(1);
    return `<path d="M12 ${y(275)} Q58 ${y(241)} 92 ${y(240)} T168 ${y(200)}
      Q188 ${y(223)} 217 ${y(202)} T302 ${y(178)} Q333 ${y(179)} 378 ${y(129)}
      Q401 ${y(151)} 435 ${y(130)} T490 ${y(108)}
      Q517 ${y(85)} 552 ${y(69)} L581 ${y(17)} Q603 ${y(79)} 615 ${y(87)} L638 ${y(144)}"/>`;
  }).join("");
  return `<defs>
    <linearGradient id="altitude" x2="0" y2="1"><stop stop-color="var(--blue)" stop-opacity=".19"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient>
    <linearGradient id="contours" gradientUnits="userSpaceOnUse" x2="0" y2="322"><stop stop-color="var(--blue)" stop-opacity=".58"/><stop offset=".72" stop-color="var(--blue)" stop-opacity=".14"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient>
  </defs><g class="contours" fill="none" stroke="url(#contours)" stroke-width=".85">${lines}</g>`;
}

export function mountainArt(data, lang, home = false) {
  const { milestones } = data;
  const graduation = milestones.at(-1);
  let previous = { x: 12, y: 273 };
  let distance = 0;
  const stops = [];
  const trail =
    "M12 273" +
    milestones
      .map(({ x, y }) => {
        const dx = (x - previous.x) * 0.46;
        const segment = `C${previous.x + dx} ${previous.y - 2} ${x - dx} ${y + 5} ${x} ${y}`;
        distance += Math.hypot(x - previous.x, y - previous.y);
        stops.push(distance);
        previous = { x, y };
        return segment;
      })
      .join("");
  const markers = milestones
    .map(
      ({ x, y, title, detail }, i) =>
        `<li class="milestone" style="left:${(x / 640) * 100}%;top:${(y / 340) * 100}%;--arrival:${(0.45 + (2.4 * stops[i]) / distance).toFixed(2)}s">
      <button type="button" hidden aria-labelledby="stop-${i}" aria-controls="stop-${i}"></button>
      <span id="stop-${i}"><b>${title[lang]}</b>${detail[lang]}</span>
    </li>`,
    )
    .join("");
  return `<div class="mount">
    <div class="mountcopy"><h2>${data.title[lang]}</h2>
      <p>${data.belief[lang]}</p><p>${data.closing[lang]}</p>
    </div>
    <figure class="terrain">
      <svg viewBox="0 0 640 340" preserveAspectRatio="none" aria-hidden="true">
        <path class="far" d="M12 273 132 214 177 186 211 194 278 165 306 171 376 125 398 134 462 101 504 95 563 43 622 116 638 110V328H12Z"/>
        <path class="ridge" d="M12 273 75 235 123 230 172 193 195 207 219 192 257 181 286 173 326 167 379 123 404 133 464 107 490 104 540 65 556 58 581 14 600 64 619 88 638 141V328H12Z"/>
        ${home ? contourLines() : ""}
        <path class="crease" d="M172 193l-9 24-11 6m227-100-8 23-8 6m218-138-12 64 10 26-32 52 6 17-43 57m71-216 9 66 18 28 5 26"/>
        <path class="future" d="M${graduation.x} ${graduation.y}C453 140 455 119 490 116S540 106 531 92C520 76 543 85 553 74S562 57 576 40"/>
        <path class="climb" pathLength="1" d="${trail}"/>
        <circle class="point" style="offset-path:path('${trail}')" r="4"/>
      </svg>
      <ol aria-label="${lang ? "Yolculuğumdaki dönüm noktaları" : "Milestones along the way"}">${markers}</ol>
    </figure>
  </div>`;
}
