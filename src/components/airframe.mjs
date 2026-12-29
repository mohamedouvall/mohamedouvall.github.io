// Oblique illustration for the homepage. Coordinates are drawing units, not dimensions.
const repeat = (n, draw) =>
  Array.from({ length: n }, (_, i) => draw(i)).join("");
const use = (id, x, y, transform = "") =>
  `<use href="#${id}" transform="translate(${x} ${y}) ${transform}"/>`;
function tube(x, y, endX, endY, radius = 7) {
  const length = Math.hypot(endX - x, endY - y);
  const angle = (Math.atan2(endY - y, endX - x) * 180) / Math.PI;
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
 <rect y="-${radius}" width="${length}" height="${radius * 2}" fill="url(#carbon)"/>
 <path d="M0 -${radius * 0.55}h${length}" stroke="#fff" opacity=".65"/>
 <path d="M0 1h${length}" stroke="#112338" opacity=".7" stroke-width="${radius * 1.45}" stroke-dasharray=".7 4" transform="skewX(-18)"/></g>`;
}
const rotors = [
  [131, 163, 15],
  [454, 99, -26],
  [593, 253, -12],
  [268, 317, 31],
];
function rotor([x, y, angle]) {
  return `<g transform="translate(${x} ${y})">
 ${tube(0, 0, 362 - x, 208 - y, 8)}
 <path d="M0 -9Q${(362 - x) * 0.38} ${(208 - y) * 0.42 - 16} ${362 - x} ${208 - y - 8}" fill="none" stroke-width="2"/>
 ${use("motor", 0, 0)}
 <g transform="translate(0 -44) scale(1 .45)">
 <circle r="121" stroke="var(--blue)" stroke-width="1.4" fill="none" stroke-dasharray="4 6" opacity=".62"/>
 <circle r="116" fill="var(--blue)" fill-opacity=".034" stroke="var(--blue)" stroke-width="2" stroke-dasharray="119 245.42" opacity=".65" transform="rotate(${angle + 14})"/>
 <g transform="rotate(${angle})"><g class="rotor-turn"><g class="blades">${use("blade", 0, 0)}${use("blade", 0, 0, "rotate(180)")}</g></g></g>
 </g>
 <ellipse rx="9" ry="4" cy="-44" fill="#253c57"/>${use("bolt", 0, -48, "scale(1.8)")}</g>`;
}
function skid(x, y) {
  return `<g transform="translate(${x} ${y})">
 ${tube(-48, 38, 48, -38, 7)}
 ${[-48, 22]
   .map(
     (u) => `<g transform="translate(${u} ${-u * 0.792}) rotate(-38)">
 <rect y="-9" width="28" height="18" rx="4" fill="#16283f"/>
 ${repeat(3, (i) => `<path d="M${i * 8 + 5} -9v18" stroke="#3679ff" stroke-width="3"/>`)}</g>`,
   )
   .join("")}
 <path d="M-12 7L-9 -9L4 -15L12 -5L9 3L-7 12Z" fill="#265cc9"/>
 </g>`;
}
function board(x, y, color) {
  return `<g transform="translate(${x} ${y})">
 <path fill="#283c51" d="M-85 7v6l111 26 58-44v-6Z"/>
 <path d="M-85 7l58-43 111 25-58 44Z" fill="${color}"/>
 ${[
   [-71, 5],
   [-25, -30],
   [23, 26],
   [70, -9],
 ]
   .map((p) => use("bolt", ...p))
   .join("")}
 <path d="M-54 4l32-24 80 17M-60 7l32-24M-39 11l40-3 18 5 23-17" fill="none" stroke="#b1bfc9" stroke-width=".9"/>
 </g>`;
}
export function airframe() {
  return `<svg class="airframe" viewBox="0 0 724 468" fill="none" aria-hidden="true">
 <defs>
 <linearGradient id="carbon" x2="0" y2="1"><stop stop-color="#122539"/><stop offset=".27" stop-color="#66788a"/><stop offset=".46" stop-color="#283b4c"/><stop offset="1" stop-color="#0a1624"/></linearGradient>
 <linearGradient id="steel"><stop stop-color="#0c1928"/><stop offset=".32" stop-color="#61778b"/><stop offset=".49" stop-color="#26394e"/><stop offset=".8" stop-color="#09182a"/><stop offset="1" stop-color="#486380"/></linearGradient>
 <radialGradient id="shade"><stop stop-color="#355991" stop-opacity=".23"/><stop offset="1" stop-color="#355991" stop-opacity="0"/></radialGradient>
 <g id="bolt"><ellipse cy="1" rx="3" ry="2" fill="#0c243f"/><ellipse rx="3" ry="1.8" fill="#e4efff" stroke-width=".85"/><path d="M-1 0h2"/></g>
 <g id="blade"><path d="M-3 3Q10 16 38 16L104 10 120 4Q119-2 105-3L36-10Q16-11 0-3Z" fill="#152a41"/>
 <path d="M7-3L37-9 107-2 40-4Z" fill="#7890aa" stroke="none"/><path d="M101-3l-6 13m8-12-5 12" stroke="#659fff" stroke-width="2"/></g>
 <g id="motor">
 <path fill="#143b88" d="M-27 0v9L5 16 27 2V-6Z"/>
 <path fill="#327cff" d="M-27 0l17-13 37 7L5 8Z"/>
 <path d="M-27 0l32 8v8l-32-7Z" fill="#589dff"/>
 ${use("bolt", -21, 0)}${use("bolt", 6, 5)}
 <path fill="url(#steel)" d="M-15-7v-25h30v25c0 9-30 9-30 0Z"/>
 <path d="M-15-12c0 9 30 9 30 0" stroke="#96bbec" stroke-width="1.4"/>
 ${repeat(10, (i) => `<path d="M${-13 + i * 2.9} ${-30 + 5 * Math.sin(i * 0.345)}v10" stroke="#071a32" stroke-width="1.3"/>`)}
 <ellipse rx="15" ry="7" cy="-32" fill="#8298b2"/>
 <ellipse rx="11" ry="5" cy="-32" fill="#0e1c2c" stroke="#24354b" stroke-dasharray="2 4" stroke-width="4"/>
 <rect x="-4" y="-43" width="8" height="11" fill="url(#steel)"/></g>
 </defs>
 <g stroke="var(--blue)" opacity=".38" stroke-width=".85">
 <path d="M50 137L676 278M178 421L551 0M362 58V421" stroke-dasharray="10 5 2 5"/>
 <ellipse cx="362" cy="208" rx="242" ry="113" stroke-dasharray="3 6"/>
 <path d="M12 35h16M20 27v16m676-8h16m-8-8v16M12 433h16m-8-8v16m676-8h16m-8-8v16"/>
 </g>
 <ellipse cx="360" cy="394" rx="244" ry="47" fill="url(#shade)"/>
 <g stroke="#0a1d37" stroke-linejoin="round" stroke-width="1.35">
 ${skid(460, 357)}${tube(402, 224, 460, 357, 8)}
 ${skid(253, 389)}${tube(253, 389, 314, 222, 8)}
 ${rotors.slice(0, 3).map(rotor).join("")}
 <g class="optics">
 <path d="M327 234l83-5 4 46-38 24-58-13Z" fill="#152a42"/>
 <path d="M335 238l13 56m43-63v57" stroke="#6b84a1" stroke-width="7"/>
 ${board(370, 251, "#296c8a")}
 <path d="M314 260l32 7v15l-32-7Z" fill="#b5c4d3"/><path d="M317 264l11 2v5l-11-2Zm15 3 11 2v5l-11-2" fill="#0b1d32"/>
 <path d="M400 240Q442 304 373 290T333 264" fill="none" stroke="#2e71ff" stroke-width="4"/>
 <path d="M321 248v41l50 11 13-10v-42" stroke-width="6"/>
 <path d="M320 258l48 10v33l-48-10Z" fill="#346fea"/>
 ${use("bolt", 325, 264)}${use("bolt", 363, 294)}
 <g transform="translate(347 278) rotate(14)">
 <path d="M-22 13l15-25Q10-26 16 4l-8 21Z" fill="url(#steel)"/>
 ${repeat(4, (i) => `<ellipse rx="16" ry="17" cx="${-2 * i - 1}" cy="${3 * i + 3}" fill="#152c42" stroke="#8999b1"/>`)}
 <ellipse cx="-7" cy="12" rx="13" ry="14" fill="#051326"/>
 <circle cx="-7" cy="12" r="8" fill="#1452cf"/><circle cx="-7" cy="12" r="5" fill="#081e38"/><circle cx="-10" cy="8" r="2.8" fill="#b9f7ff" stroke="none"/>
 </g></g>
 ${board(362, 220, "#455d72")}
 ${rotor(rotors[3])}
 ${repeat(4, (i) => `<rect x="${[289, 330, 382, 427][i]}" y="${[188, 154, 210, 174][i]}" width="7" height="39" rx="2" fill="#387df2"/>`)}
 <path d="M307 219Q282 187 319 167T371 199T423 190M300 223Q271 186 313 157T383 193T420 192" stroke="#17273b" stroke-width="3"/>
 ${board(362, 181, "#60768b")}
 <g class="controller">
 <path d="M302 181v-17l36-25 74 15v18l-33 26Z" fill="url(#steel)"/>
 <path d="M302 164l36-25 74 15-33 26Z" fill="#203e5e"/>
 <path d="M302 164l77 16v18l-77-17Z" fill="#14263e"/>
 ${repeat(7, (i) => `<path d="M${307 + i * 10} ${171 + i * 2}l6 1v6l-6-1Z" fill="#b8c4d3"/>`)}
 <path d="M309 163l31-20 54 12-29 20Z" fill="#356ff4"/>
 <path d="M342 155l16 4-10 7m10-7-20 1" stroke="#fff" stroke-width="2"/>
 <path d="M387 180l17-13v5l-17 13Z" fill="#99a9bf"/>
 </g>
 <path d="M405 162V98" stroke-width="5"/><path d="M404 162V98" stroke="#8896a4"/>
 <path d="M379 94v9c0 16 52 16 52 0v-9Z" fill="url(#steel)"/><ellipse cx="405" cy="94" rx="26" ry="12" fill="#425872"/><ellipse cx="405" cy="94" rx="20" ry="8" fill="#1c354c"/><path d="M395 93l11-1-2 6" stroke="#e1f2ff"/>
 </g>
 </svg>`;
}
