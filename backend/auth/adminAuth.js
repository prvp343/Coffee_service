const { randomUUID } = require("crypto");

const sessionLifetime = 60 * 60 * 1000;
const attemptWindow = 15 * 60 * 1000;
const maxAttempts = 5;

const sessions = new Map();
const failedAttempts = new Map();

function getToken(request) {
  return request.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
}

function createSession() {
  const token = randomUUID();
  sessions.set(token, Date.now() + sessionLifetime);
  return { token, expiresInMs: sessionLifetime };
}

function deleteSession(request) {
  sessions.delete(getToken(request));
}

function adminAuth(request, response, next) {
  const token = getToken(request);
  const expiresAt = sessions.get(token);
  const now = Date.now();

  if (!expiresAt || expiresAt <= now) {
    sessions.delete(token);
    return response.status(401).json({ message: "Потрібна авторизація" });
  }

  response.locals.expiresInMs = expiresAt - now;
  next();
}

function login(request, response) {
  const now = Date.now();
  const attempts = failedAttempts.get(request.ip) || [];

  if (attempts.length >= maxAttempts) {
    const remaining = attempts.at(-1) + attemptWindow - now;

    if (remaining > 0) {
      response.set("Retry-After", String(Math.ceil(remaining / 1000)));
      return response.status(429).json({
        message: `Забагато невдалих спроб. Повторіть через ${Math.ceil(remaining / 60000)} хв.`,
      });
    }
  }

  const password = request.body?.password;

  if (typeof password !== "string" || !password || password !== process.env.ADMIN_PASSWORD) {
    const recent = attempts.filter((time) => now - time < attemptWindow);
    recent.push(now);
    failedAttempts.set(request.ip, recent);
    return response.status(401).json({ message: "Невірний пароль" });
  }

  failedAttempts.delete(request.ip);
  response.json(createSession());
}

function cleanup() {
  const now = Date.now();

  for (const [token, expiresAt] of sessions) {
    if (expiresAt <= now) sessions.delete(token);
  }

  for (const [ip, attempts] of failedAttempts) {
    if (attempts.at(-1) + attemptWindow <= now) failedAttempts.delete(ip);
  }
}

setInterval(cleanup, 60 * 1000).unref();

module.exports = { adminAuth, login, deleteSession };
