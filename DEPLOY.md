# ZainVerse 2.0 — deploy notes

## What is in this folder

- `index.html`, `src/`, `worker/`, `.sites-manifest.json`, `package.json` — the full site.
- `public/` — images and thumbnails (large binaries; add via git push, not the web editor).

## Run locally

```bash
npm install
npm run dev
```

Open the printed URL. The admin dashboard is at `#admin` (password `Zain@123` once set).

## Deploy

This site is built for Freebuff Sites. To publish, upload the folder to a new Site project and click Deploy. The worker (`worker/index.js`) is the Cloudflare Worker backend; bind a KV namespace named `ZAINVERSE_KV`.

## Secrets (set in Sites → Secrets)

- `TOKEN_SECRET` — any long random string.
- `OPENAI_API_KEY` — optional, for the AI helper.
- `RESEND_API_KEY` — optional, for broadcast emails.
- `MAIL_FROM` — optional sender address.

## Custom domain

Point a CNAME at `zainverse-vault-yhxvdh.freebuff.site` (or your deployed host) from your DNS provider.
