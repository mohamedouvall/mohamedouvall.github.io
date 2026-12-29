# Mohamedou Vall — engineering portfolio

[English](https://mohamedouvall.github.io/) · [Türkçe](https://mohamedouvall.github.io/tr/)

A bilingual static site about my engineering projects, industrial experience and education. Node.js builds each page from the content in `src/content`. Both languages share the same project collection.

## Local development

Use Node.js 24 and npm. Install development dependencies so Sharp can prepare the photos and social preview images.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:4173. Run the build again after edits. The release checks use the same environment as the build.

```sh
npm run typecheck
npm run lint
npm run build
npm run check:release
```

With Playwright and Chromium installed, run `npm run check:browser` for bilingual layout, navigation and video checks. Set `PLAYWRIGHT_PATH` and `CHROME_PATH` if the installations are outside the project.

## GitHub Pages

The links and assets start at the site root. The target is the [GitHub user site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) for `mohamedouvall`.

1. Use the repository `mohamedouvall/mohamedouvall.github.io` with default branch `main`. GitHub Free requires a public repository for Pages. Keep personal source material, review outputs and application-specific CVs out of version control.
2. Place the reviewed source files at the repository root, including `.github/workflows/pages.yml`. The root should contain `package.json`. The workflow builds the site from source.
3. In **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. Leave the custom domain empty.
4. Pushes and pull requests to `main` run the checks without publishing. To release an approved revision, open **Actions → Portfolio on GitHub Pages → Run workflow**, choose `main` and run it. The deployment job only runs in the named repository after the checks pass. It publishes only `dist/` using GitHub's built-in token.
5. Check the deployment URL, both language versions, a project deep link, both PDF downloads, video seeking, the custom 404 page and [sitemap](https://mohamedouvall.github.io/sitemap.xml). For a rollback, revert the affected change on `main`, review it and run the workflow again.

The deployment uses `SITE_URL=https://mohamedouvall.github.io` for canonical URLs, language alternates, social previews and the sitemap. Local builds default to this same origin. The sitemap lists 26 public pages. Four upcoming project routes and the 404 page stay excluded. For a local preview without indexing or a sitemap, set `DEPLOY_ENV=preview` for both the build and the release check.

[GitHub Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## Structure
- src/content contains separate bilingual records for identity, biography and education, experience, research, leadership, philosophy, skills, contact and CV.
- src/content/projects holds one record per project.
- src/project.ts defines the project schema.
- src/introduction.mjs and src/airframe.mjs render the homepage introduction and UAV illustration. The bilingual descriptions live in src/content/profile.json. src/home.mjs groups the other featured projects, internship lessons and personal story.
- src/art.mjs provides the signal surface. src/illustrations.mjs provides project plates and the mountain. src/editorial.mjs renders shared sections and src/demos.mjs renders project controls.
- scripts/build.mjs composes pages and locale paths.
- public contains styles, interaction logic and local project media.
- scripts/serve.mjs serves the production output locally.

## Routes
Both English at / and Turkish at /tr/ include home, projects/, experience/, about/, cv/ and projects/{slug}/. Each project record defines its own slug. Unknown paths return the custom 404 page.
