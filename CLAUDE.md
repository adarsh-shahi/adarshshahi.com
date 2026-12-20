# adarshshahi.com

Personal website for Adarsh Shahi. Plain HTML, CSS and JavaScript with no build step:
`index.html`, `styles.css`, `script.js`, `sky.js`, `favicon.svg`.

## Git workflow (always follow)

For every change, however small:

1. Start a new branch from the latest `main` (`git fetch origin main && git checkout -b <branch> origin/main`).
2. Commit the change on that branch and push it.
3. Open a pull request into `main`.
4. Merge the pull request into `main` (squash merge).

Never commit or push directly to `main`.

## Deployment

Vercel project `my-site` (team "adarshshahi's projects") serves `www.adarshshahi.com`;
`adarshshahi.com` redirects to it. It is the only Vercel project linked to this repository.
Production deploys from `main` (set in Vercel under Settings → Environments → Production →
Branch Tracking), so a merged pull request goes live automatically. Pull request branches
get preview deployments.

## Design notes

- "Paper & Ink, minimal": cream background, Instrument Serif + Geist, pastel accents
  (peach, lilac, sage, butter) used sparingly.
- The site always opens in light mode. The toggle switches to dark for the current
  visit only. The theme lives in `data-mode` on `<html>`; colours are plain CSS values
  (not `light-dark()`), so a host page that forces `color-scheme` or `data-theme`
  can't override them.
- The hero sits on a live sunset sky: realistic, slowly drifting orange-lit clouds drawn
  with a WebGL shader in `sky.js` (a CSS gradient is the fallback). Adarsh wants real-looking
  clouds here, not cartoon ones. Hero text and the nav at the top are light on the sky.
- The cartoon stickman of Adarsh (white round head, curly brown hair, yellow hoodie, smug
  smirk) appears in the hero and the about section; his head is one shared SVG (`#me-head`).
- Respect `prefers-reduced-motion`: every animation is turned off under it (the sky draws
  one still frame).
