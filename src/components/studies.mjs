// Small oblique studies for Home. The image in each one is the same local
// simulation, assembly render or software capture used in the project index.
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
// The ends of these leaders sit under the HTML buttons, never inside a link.
const marks = {
  thermal: [
    [321, 64, "225 64H54"],
    [408, 182, "494 81H578"],
  ],
  converter: [
    [215, 151, "142 64H54"],
    [455, 218, "534 81H578"],
  ],
  pricing: [
    [182, 146, "119 88H45"],
    [529, 196, "583 88H594"],
  ],
  stock: [
    [191, 156, "119 88H45"],
    [493, 215, "564 88H594"],
  ],
};
// Associate a touch target at each dot with its existing keyboard button.
export function dotTargets(kind, id) {
  return marks[kind]
    .map(
      ([x, y], i) =>
        `<label class="study-dot" for="${id}-pin-${i + 1}" aria-hidden="true" style="left:${(100 * x) / 640}%;top:${(100 * y) / 400}%"></label>`,
    )
    .join("");
}
function leaders(kind) {
  return marks[kind]
    .map(
      ([x, y, path]) => `<g>
    <path d="M${x} ${y} ${path}" />
    <circle cx="${x}" cy="${y}" r="6"/>
  </g>`,
    )
    .join("");
}

