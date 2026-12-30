# @unidancing/app

The UniDancing web app is an Ember application built with **Vite** (Embroider
v4, compatless/strict mode). Pages are prerendered at build time via
[vite-ember-ssr](https://github.com/evoactivity/vite-ember-ssr) (SSG only, no
server runtime; the static `dist/` is deployed to Cloudflare Pages).

Content lives as markdown/JSON files in the repo-root `content/` directory and
is edited through [Sveltia CMS](https://sveltiacms.app/). The admin UI is
served by the web app itself (`web/public/admin`, like Tina was before). The
app reads content through [warp-drive](https://warp-drive.io/) from generated
JSON:API documents.

## The content pipeline

- `web/lib/content/` parses the repo-root `content/**` tree into JSON:API
  documents (the
  schema mapping lives in `collections.ts`). Rich-text fields stay raw
  markdown; the `Markdown` component renders them with `marked`. References
  store bare entry slugs (file basename) and are resolved inline by the
  generator, so related entries arrive embedded in the parent record.
- The `createContentApi` vite plugin serves those documents:
  - dev: middleware answers `/content/*.json` straight from disk (re-read on
    change), so `pnpm dev` needs no separate content server;
  - build: emits them into `dist/content/` so the deployed site can serve
    client-side navigation;
  - SSG: the renderer skips HTTP entirely and reads them in-process
    (`src/app-ssr.ts`).
- `web/src/support/content/` is the app-facing wiring: the warp-drive store
  (`AppStore`, LegacyMode + JSON:API cache), the `Markdown` component, the
  request-builder factories, and the shared `Maybe`/`LinkItem` primitives. The
  store registers as `service:store`; each domain declares its own builders
  (e.g. `skills/-queries.ts` exports `getSkills()`/`getSkill(id)`) over its own
  `domain-objects.ts` types, and routes fetch through the `<Request />`
  component or the imperative `store.request` + `getRequestState` API.

## SSR caching

Content documents are static files, so there is no special hydration payload:

1. During prerendering the store's content handler serves each `/content/*.json`
   request from the parsed files in-process (`src/app-ssr.ts`); no HTTP.
2. In the browser the content handler is inactive, so requests fall through to a
   plain `fetch` of the deployed `/content/*.json` files, which are immutable per
   deployment and CDN-cached.
3. warp-drive's request cache dedupes repeated requests within a session.

Because the document map is built once per SSG worker, a store shared across
route renders stays warm; the cache policy is the warp-drive default.

## Prerequisites

- [Git](https://git.com/)
- [Node.js](https://nodejs.org/) >= 22 (see `.node-version` at the repo root)
- [pnpm](https://pnpm.io/)
- [Playwright chromium](https://playwright.dev/) (for the test suite — `pnpm exec playwright install chromium`)

## Running / Development

From `web/`:

```sh
pnpm dev            # Vite dev server; /content/*.json served from disk
```

- Visit your app at [http://localhost:4200](http://localhost:4200).
- Run the tests with `pnpm test:watch` (vitest UI). Tests live in `tests/` and
  run in vitest browser mode (chromium via playwright).
- The Sveltia admin ships from this package too: `pnpm dev` serves it at
  [http://localhost:4200/admin/](http://localhost:4200/admin/) (`vite.config.ts`
  vendors the Sveltia bundle from `node_modules` into `public/admin/` on each
  dev/build). Editing content locally needs no GitHub at all — click "Work with
  Local Repository" and pick the repo root (`unidancing/`); Sveltia reads and
  writes `content/**` straight from disk via the File System Access API
  (Chromium only). To edit through GitHub instead, sign in with GitHub — see
  the Deploying section for the OAuth relay and publish flow.

### Configuration

There is no `config/environment.js`; the app config is a regular module in
`app/config/environment.ts`. Runtime-configurable values come from `.env`
files via Vite (see `envPrefix` in `vite.config.ts`; `YOUTUBE_API_KEY` is
exposed from `.env`).

### Building / Prerendering

```sh
pnpm build          # vite build, includes SSG prerendering
```

`vite build` in production mode:

1. enumerates the content routes at build time by walking the repo-root
   `content/`
   (see `findRoutes()` in `vite.config.ts`);
2. emits every JSON:API document into `dist/content/`;
3. renders every route with `vite-ember-ssr` (happy-dom, no FastBoot), awaiting
   the in-process content requests until each route settles, and writes
   `<route>/index.html` into `dist/`.

No CMS credentials are needed for the build; the content files are in the
repository.

### Linting

```sh
pnpm lint           # oxlint + oxfmt (js/ts/json), eslint (gts), stylelint, glint
pnpm lint:fix
```

### Code Generators

The classic `ember generate` generators no longer apply. Files are plain ES
modules; copy an existing route/component/service as a template.

## Architecture notes

- **Compatless Embroider** — no `ember-cli-build.js`; the app boots through
  `src/entry.ts` and uses `ember-strict-application-resolver` (`src/app.ts`).
  Services looked up by string (`@service declare …`) must be registered in
  that modules map.
- **Data layer** — a single warp-drive store (`service:store`, defined in
  `src/support/content/-store.ts`, exported from `src/services/store.ts`). No
  other app services. Content is the only warp-drive-backed domain.
- **Server-render detection** — `isSSR()` from `#support/utils` is backed by a
  flag that only `src/app-ssr.ts` (the SSG entry) sets; the content handler is
  active only when that entry has installed a source.
- **Theming** — design tokens from `@unidancing/theme` are processed by
  `@theemo/vite` (see `vite.config.ts`).

## Deploying

- Site + CMS admin: Cloudflare Pages, static output from `web/dist` (the admin
  ships in `dist/admin` from `web/public/admin`). `<route>/index.html` per
  prerendered page, SPA fallback for app routes like `/training/*`; Cloudflare
  Pages serves `/admin/` as a directory index natively.
- GitHub sign-in for the admin: the `gatekeeper` Worker (`connect.unidancing.art`)
  hosts the OAuth relay at `/sveltia` (a port of sveltia-cms-auth) plus the
  Spotify relay; deployed with `pnpm deploy` from `gatekeeper/`. It needs the
  `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` Worker secrets from a GitHub App
  installed on this repo only, with redirect URI
  `https://connect.unidancing.art/sveltia/callback`.
- Publishing: Sveltia runs in `preview` mode — each save opens a draft PR on a
  `cms/*` branch, reviewed via its Pages deploy preview; publishing merges it
  into `main`, which rebuilds the production site. Editors therefore need write
  access on the repo (GitHub access is the gate).

## Further Reading / Useful Links

- [ember.js](https://emberjs.com/)
- [Vite build tooling guide](https://guides.emberjs.com/release/build-tools/vite/)
- [Embroider](https://github.com/embroider-build/embroider)
- [vite-ember-ssr](https://github.com/evoactivity/vite-ember-ssr)
- [warp-drive](https://warp-drive.io/)
- [Sveltia CMS](https://sveltiacms.app/)
- Development Browser Extensions
  - [ember inspector for chrome](https://chrome.google.com/webstore/detail/ember-inspector/bmdblncegkenkacieihfhpjfppoconhi)
  - [ember inspector for firefox](https://addons.mozilla.org/en-US/firefox/addon/ember-inspector/)
