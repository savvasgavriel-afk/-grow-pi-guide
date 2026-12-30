# Pi Sign-In backend — implementation plan

## Current state
Grow Pi Guide is hosted as a static GitHub Pages site. Static hosting cannot securely keep a Pi Server API Key or run server-side token verification. Therefore Pi Sign-In must remain disabled until a backend is deployed.

## Official Pi authentication flow
1. Load https://sdk.minepi.com/pi-sdk.js in the frontend.
2. Initialize the SDK with version 2.0 and production mode only for the registered Mainnet app.
3. Call Pi.authenticate with the minimum required scope (username only for this directory).
4. Send only the returned accessToken to the backend over HTTPS.
5. The backend calls GET https://api.minepi.com/v2/me with Authorization: Bearer <accessToken>.
6. Trust only the UID and username returned by the Pi Platform API, not the unverified frontend user object.
7. Create an app session using secure, HttpOnly, SameSite cookies. Never expose the Server API Key in browser code or commit it to Git.

## Required before activation
- Confirm the exact Mainnet app registration in the Pi Developer Portal.
- Confirm the production domain configured for that app.
- Provision a backend host with HTTPS and environment-variable secrets.
- Store PI_SERVER_API_KEY only in backend environment settings.
- Implement token verification, session issuance, logout, CSRF protections, rate limiting, and minimal logging.
- Test in the Pi Browser and verify the production app URL before enabling the login button.

## No payments
Grow Pi Guide does not need payments or the payments scope for its directory features. Do not request the payments scope.

## Hosting note
GitHub Pages serves static files only. It cannot run Express/Node server code. A separate backend host is required. Do not claim Pi Sign-In is active until the complete server verification flow has been deployed and tested.

## Official references
- Authentication: https://developers.minepi.com/docs/authenticate-user/Authentication
- SDK reference: https://developers.minepi.com/docs/api-reference/SdkReference
- Platform API: https://developers.minepi.com/docs/api-reference/Platform
- Register app: https://developers.minepi.com/docs/build-first-app/RegisterApp
