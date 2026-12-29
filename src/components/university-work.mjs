// Illustrative sketches for the notebook, independent of project covers.
const pads = (x, y, n, dx, dy) => Array.from({ length: n }, (_, i) =>
  `<circle cx="${x + dx * i}" cy="${y + dy * i}" r="4"/>`).join("");

const drawings = {
  circuit: `
    <path d="M29 75h31l8-16 14 32 14-32 14 32 14-32 8 16h137M179 75v34m0 11v19m-13-7h26m-21 6h16m-11 6h6"/>
    <path class="trace" d="M156 109h46m-46 11h46"/>
    <circle class="node" cx="179" cy="75" r="3"/>
    <circle cx="23" cy="75" r="6"/><circle cx="275" cy="75" r="6"/>
    <g class="symbols"><text x="96" y="40">R</text><text x="217" y="119">C</text></g>`,
  board: `
    <rect x="48" y="14" width="204" height="148" rx="9"/>
    <g>${pads(60,26,2,180,0)}${pads(60,150,2,180,0)}${pads(74,50,5,0,19)}${pads(226,50,5,0,19)}</g>
    <g class="trace"><path d="M78 50h16l16 16h15M78 69h11l11 11h25M78 88h9l6 6h32M78 107h47M78 126h54l10-10M222 50h-22l-16 16h-9M222 69h-16l-11 11h-20M222 88h-12l-6 6h-29M222 107h-47M222 126h-61l-10-10"/></g>
    <rect x="125" y="57" width="50" height="59" rx="3"/><circle cx="135" cy="67" r="2"/>`,
  chip: `
    <rect x="98" y="37" width="104" height="104" rx="5"/>
    <rect x="109" y="48" width="82" height="82" rx="3"/>
    <circle cx="120" cy="59" r="3"/>
    ${Array.from({length:4},(_,i)=>`<g transform="rotate(${90*i} 150 89)">${Array.from({length:7},(_,j)=>`<path d="M${111+13*j} 37V23"/>`).join("")}</g>`).join("")}
    <path class="trace" d="M124 103h9V75h17v28h17V75h10"/>`,
};

export function universityWork(copy, lang) {
  const title = copy.title[lang];
  const sheets = copy.topics.map(({ art, title }, index) => `
    <div class="lab-sheet">
      <div class="sheet-title"><span>0${index + 1}</span> ${title[lang]}</div>
      <svg viewBox="0 0 300 176" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${drawings[art]}</svg>
    </div>`).join("");
  return `<section class="university-work" aria-labelledby="university-title">
    <div class="lab-copy">
      <div class="lab-school">${copy.school[lang]}</div>
      <h2 id="university-title">${title}</h2>
      <p>${copy.intro[lang]}</p>
    </div>
    <div class="lab-stack" aria-hidden="true">
      <div class="sheet-back"></div>${sheets}
    </div>
  </section>`;
}
