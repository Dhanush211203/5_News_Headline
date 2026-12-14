# 🗞️ 5 Headlines a Day

A minimalist news app that shows **5 headlines per category** — General, Technology, Sports, Business, plus BBC and CNN source pages. It resets at local midnight, has no accounts, and no infinite scroll.

## Features

- **Headline feed** — GNews top headlines, cached in `localStorage` per category per local day
- **Article pages** — summary, source image, publish date, link to the full story, share buttons, and related headlines
- **Search** — search headlines from the article page through the same server proxy
- **BBC / CNN pages** — filtered by GNews source (`bbc.com` / `cnn.com`), not unsupported categories
- **Dark mode** — toggle with persistence
- **Midnight countdown** — local-time reset
- **Responsive** — mobile and desktop
- **Server-side API key** — the browser never sees the GNews key
- **Mothership publishing** — when configured, published Mothership articles are listed on the site and open as on-site article pages

## How it works

- Astro 4 static site. Pages live in `src/pages`; shared markup, CSS, and app logic live in `src/layouts/Layout.astro`.
- The browser calls `/api/headlines` (Vercel) or `/.netlify/functions/headlines` (Netlify). Those serverless functions proxy `gnews.io` using the `GNEWS_API_KEY` environment variable.
- When Mothership is configured, the browser calls a same-origin serverless proxy that reads published posts from the Mothership WordPress-compatible API. The Mothership API key stays server-side; the browser never receives it.
- When Mothership is configured, the home page and matching category pages show up to 20 latest published posts. Cards open `/article/?slug=<slug>` and fetch full article content on demand.
- When Mothership is not configured, the existing home/BBC/CNN pages continue to show 5 GNews headlines. **Read More** opens `/article/?cat=<category>&id=<index>`.
- GNews article pages keep their existing per-category daily cache. Mothership article pages fetch by published slug, and search uses Mothership when configured (otherwise GNews).
- BBC/CNN requests use GNews's `sources` parameter (`bbc.com`, `cnn.com`).
- Output is static (`dist/`); the proxies are separate serverless functions.

## Project structure

```
api/headlines.js                Vercel serverless function
api/mothership-posts.js         Vercel proxy for published Mothership posts
netlify/functions/headlines.js  Netlify function
netlify/functions/mothership-posts.js Netlify proxy for published Mothership posts
lib/gnews-proxy.js              shared validation + proxy logic
lib/mothership-proxy.js         shared Mothership API proxy
src/pages/                      index, article, bbc, cnn
src/layouts/Layout.astro        CSS, app JS, article renderer, Identity init
public/identity.min.js          vendored Identity SDK
scripts/clean.mjs               removes dist before a build
scripts/smoke-test.js           build output / leak smoke checks
```

## Getting started

1. Use Node 20.3+.
2. Install dependencies:

   ```bash
   npm install
   ```

3. If using GNews fallback, set a GNews API key (free key at [gnews.io](https://gnews.io)). Export it or put it in `.env` (already gitignored):

   ```bash
   export GNEWS_API_KEY=your_key
   # or: GNEWS_API_KEY=your_key npm run dev
   ```

4. Start the dev server:

   ```bash
   npm run dev
   ```

### Connect published Mothership articles

Set these server-side environment variables in Vercel or Netlify (or in `.env` for local development):

```env
MOTHERSHIP_API_URL=https://your-mothership-platform.example
MOTHERSHIP_API_KEY=sk_live_your_site_scoped_read_key
```

Create the API key in Mothership for the test Site with only the `posts:read` permission. Use the platform's origin for `MOTHERSHIP_API_URL` (do not add `/api/wp/v2/posts`). The proxy requests only published posts. Keep the key in server environment variables; never use a `PUBLIC_` prefix. Redeploy the test site after changing deployment environment variables. If these variables are absent, the site keeps using GNews.

`npm run build` does not need the key because the output is static. The serverless functions need it at runtime. `npm run preview` serves static files only; use `npm run dev` (which includes a local proxy) or a deployed environment to exercise the proxy.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Astro dev server with a local `/api/headlines` proxy |
| `npm run build` | Static build (cleans `dist` first) |
| `npm run preview` | Serve the static build |
| `npm run test` | Run smoke checks against `dist/` |
| `npm run check` | Build + smoke checks |
| `npm run astro` | Pass through to the Astro CLI |

## Deploy

### Netlify

The included `netlify.toml` builds to `dist`, uses `netlify/functions`, and redirects `/article.html` to `/article/`. Set `GNEWS_API_KEY` in Netlify's environment variables.

### Vercel

Set `GNEWS_API_KEY` in Vercel's environment variables. `api/headlines.js` is deployed as the serverless function, and `vercel.json` redirects `/article.html` to `/article/`.

## Optional Identity SDK

The layout can initialize the vendored Identity SDK with:

- `PUBLIC_IDENTITY_API_URL` (default: `https://analytics.tigress.cloud`)
- `PUBLIC_IDENTITY_TOKEN`
- `PUBLIC_IDENTITY_SITE_CODE` (default: `newscode`)

If the token is not set, identity initialization is skipped and the rest of the app still works.

> **Privacy note:** `PUBLIC_*` values are embedded in the client bundle, and the Identity SDK calls its API from the browser. The token is therefore visible to clients. Treat it as a limited/public credential, rotate it if it has broad scope, and review the SDK's fingerprinting and cross-domain link-stitching behavior before production. If the token must remain secret, route the identity API through your own server instead.

## Smoke checks

`npm run test` verifies that the build contains the expected routes, that article links use `/article/`, that BBC/CNN initialize correctly, and that no client `config.js` or placeholder key remains. These are build/smoke checks, not a full browser test suite.

---

© 2026 · Made with ♥
