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

```
npm run build
```

Copy `dist/` to HA `config/www/airo/` via SSH/scp, or upload with the File editor
or Studio Code Server add-on. The app is then at
`http://ha.38c.it:8123/local/airo/index.html`.

To check a build locally: `npx vite preview` (proxies `/api` to `HA_URL` without
a token, so the app uses the token pasted in the prompt).

## First open on the phone

Paste the token in the prompt, then use Add to Home Screen.

To change the token: Profile -> "Forget token", or clear the site data.

## Caveats

- The token travels in clear until HA has HTTPS.
- Files in `www/` are public, but they contain no secrets. The token is stored
  only in the browser (`localStorage`, key `airo.haToken`).
- On iOS, an app added to the Home Screen has its own storage, so it asks for the token once more on first launch from the icon.
