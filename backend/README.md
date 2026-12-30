# Grow Pi Guide authentication backend starter

This is a backend starter, not a deployed service. GitHub Pages cannot run it.

## Requirements

- Node.js 20+
- A backend host with HTTPS and environment-variable secrets
- Exact production origin in `SITE_ORIGIN`
- A random `SESSION_SECRET` of at least 32 characters

## Run locally

```sh
cd backend
npm install
cp .env.example .env
# Set SITE_ORIGIN and a unique SESSION_SECRET in your environment
npm start
```

## Endpoints

- `POST /api/auth/pi` — accepts the Pi SDK access token, verifies it with Pi Platform API `/v2/me`, and issues a Secure, HttpOnly, SameSite=Lax session cookie.
- `GET /api/session` — returns the signed-in username for a valid session.
- `POST /api/logout` — clears the session cookie.
- `GET /health` — health check.

The browser must send credentials for session requests. Configure the exact site origin only; do not use wildcard CORS. Do not log access tokens or commit secrets.

## Before production

This starter still needs a security review and deployment-specific hardening, including CSRF protection appropriate to the final frontend integration, monitoring, abuse controls and a tested logout/session lifecycle. Do not enable a login button until the service is deployed on HTTPS and verified in Pi Browser against the registered Mainnet app. No payments scope or payment API is used.
