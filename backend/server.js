import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import crypto from "node:crypto";

const app = express();
const PORT = Number(process.env.PORT || 3000);
const SITE_ORIGIN = process.env.SITE_ORIGIN;
const SESSION_SECRET = process.env.SESSION_SECRET;
const COOKIE_NAME = "growpi_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;

if (!SITE_ORIGIN || !SESSION_SECRET || SESSION_SECRET.length < 32) {
  throw new Error("Set SITE_ORIGIN and a SESSION_SECRET of at least 32 characters.");
}

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(express.json({ limit: "8kb" }));

app.use((req, res, next) => {
  const origin = req.get("origin");
  if ((req.method === "POST" && origin !== SITE_ORIGIN) || (origin && origin !== SITE_ORIGIN)) {
    return res.status(403).json({ error: "Origin not allowed." });
  }
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", SITE_ORIGIN);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
  }
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return res.sendStatus(204);
  }
  next();
});

// Cookie parsing is deliberately limited to this one session cookie.
app.use((req, _res, next) => {
  const raw = req.headers.cookie || "";
  const match = raw.split(";").map(v => v.trim()).find(v => v.startsWith(COOKIE_NAME + "="));
  req.cookies = match ? { [COOKIE_NAME]: decodeURIComponent(match.slice(COOKIE_NAME.length + 1)) } : {};
  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false
});

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  return body + "." + mac;
}

function verifySession(value) {
  if (!value || typeof value !== "string") return null;
  const [body, mac] = value.split(".");
  if (!body || !mac) return null;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest();
  let supplied;
  try { supplied = Buffer.from(mac, "base64url"); } catch { return null; }
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!data.uid || !data.username || !Number.isInteger(data.exp) || data.exp <= Math.floor(Date.now() / 1000)) return null;
    return { uid: data.uid, username: data.username };
  } catch {
    return null;
  }
}

function setSessionCookie(res, value) {
  res.cookie(COOKIE_NAME, value, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS * 1000
  });
}

app.post("/api/auth/pi", authLimiter, async (req, res) => {
  const accessToken = req.body?.accessToken;
  if (typeof accessToken !== "string" || accessToken.length < 10 || accessToken.length > 4096) {
    return res.status(400).json({ error: "A valid Pi access token is required." });
  }

  try {
    const response = await fetch("https://api.minepi.com/v2/me", {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) return res.status(401).json({ error: "Pi authentication could not be verified." });

    const user = await response.json();
    if (typeof user.uid !== "string" || typeof user.username !== "string") {
      return res.status(401).json({ error: "Pi returned an incomplete user profile." });
    }

    const now = Math.floor(Date.now() / 1000);
    const session = sign({ uid: user.uid, username: user.username, iat: now, exp: now + SESSION_TTL_SECONDS });
    setSessionCookie(res, session);
    return res.json({ authenticated: true, user: { username: user.username } });
  } catch {
    return res.status(502).json({ error: "Pi verification service is temporarily unavailable." });
  }
});

app.get("/api/session", (req, res) => {
  const user = verifySession(req.cookies?.[COOKIE_NAME]);
  if (!user) return res.status(401).json({ authenticated: false });
  return res.json({ authenticated: true, user: { username: user.username } });
});

app.post("/api/logout", (req, res) => {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  return res.json({ authenticated: false });
});

app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Grow Pi Guide auth backend listening on ${PORT}`);
});
