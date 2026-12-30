# Remaining production setup

The Cloudflare Worker and static site have been deployed. The public site is:
https://grow-pi-guide.savvasgavriel.workers.dev/

## Pi Sign-in is not enabled yet

The current Pi developer documentation describes Pi Sign-in as an OAuth flow. It requires a registered Pi app, a verified production domain, a public OAuth Client ID, and a registered callback URI. Those values are created inside the Pi Developer Portal and cannot be guessed or generated from this repository.

Required values/actions in Pi Browser:
1. Open `pi://develop.pinet.com` and register the Grow Pi Guide app on **Pi Mainnet**.
2. Set the app URL to `https://grow-pi-guide.savvasgavriel.workers.dev`.
3. Complete App Domain verification. Pi Portal provides a unique validation key; publish that exact key at `/validation-key.txt` and then verify the domain.
4. Enable Pi Sign-in and copy the OAuth Client ID.
5. Register this exact callback URI: `https://grow-pi-guide.savvasgavriel.workers.dev/signin/callback/`.

Do not send any private wallet passphrase or seed phrase. The OAuth Client ID is public, but the domain validation key is unique to the app and should be handled carefully.

## Cloudflare Worker secret

In Cloudflare → Workers & Pages → grow-pi-guide → Settings → Variables and Secrets, add a secret:
- Name: `SESSION_SECRET`
- Value: a newly generated random secret of at least 32 characters

Do not put the value in GitHub or in chat.

## Ratings

`database/schema.sql` defines the D1 tables for one rating per Pi UID per app, pending moderation, and abuse reports. Ratings are not live until a D1 database is created, the schema is applied, the DB binding is named `DB`, and the API routes plus moderation workflow are deployed. This prevents fake or unverified browser-only ratings.
