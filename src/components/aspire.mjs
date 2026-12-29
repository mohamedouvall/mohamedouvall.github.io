// An overhead view of a discussion. Each seat uses the same local coordinates.
function roundTable() {
  const seat = (angle, shirt, hair, sleeves) => `
    <g transform="rotate(${angle})" fill="${shirt}">
      <rect x="-51" y="-198" width="102" height="77" rx="32" fill="var(--ridge)"/>
      <path d="M-47-124Q-68-176-28-184Q0-190 29-184Q65-177 47-124Z"/>
      ${sleeves}
      <path d="M-20-169Q0-145 20-169" fill="none" stroke="var(--bg)" stroke-opacity=".7"/>
      <circle cy="-153" r="24" fill="var(--bg)"/>
      <path d="M-23-151q-7-2-4 5t6 3m44-8q7-2 4 5t-6 3" fill="var(--bg)"/>
      ${hair}
    </g>`;
  const pair = `
    <path d="M-48-168Q-64-158-53-110L-29-109L-32-150M48-168Q64-158 53-110L29-109L32-150"/>
    <path d="M-51-110l8 16q14 14 22 6q4-4-8-20ZM51-110l-8 16q-14 14-22 6q-4-4 8-20Z" fill="var(--bg)"/>`;
  const note = `<rect width="39" height="46" rx="2" fill="var(--bg)"/>
    <path d="M7 10h18M7 18h25M7 24h21M7 30h23" stroke="var(--muted)"/>`;
  return `<svg class="round-table" viewBox="-228 -208 456 416" aria-hidden="true" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <pattern id="aspire-stripes" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
        <rect width="6" height="6" fill="var(--soft)" stroke="none"/>
        <path d="M0 0V6" stroke="var(--muted)" stroke-width="1.4"/>
      </pattern>
    </defs>
    <circle cy="6" r="148" fill="var(--ridge)" stroke="none"/>
    <circle r="147" fill="var(--paper)"/>
    <circle r="139" stroke="var(--rule)"/>
    <g transform="rotate(-48)">
      <rect x="-40" y="-111" width="80" height="44" rx="4" fill="var(--bg)"/>
      <path d="M-33-94H33M-33-87H33M-33-80H33" stroke-width="4" stroke-dasharray="4 4" stroke-linecap="butt" stroke="var(--muted)"/>
      <rect x="-42" y="-68" width="84" height="19" rx="3" fill="var(--ridge)"/>
      <circle cy="-59" r="3" fill="var(--bg)"/>
    </g>
    <g transform="translate(54 50) rotate(32)">${note}</g>
    <g transform="translate(-97 47) rotate(-28)">${note}</g>
    <g transform="translate(8 -101)">
      <path d="M10 4q14 5 8-6l-7-2" stroke-width="3"/>
      <circle r="13" fill="var(--bg)"/><circle r="9" fill="var(--ink)"/>
    </g>
    <g transform="translate(-10 105) rotate(-16)">
      <rect x="-11" y="-18" width="22" height="36" fill="var(--bg)" rx="4"/>
      <path d="M-4 13H4"/>
    </g>
    ${seat(-48, "var(--muted)", `<path d="M-23-150q-14-17 2-26q8-15 18-6q22-10 28 12q7 14-3 23l-6-11q-13 11-31 1Z" fill="var(--ink)"/>`, pair)}
    ${seat(
      48,
      "var(--blue)",
      `
      <circle cy="-180" r="14" fill="var(--ink)"/>
      <path d="M-23-145q-12-34 20-35q32-2 27 35q-14-4-25-15q-9 11-22 15" fill="var(--ink)"/>
      <path d="M-20-143h15q-1 12-11 7zM20-143H5q1 12 11 7ZM-5-142H5" fill="var(--paper)"/>`,
      `
      <path d="M-46-170Q-65-166-51-93L-31-93L-31-144M46-170Q69-159 47-107L26-112L33-145"/>
      <path d="M-50-93l1 15q0 9 9 13q9 5 8-3l-4-8q12 6 6-4l-5-13ZM30-111l-12 12q-8 10 0 13q10 3 25-22Z" fill="var(--bg)"/>`,
    )}
    ${seat(132, "url(#aspire-stripes)", `<path d="M-22-148Q-38-173-15-180Q15-193 26-168L23-147Q14-164-8-155Z" fill="var(--ink)"/>`, pair)}
    ${seat(
      -132,
      "var(--bg)",
      `<path d="M-23-145q-10 0-7-15q-6-14 8-19q5-14 17-7q10-10 19 1q15-4 16 12q10 10 0 17q3 11-8 12l-4-12q-10 7-18 1q-9 6-18-1Z" fill="var(--ink)"/>`,
      `
      <path d="M-46-170Q-65-158-52-111L-29-109L-31-145M46-170Q67-158 51-105L30-106L33-145"/>
      <path d="M-50-110q4 23 28 25q12-4-9-23ZM33-106l-14 21q-5 11 5 10q11-2 24-30Z" fill="var(--bg)"/>
      <path d="M36-98L7-70" stroke="var(--blue)" stroke-width="4"/>`,
    )}
    <g class="table-voices">
      <path d="M-29-27h32q12 0 12 12v13q0 12-12 12h-20l-13 10V10q-11 0-11-12v-13q0-12 12-12Z" fill="var(--bg)"/>
      <path d="M-30-14H2M-30-6H-12"/>
      <path d="M4-9h24q13 0 13 13v10q0 12-12 12v10L16 26H4q-12 0-12-12V4Q-8-9 4-9Z" fill="var(--blue)" stroke="var(--blue)"/>
      <path d="M5 8h23" stroke="var(--bg)" stroke-width="4" stroke-dasharray=".1 10"/>
    </g>
  </svg>`;
}

export function aspireViews(data, lang, url) {
  const text = (pair) => pair[lang];
  const program = `<span lang="en">${data.program}</span>`;
  const home = `<section id="aspire" class="section aspire-preview" aria-labelledby="aspire-title">
    <h2 id="aspire-title">${text(data.homeTitle)}</h2>
    <div><p>${text(data.preview)}</p><a href="${url("/about/")}#aspire">${text(data.action)} →</a></div>
  </section>`;
  const lessons = data.lessons
    .map(
      (item) => `<details>
    <summary>${text(item.title)}</summary>
    <div><p>${text(item.reflection)}</p><p>${text(item.practice)}</p></div>
  </details>`,
    )
    .join("");
  const about = `<section id="aspire" class="section aspire-story" aria-labelledby="aspire-title">
    <div class="aspire-copy">
      <div class="aspire-program">${program}</div>
      <h2 id="aspire-title">${text(data.title)}</h2>
      <p>${text(data.intro)}</p>
      <p>${text(data.takeaway)}</p>
      <p>${text(data.direction)}</p>
    </div>
    <figure>${roundTable()}</figure>
    <div class="lessons">${lessons}</div>
  </section>`;
  return { home, about };
}
