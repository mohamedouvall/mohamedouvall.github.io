import { metadata } from "./metadata.mjs";

function linkArrows(html) {
  const offsets = { "↗": [2, -2], "→": [3, 0], "↓": [0, 3], "↑": [0, -3] };
  return html
    .replace(/(<a [^>]+>)← /gu, '$1<i class="link-arrow back-arrow" aria-hidden="true">←</i>')
    .replace(/ ([↗→↓↑])<\/a>/gu, (_, arrow) => {
      const [x, y] = offsets[arrow];
      return `<i class="link-arrow" aria-hidden="true" style="--dx:${x}px;--dy:${y}px">${arrow}</i></a>`;
    });
}

export function siteLayout({ tr, data, collection, sizeMedia, monogram }) {
  const { profile } = data;
  const t = (a, b) => (tr ? b : a),
    base = tr ? "/tr" : "",
    url = (p) => base + p;
  const names = [
      t("Home", "Ana sayfa"),
      t("Projects", "Projeler"),
      t("Experience", "Deneyim"),
      t("About", "Hakkımda"),
      "CV",
    ],
    paths = ["/", "/projects/", "/experience/", "/about/", "/cv/"];
  const link = (p, s) => '<a href="' + url(p) + '">' + s + "</a>";
  const detail = (p) => "/projects/" + p.slug + "/";
  const researchPath = detail({ slug: data.research.project });

  function render(route, title, body, { noindex = false, assets = "" } = {}) {
    const language = (code, label) => {
      const short = code.toUpperCase();
      if (code === t("en", "tr"))
        return `<span lang="${code}" aria-current="true">${short}</span>`;
      const href = (tr ? "" : "/tr") + route;
      return `<a lang="${code}" hreflang="${code}" href="${href}" aria-label="${short} · ${label}" title="${label}">${short}</a>`;
    };
    const tools = `<aside>
      <div class="languages" role="group" aria-label="${t("Language", "Dil")}">
        ${language("en", "Switch to English")}${language("tr", "Türkçeye geç")}
      </div>
      <button type="button" id="theme" aria-label="${t("Dark mode", "Koyu tema")}" aria-pressed="false">
        <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
          <path class="moon" d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>
          <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g>
        </svg>
      </button>
    </aside>`;
    const portfolio = paths.includes(route);
    const isAbout = route === paths[3];
    const withExperience = [paths[0], paths[2], paths[4]].includes(route);
    const nav = paths
      .map(
        (p, i) =>
          "<a " +
          (route === p || (i === 1 && route.startsWith(p))
            ? 'aria-current="page"'
            : "") +
          ' href="' +
          url(p) +
          '">' +
          names[i] +
          "</a>",
      )
      .join("");
    const project = collection.find(p=>detail(p)===route);
    const description = project?.summary || profile.meta[route.split("/")[1]]?.[tr] ||
      (isAbout ? data.biography.story[tr] : profile.intro[tr]);
    const cover = project?.cover || "/signal.png";
    const poster = body.match(/<video [^>]*poster="([^"]+)"/)?.[1];
    return '<!doctype html><html lang="' +
        t("en", "tr") +
        '"><meta charset="utf-8"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="viewport" content="width=device-width, initial-scale=1">' +
        (poster ? '<link rel="preload" as="image" fetchpriority="high" href="' + poster + '">' : "") +
        metadata({route,tr,profile,title:route === "/" ? profile.role[tr] : title,description,noindex,cover}) +
        '<script>try{if(localStorage.theme==="dark")document.documentElement.classList.add("dark")}catch{}</script>' +
        '<noscript><style>#menu,#theme,.leaders,.signal-tools,#plot canvas{display:none!important}header .bar{height:auto;flex-wrap:wrap}header .bar nav{display:flex;order:4;flex-wrap:wrap;width:100%;gap:12px}header{position:static}</style></noscript>'+
        '<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/editorial.css">' +
        (withExperience ? '<link rel="stylesheet" href="/experience.css">' : "") +
        (route === paths[4] || route === "/" ? '<link rel="stylesheet" href="/career.css">' : "") +
        (isAbout || route === "/" ? '<link rel="stylesheet" href="/about.css">' : "") +
        (isAbout ? '<script defer src="/about.js"></script>' : "") +
        assets +
        '<link rel="preload" as="font" crossorigin href="/fonts/dm-sans-latin-wght-normal.woff2"><link rel="stylesheet" href="/navigation.css" media="screen">' +
        (portfolio ? '<link rel="stylesheet" href="/folio.css" media="screen"><script defer src="/folio.js"></script>' : "") +
        (route === paths[1] ? '<link rel="stylesheet" href="/project-index.css">' : "") +
        (route === "/" ? '<link rel="stylesheet" href="/home-motion.css" media="screen">' : "") +
        '<script defer src="/ui.js"></script><body id="top"><a class="skip" href="#main">'+t("Skip to content","İçeriğe geç")+'</a><header><div class="bar"><a class="logo" aria-label="MV. '+names[0]+'" href="' +
        url("/") +
        '">' + monogram + '</a><button id="menu" aria-controls="nav" aria-label="' +
        t("Navigation menu", "Gezinme menüsü") +
        '" aria-expanded="false"><i></i><i></i></button><nav id="nav">' +
        nav + link("/#contact",t("Contact","İletişim")) +
        '</nav>' + tools + '</div></header><main id="main" tabindex="-1">' +
        linkArrows(sizeMedia(body)) +
        "</main><footer>© " +
        profile.name +
        (route === "/" ? "" : link("/#contact", t("Contact","İletişim"))) +
        '<a href="#top">' +
        linkArrows(t("Back to top", "Başa dön") + " ↑</a>") +
        "</footer></body></html>";
  }
  return { render, t, url, names, paths, link, detail, researchPath };
}
