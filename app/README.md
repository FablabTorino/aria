# Airò web app (prototype)

Single-board air quality app for Home Assistant (`sensor.aria_*`).

## Setup

```
npm install
```

Create `.env.local` (gitignored):

```
HA_URL=http://ha.38c.it:8123
HA_TOKEN=<long-lived access token>
```

Create the token in HA: Profile -> Security -> Long-lived access tokens.
Then `npm run dev`. The dev server proxies `/api` to HA and injects the token.
`npm run dev` fails at startup if `HA_URL` or `HA_TOKEN` is missing.

## Build and deploy

Every push to `master` that touches `app/` builds and deploys to GitHub Pages
(`.github/workflows/app-pages.yml`): https://fablabtorino.github.io/aria/

The build bakes in `HA_URL` (repo variable `HA_URL`, Settings -> Secrets and
variables -> Actions -> Variables). It must be HTTPS: the page is HTTPS, and the
browser blocks calls to plain HTTP.

HA must allow calls from the Pages origin. In `configuration.yaml`:

```yaml
http:
  cors_allowed_origins:
    - https://fablabtorino.github.io
```

Local build: `npm run build` (reads `HA_URL` from `.env.local`). `npx vite preview`
serves it, calling HA directly; add `http://localhost:4173` to
`cors_allowed_origins` to use it.

## First open on the phone

Paste the token in the prompt, then use Add to Home Screen.

To change the token: My device (top-right icon) -> "Forget token", or clear the site data.

## Caveats

- The site is public, but it contains no secrets. The token is stored only in
  the browser (`localStorage`, key `airo.haToken`).
- Every FablabTorino project page shares the `fablabtorino.github.io` origin, so
  their scripts can read that `localStorage`. A custom domain would isolate it.
- On iOS, an app added to the Home Screen has its own storage, so it asks for the token once more on first launch from the icon.