function cylinder(x, y, r, h, id) {
  const lip = (v, k, fill) =>
    `<ellipse cy="${v}" rx="${r * k}" ry="${r * k * 0.45}" fill="${fill}"/>`;
  const rim = (v) => `M-${r} ${v}a${r} ${r * 0.45} 0 0 0 ${2 * r} 0`;
  return `<g transform="translate(${x} ${y})" stroke="#11253c" stroke-width="1.6">
   <path fill="url(#${id})" d="${rim(0)}v-${h}a${r} ${r * 0.45} 0 0 0 -${2 * r} 0Z"/>
   <path d="${rim(-5)}${rim(4 - h)}" fill="none" stroke="#b7e2fc" opacity=".56"/>
   ${lip(-h, 1, "#223a56")}${lip(-h, 0.86, "#adc3d6")}${lip(-h - 1, 0.78, "#e5f2f9")}
   <path d="M-${r * 0.55} -${h}h${r * 1.1}M0 ${-h - r * 0.27}v${r * 0.54}" stroke="#8da7be" stroke-width="2"/>
  </g>`;
}
function thermal(src, id) {
  return `<defs>
   <linearGradient id="focus-light" x2="0" y2="1">
    <stop stop-color="#1677ff" stop-opacity=".48"/><stop offset="1" stop-color="#63f0ff" stop-opacity=".05"/>
   </linearGradient>
   <radialGradient id="heat-spot"><stop stop-color="white"/><stop offset=".27" stop-color="#fff385" stop-opacity=".7"/><stop offset="1" stop-color="#f81" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="base-plate">
   <path d="M99 183 273 106 543 203 368 281Z" fill="#304c67" transform="translate(0 39)"/>
   <path d="M99 222 368 320 543 242v17l-175 79L99 239Z" fill="#112740" stroke="#112740" stroke-width="2"/>
   <path d="M99 222 368 320v17L99 239Z" fill="#385875"/>
   <path d="M99 228 368 326 543 248M99 234 368 332 543 254" stroke="#ffba79" stroke-width="2" fill="none"/>
   ${repeat(15, (i) => `<path d="M${111 + i * 17} ${228 + i * 6.2}v9" stroke="#112740" stroke-width="4"/>`)}
  </g>
  <g class="sheet">
    <g transform="matrix(.82 .295 -.79 .35 273 106)">
      <rect width="329" height="221" fill="#206e87" stroke="#0b3951" stroke-width="6"/>
      <image href="${src}" width="329" height="221"/>
      <path d="${repeat(17, (i) => `M${i * 20} 0v221`)}${repeat(12, (i) => `M0 ${i * 20}h329`)}" opacity=".2" stroke="white"/>
      ${[30, 60, 94, 125].map((r) => `<ellipse cx="164.5" cy="110.5" rx="${r}" ry="${r * 0.66}" stroke="#fff" stroke-width="1.4" opacity=".68" fill="none"/>`).join("")}
    </g>
    <path d="M99 183 368 281 543 203v6l-175 78L99 189Z" stroke="#12324d" fill="#ce8750"/>
    <path d="M99 193v24m269 71v27m175-103v25" stroke="currentColor" stroke-dasharray="3 4"/>
    <ellipse class="heat-ring" cx="321" cy="193" rx="24" ry="10" stroke="#fff" stroke-width="2" fill="none"/>
    <ellipse cx="321" cy="193" rx="20" ry="10" fill="url(#heat-spot)"/>
  </g>
  <g class="beam">
    <path d="M301 87 321 194 341 87Z" fill="url(#focus-light)"/>
    <path d="M321 85V194" stroke="#207dff" stroke-width="6" opacity=".48"/>
    <path d="M321 85V194" stroke="#fff" stroke-width="2.6"/>
  </g>
  <g class="raised">
    ${cylinder(321, 99, 22, 22, id)}
    <ellipse cx="321" cy="102" rx="12" ry="5" fill="#5deaff"/>
    ${cylinder(321, 77, 36, 38, id)}
    <path d="M285 58a36 16 0 0 0 72 0" stroke="#448dff" stroke-width="7" fill="none"/>
    ${repeat(11, (i) => `<path d="M${296 + i * 5} ${80 - Math.pow(i - 5, 2) * 0.18}v6" stroke="#102838" stroke-width="2"/>`)}
  </g>`;
}
function converter(src, id) {
  // Assembly axes and component centres are in the original 415 × 662 render.
  return `<g class="base-plate">
  <path d="M63 202 279 340 564 193v14L279 354 63 216Z" fill="#102f34" stroke="#112739" stroke-width="2"/>
  <path d="M63 202 279 340v14L63 216Z" fill="#17635f"/>
  <path d="M63 211 279 349 564 202" stroke="#dda85e" stroke-width="2" fill="none"/>
  <g transform="matrix(.56 .36 -.46 .238 347 48)">
    <rect x="11" y="11" width="385" height="618" fill="#123" stroke="#123" stroke-width="5"/>
    <clipPath id="pcb-edge"><rect x="12" y="12" width="383" height="616"/></clipPath>
    <image href="${src}" width="415" height="662" clip-path="url(#pcb-edge)"/>
    <path d="M11 11H396V629H11Z" fill="#074d73" opacity=".23"/>
    ${[112, 477].map((y) => `<ellipse cx="156" cy="${y}" rx="63" ry="74" fill="#123a36" stroke="#8cc899" stroke-width="3"/>`).join("")}
    ${[131, 222].map((y) => `<circle cx="65" cy="${y}" r="17" fill="#eda645" stroke="#825234" stroke-width="3"/><circle cx="65" cy="${y}" r="8" fill="#14273c"/>`).join("")}
    <rect x="318" y="323" width="78" height="64" fill="#1e5743"/>
    <rect x="329" y="491" width="67" height="53" fill="#1e5743"/>
  </g>
  </g>
  <g class="raised">
    ${[
      [425, 116],
      [166, 257],
      [391, 274],
    ]
      .map(
        ([x, y]) => `<g transform="translate(${x} ${y})">
      ${prism(0, 0, 22, 26, ["#a6bdcf", "#5c7d99", "#e6f3fa"])}
      <path d="M-11 -26v-16m21 16v-16" stroke="#855929" stroke-width="6"/>
      <path d="M-12 -28v-15m21 15v-15" stroke="#ffd479" stroke-width="3"/>
    </g>`,
      )
      .join("")}
    ${cylinder(383, 131, 44, 68, id)}
    ${cylinder(215, 219, 44, 68, id)}
    <g transform="translate(302 197)" stroke="#102339" stroke-width="1.5">
      ${repeat(4, (i) => `<path d="M${-31 + i * 8} ${-3 - i * 4}v10l35 22v-10" fill="none" stroke="#c3d6e4" stroke-width="5"/>`)}
      <path d="M-28 -7 4 -24 32 -6 0 11Z" fill="#4c6480"/>
      <path d="M-28 -7 0 11 32 -6v10L0 21 -28 3Z" fill="#13273e"/>
      <circle cx="-15" cy="-7" r="2" fill="#e4f1fa"/>
    </g>
    <path d="M293 279 333 257 367 278 326 300Z" fill="#438ffb" stroke="#1745a0"/>
    <path d="M293 279 326 300 367 278V301L326 317 293 296Z" fill="#194596"/>
    <ellipse cx="317" cy="279" rx="8" ry="5" fill="#ffda61" stroke="#70461e"/>
    <path stroke="#80591e" stroke-width="2" d="M311 280l12-3"/>
  </g>`;
}

