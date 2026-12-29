// Conceptual line drawings. No employer logos, device layouts or test data.
const repeat = (n, draw) =>
  Array.from({ length: n }, (_, i) => draw(i)).join("");
const cross = (x, y) => `<path d="M${x - 5} ${y}h10m-5 -5v10"/>`;

function vision() {
  const rim = (x, r, fill = "none") =>
    `<ellipse cx="${x}" rx="${r * 0.52}" ry="${r}" fill="${fill}"/>`;
  return `<g transform="translate(21 138) rotate(-12) scale(.94)">
    <path class="guide" d="M-15 0H275M0 -56H256M0 56H256"/>
    <g transform="translate(232 0) skewY(-22) scale(.63 1)">
      <rect x="-56" y="-59" width="116" height="118" rx="4" class="shade"/>
      <rect x="-60" y="-60" width="116" height="118" rx="4" class="paper"/>
      ${[-47, 45].map((y) => [-48, 44].map((x) => `<circle cx="${x}" cy="${y}" r="4"/>`).join("")).join("")}
      <path d="M-37 -50H-18L-8 -40V-32M-37 -44H-22L-14 -36V-32M34 47H12L4 39V33M34 51H8L-2 41V33M-45 14V32L-27 50H-15M44 -34V-15L30 0"/>
      <rect x="-35" y="-34" width="66" height="68" class="shade"/>
      <rect x="-29" y="-27" width="54" height="54" class="glass"/>
      <g stroke-width=".65">${repeat(8, (i) => `<path d="M-29 ${-21 + i * 6}h54M${-23 + i * 6} -27v54"/>`)}</g>
    </g>
    <path class="ray" pathLength="1" d="M45 -40L210 24M45 40L210 -24"/>
    ${rim(155, 46, "var(--paper)") + rim(150, 46, "var(--bg)") + rim(150, 40) + rim(150, 35, "var(--wash)") + rim(146, 31)}
    <path class="shade" d="M52 -56H98A29 56 0 0 1 98 56H52Z"/>
    ${rim(91, 56) + rim(84, 56)}
    <path class="paper" d="M39 -60H70A31 60 0 0 1 70 60H39Z"/>
    ${repeat(9, (i) => `<path stroke-width=".85" d="M${42 + i * 3} -60a31 60 0 0 1 0 120"/>`)}
    ${rim(39, 60, "var(--bg)") + rim(39, 54) + rim(39, 48, "var(--paper)") + rim(39, 42) + rim(42, 39, "var(--wash)") + rim(45, 34)}
    <path class="accent" d="M38 -27Q21 -7 36 23M44 -29Q33 -20 33 -6"/>
    <path class="guide" d="M-8 0H267"/>
  </g>`;
}

function radio() {
  return `<g transform="translate(24 13) scale(.91)">
    <ellipse class="guide" cx="126" cy="172" rx="105" ry="23"/>
    <ellipse cx="126" cy="172" rx="53" ry="10" class="shade"/>
    <ellipse cx="126" cy="168" rx="53" ry="10" class="paper"/>
    <path class="shade" d="M92 169L112 119H140L158 169Q125 179 92 169Z"/>
    <path class="paper" d="M106 170L117 112H133L139 170Q120 175 106 170Z"/>
    <path d="M100 164L112 139M148 166L140 143M113 164L119 132"/>
    <g transform="translate(127 98) rotate(-39)">
      <path class="shade" d="M-82 0Q-68 56 0 61Q68 56 82 0Z"/>
      ${repeat(7, (i) => `<path d="M${-72 + i * 24} 0Q${-64 + i * 21} 46 ${-15 + i * 5} 60"/>`)}
      <ellipse rx="82" ry="35" class="paper"/>
      <ellipse rx="78" ry="32" class="glass"/>
      <g stroke-width=".8">${[19, 38, 57].map((r) => `<ellipse rx="${r}" ry="${r * 0.41}" cy="${(78 - r) * 0.26}"/>`).join("")}
        ${repeat(12, (i) => `<path d="M0 20L${(78 * Math.cos((i * Math.PI) / 6)).toFixed(2)} ${(32 * Math.sin((i * Math.PI) / 6)).toFixed(2)}"/>`)}
      </g>
      <path class="guide" d="M0 32V-103M-78 0V-60M78 0V-60"/>
      <path d="M-70 11L-3 -64M70 11L3 -64M0 31V-63" stroke-width="2"/>
      <path class="shade" d="M-12 -55L-6 -70H6L12 -55Z"/>
      <ellipse cy="-55" rx="12" ry="4" class="paper"/>
      <rect x="-5" y="-76" width="10" height="10" class="accent"/>
      <path class="ray" pathLength="1" d="M-16 -82Q0 -91 16 -82M-25 -88Q0 -103 25 -88M-34 -95Q0 -115 34 -95"/>
    </g>
    <circle cx="103" cy="146" r="11" class="paper"/><circle cx="103" cy="146" r="6"/>
    <path class="guide" d="M10 172H262M126 134V200"/>
  </g>`;
}

function inertial() {
  return `<g transform="translate(150 109)">
    <ellipse rx="120" ry="44" class="guide"/>
    <ellipse rx="57" ry="91" class="guide" transform="rotate(32)"/>
    <ellipse rx="57" ry="91" class="guide" transform="rotate(-32)"/>
    <path d="M-118 -53L112 53M118 -53L-112 53M0 -96V85" class="guide"/>
    <path d="M-79 0V14L0 53L79 14V0Z" class="shade"/>
    <path d="M0 37V53M-79 8L0 47L79 8"/>
    <g transform="matrix(1 .48 -1 .48 0 0)">
      <rect x="-40" y="-40" width="80" height="80" class="paper" rx="3"/>
      ${repeat(4, (i) => `<g transform="rotate(${i * 90})">${repeat(9, (n) => `<path d="M${-29 + n * 7} 23v10h4v-10" class="shade"/>`)}</g>`)}
      <rect x="-24" y="-24" width="48" height="48" class="shade"/>
      <rect x="-30" y="-30" width="48" height="48" class="glass"/>
      <circle cx="-23" cy="-23" r="2.5"/>
    </g>
    <g class="accent"><path d="M0 -5V-95M-5 -88L0 -95L5 -88M0 -5L116 51L107 51M116 51L111 44M0 -5L-116 51L-107 51M-116 51L-111 44"/>
    <circle cy="-5" r="3" fill="currentColor"/></g>
    <path class="ray" pathLength="1" d="M-120 0A120 44 0 0 0 120 0M115 6L120 0L124 7"/>
  </g>`;
}

export function sketch(kind) {
  const draw = { vision, radio, inertial }[kind];
  if (!draw) return "";
  return `<svg class="career-art" viewBox="0 0 300 210" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">
    <g class="guide">${cross(19, 24) + cross(281, 24) + cross(19, 186) + cross(281, 186)}</g>${draw()}</svg>`;
}
