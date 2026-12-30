# Grow Pi Guide

Independent Pi ecosystem directory using Cloudflare Workers Static Assets.

## Cloudflare deployment
Connect this repository through **Create application → From Git repository**.
- Project name: `grow-pi-guide`
- Build command: leave blank
- Deploy command: `npx wrangler deploy`
- Static site files are in `site/`; `wrangler.jsonc` configures the Worker and assets.

## Pi Mainnet authentication
The Worker provides `POST /api/auth/pi`, which verifies the Pi SDK access token with Pi Platform API `/v2/me`, and `GET /api/session` and `POST /api/logout`. It does not request payment scope or handle payments.

Before enabling login, add a Worker secret named `SESSION_SECRET` with at least 32 random characters in Cloudflare settings. Never commit or share the secret. The frontend Pi SDK login flow is not yet enabled; do not advertise sign-in as active until the registered Mainnet app and Pi Browser flow have been tested end-to-end.

## Current limitations
- GitHub Pages remains the existing fallback.
- `backend/` is a reference Express starter; Cloudflare uses `worker.js`.
- Ratings and persistent user accounts are not implemented.
- Grow Pi Guide is independent and is not affiliated with Pi Network.
