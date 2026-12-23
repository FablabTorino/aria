# Airò web app (prototype)

Mock app for one air quality board in Home Assistant (`sensor.aria_*`).

Live from HA: home, reading detail, My device, sensor info (status, last
reading), the first device in the profile, the place sheet on the map. Everything
else is a clickable mock: onboarding, profile, notifications, map and search,
Discover, survey. Controls there keep their state only while the screen is open;
dead ends say "Not in this prototype".

The mockups' sensors (PMS5003, ENS160 + AHT20, ZE08-CH2O) are replaced by the
board's real ones: PMS5003, SCD41, SGP30 (CO₂ where the design shows formaldehyde).
Module life, running time and recalibration are mock values (`src/modules.ts`).

The map uses OpenStreetMap tiles, greyed in CSS.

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

Paste the token in the prompt, then add it to the home screen (Safari: Share ->
Add to Home Screen; Chrome: menu -> Add to Home screen / Install app). It opens
full screen, without the browser bar (`public/manifest.webmanifest`, `display:
standalone`). `public/sw.js` only makes it installable: it caches nothing, so a
new deploy shows up on the next launch. The first launch
shows the mock onboarding (Login / Register -> Connect your Airò); Profile ->
Log out shows it again.

To change the token: Profile (top-right icon) -> "Forget Home Assistant token",
or clear the site data.

## Caveats

- The site is public, but it contains no secrets. The token is stored only in
  the browser (`localStorage`, key `airo.haToken`).
- Every FablabTorino project page shares the `fablabtorino.github.io` origin, so
  their scripts can read that `localStorage`. A custom domain would isolate it.
- On iOS, an app added to the Home Screen has its own storage, so it asks for the token once more on first launch from the icon.
