const SESSION_COOKIE = "growpi_session";
const SESSION_TTL = 60 * 60 * 8;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function cookieValue(request, name) {
  const raw = request.headers.get("Cookie") || "";
  const item = raw.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : null;
}
function b64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function unb64(value) {
  const normal = value.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(normal + "=".repeat((4 - normal.length % 4) % 4)), c => c.charCodeAt(0));
}
async function signature(secret, value) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
async function createSession(user, secret) {
  const payload = b64(new TextEncoder().encode(JSON.stringify({
    uid: user.uid, username: user.username, exp: Math.floor(Date.now() / 1000) + SESSION_TTL
  })));
  return payload + "." + b64(await signature(secret, payload));
}
async function getSession(request, secret) {
  const value = cookieValue(request, SESSION_COOKIE);
  if (!value || !secret) return null;
  const [payload, mac] = value.split(".");
  if (!payload || !mac) return null;
  try {
    const expected = await signature(secret, payload);
    const actual = unb64(mac);
    if (expected.length !== actual.length) return null;
    let mismatch = 0;
    for (let i = 0; i < expected.length; i++) mismatch |= expected[i] ^ actual[i];
    if (mismatch) return null;
    const data = JSON.parse(new TextDecoder().decode(unb64(payload)));
    if (!data.uid || !data.username || !Number.isInteger(data.exp) || data.exp <= Math.floor(Date.now() / 1000)) return null;
    return { uid: data.uid, username: data.username };
  } catch { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) return json({ error: "Origin not allowed." }, 403);

    if (url.pathname === "/api/auth/pi" && request.method === "POST") {
      if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return json({ error: "Authentication is not configured yet." }, 503);
      if (origin !== url.origin) return json({ error: "Origin required." }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
      const accessToken = body?.accessToken;
      if (typeof accessToken !== "string" || accessToken.length < 10 || accessToken.length > 4096) return json({ error: "A valid Pi access token is required." }, 400);
      try {
        const response = await fetch("https://api.minepi.com/v2/me", {
          headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" },
          signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) return json({ error: "Pi authentication could not be verified." }, 401);
        const payload = await response.json();
        const user = payload?.user || payload;
        if (typeof user?.uid !== "string" || typeof user?.username !== "string") return json({ error: "Pi returned an incomplete user profile." }, 401);
        const session = await createSession(user, env.SESSION_SECRET);
        return json({ authenticated: true, user: { username: user.username } }, 200, {
          "Set-Cookie": SESSION_COOKIE + "=" + encodeURIComponent(session) + "; Path=/; Max-Age=" + SESSION_TTL + "; HttpOnly; Secure; SameSite=Lax"
        });
      } catch { return json({ error: "Pi verification service is temporarily unavailable." }, 502); }
    }

    if (url.pathname === "/api/session" && request.method === "GET") {
      const user = await getSession(request, env.SESSION_SECRET);
      return user ? json({ authenticated: true, user: { username: user.username } }) : json({ authenticated: false }, 401);
    }
    if (url.pathname === "/api/logout" && request.method === "POST") {
      if (origin !== url.origin) return json({ error: "Origin required." }, 403);
      return json({ authenticated: false }, 200, {
        "Set-Cookie": SESSION_COOKIE + "=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax"
      });
    }
    if (url.pathname === "/signin/callback") return env.ASSETS.fetch(new Request(new URL("/index.html", url.origin), request));
    if (url.pathname === "/health") return json({ ok: true });
    return env.ASSETS.fetch(request);
  }
};
