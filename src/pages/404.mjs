export function notFound(profile, monogram) {
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>404 | ${profile.name}</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/editorial.css">
<main class="lost"><a class="logo" aria-label="MV · Home" href="/">${monogram}</a><p>404</p>
<h1>Page not found</h1><a href="/">Home →</a><a href="/projects/">Projects →</a>
<section class="section" lang="tr"><h2>Sayfa bulunamadı</h2><a href="/tr/">Ana sayfa →</a><a href="/tr/projects/">Projeler →</a></section></main></html>`;
}
