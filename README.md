# Mohamedou Vall · Engineering portfolio

I’m an electrical and electronics engineer based in Ankara. I build embedded systems that use computer vision to make sense of their surroundings.

**[View my portfolio →](https://mohamedouvall.github.io/)** · Available in English and Turkish

## Inside the portfolio

During a flight test on Gazi University’s football pitch, my teammate and I watched two blue boxes appear on the ground station screen. Our search and rescue UAV had spotted us both. A Jetson Nano processed the camera feed while a Pixhawk handled flight control.

You can watch that flight and compare my boost converter simulation with measurements from the prototype. SellerLens lets you experiment with discounts to find the point where shipping and marketplace fees turn a sale into a loss.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open `http://localhost:4173`. After edits, run `npm run build` and refresh the page.

Both languages share the records in `src/content`. The Node.js build generates static pages in `dist/`. GitHub Actions checks pull requests and publishes successful builds from `main` to GitHub Pages.
