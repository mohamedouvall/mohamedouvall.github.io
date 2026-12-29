# Mohamedou Vall · Engineering portfolio

[English](https://mohamedouvall.github.io/) · [Türkçe](https://mohamedouvall.github.io/tr/) · [CV](https://mohamedouvall.github.io/cv/)

On Gazi University’s football pitch, my teammate and I watched two blue boxes appear around us. The Jetson Nano on our [search and rescue UAV](https://mohamedouvall.github.io/projects/search-rescue-uav/) had spotted us from the air.

That flight is where my portfolio starts. You can also [test a boost converter in simulation](https://mohamedouvall.github.io/projects/pid-boost-converter/), [explore a signal’s harmonics](https://mohamedouvall.github.io/projects/fourier-transform-visualizer/), or [find the discount that turns a sale into a loss](https://mohamedouvall.github.io/projects/sellerlens/).

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost:4173](http://localhost:4173). Run `npm run build` after edits and `npm run preview` to serve the built site.

Both languages use the same [content](src/content). My Node.js generator combines [pages](src/pages), [layouts](src/layouts) and [components](src/components) with [styles](src/styles) and [interactive demos](src/scripts).

GitHub Actions checks pull requests and publishes the static site to GitHub Pages after each successful push to `main`. The [workflow](.github/workflows/pages.yml) also supports manual releases.