function prism(x, y, w, h, colors) {
  const a = w * 0.5;
  return `<g transform="translate(${x} ${y})" stroke="#122c49" stroke-width="2" stroke-linejoin="round">
   <path d="M-${w} -${a} 0 0V-${h}l-${w} -${a}Z" fill="${colors[0]}"/>
   <path d="M${w} -${a} 0 0V-${h}l${w} -${a}Z" fill="${colors[1]}"/>
   <path d="M0 -${h}l-${w} -${a} ${w} -${a} ${w} ${a}Z" fill="${colors[2]}"/>
  </g>`;
}
function software(src, pricing) {
  const teal = ["#108b94", "#175268", "#73efdb"];
  const blue = ["#2162f0", "#163b89", "#90c5ff"];
  return `<g class="sheet">
   <g transform="matrix(1 -.073 0 1 64 87)">
    <rect width="432" height="298" rx="12" x="-9" y="-20" fill="#10243a"/>
    <rect width="432" height="298" rx="12" x="-4" y="-25" fill="#456684" stroke="#10243a" stroke-width="3"/>
    <rect width="432" height="298" rx="12" y="-31" fill="#eef7ff" stroke="#10243a" stroke-width="3"/>
    ${repeat(3, (i) => `<circle cx="${16 + i * 13}" cy="-18" r="4" fill="${i ? "#91adca" : "#1756de"}"/>`)}
    <image href="${src}" width="409.5" height="273" x="11" y="-11"/>
   </g>
  </g>
  <g class="raised">
   ${
     pricing
       ? [55, 100, 162]
           .map((h, i) =>
             prism(422 + i * 66, 366 - i * 31, 36, h, i < 2 ? teal : blue),
           )
           .join("")
       : prism(482, 362, 94, 107, ["#c49258", "#865526", "#ffdb9e"]) +
         `<path d="M435 231 529 184M435 231v32" fill="none" stroke="#f3c678" stroke-width="21"/>
       <path d="M502 269l52-26v39l-52 26Z" fill="#f8faff"/>
       <path d="M510 281l36-18" stroke="#163259" stroke-width="18" stroke-dasharray="2 4 1 2 4 3"/>
       <path d="M408 280v22m-6-13 6-9 6 14m5-8v22m-6-13 6-9 6 14" fill="none" stroke="#65401f" stroke-width="3"/>`
   }
  </g>`;
}
export function study(p) {
  const kind = p.home.study;
  if (!kind) return "";
  const src = p.cardCover || p.cover,
    id = "metal-" + kind;
  const subject =
    kind === "thermal"
      ? thermal(src, id)
      : kind === "converter"
        ? converter(src, id)
        : software(src, kind === "pricing");
  return `<div class="media study art-${p.id}">
 <svg viewBox="0 0 640 400" aria-hidden="true" focusable="false">
  <defs>
   <radialGradient id="shade-${kind}"><stop stop-color="#214875" stop-opacity=".24"/><stop offset="1" stop-color="#214875" stop-opacity="0"/></radialGradient>
   ${["thermal", "converter"].includes(kind) ? `<linearGradient id="${id}">${["#13283e", "#567897", "#1a3756", "#10243b", "#376087", "#112947"].map((color, i) => `<stop offset="${i / 5}" stop-color="${color}"/>`).join("")}</linearGradient>` : ""}
  </defs>
  <path d="M12 29h18m-9-9v18m589-9h18m-9-9v18M12 371h18m-9-9v18m589-9h18m-9-9v18" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".46"/>
  <ellipse cx="320" cy="340" rx="264" ry="49" fill="url(#shade-${kind})"/>
  <g class="subject">${subject}</g>
  <g class="notation">${leaders(kind)}</g>
 </svg></div>`;
}
