// Security, Session, CSRF, Rate-Limiting & RBAC Guards (CommonJS for Vercel Serverless)
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { execRaw, queryOne } = require("./database");
const { ensureSchema } = require("./migrations");

const STUDENT_COOKIE = "astrivo_student_session";
const ADMIN_COOKIE = "astrivo_admin_session";
const CSRF_COOKIE = "astrivo_csrf";

function sha256(val) {
  return crypto.createHash("sha256").update(String(val || "")).digest("hex");
}

function hashIdentifier(identifier) {
  const secret = process.env.SESSION_SECRET || "astrivo-local-identifier-salt";
  return sha256(`${secret}:${String(identifier || "").trim().toLowerCase()}`);
}

async function hashPassword(plain) {
  return bcrypt.hash(String(plain), 12);
}

async function verifyPassword(plain, hash) {
  if (!plain || !hash) return false;
  return bcrypt.compare(String(plain), String(hash));
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
}

function validateStrongPassword(pw) {
  const s = String(pw || "");
  if (s.length < 8) return "Password must be at least 8 characters long.";
  if (!/[A-Z]/.test(s)) return "Password must include at least one uppercase letter.";
  if (!/[a-z]/.test(s)) return "Password must include at least one lowercase letter.";
  if (!/[0-9]/.test(s)) return "Password must include at least one number.";
  return null;
}

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) return fwd.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  const out = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

function isHttpsRequest(req) {
  if (req.headers["x-forwarded-proto"] === "https") return true;
  return Boolean(process.env.VERCEL);
}

function buildCookieHeader(name, value, opts = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, "Path=/"];
  if (opts.maxAge !== undefined) parts.push(`Max-Age=${opts.maxAge}`);
  if (opts.httpOnly !== false) parts.push("HttpOnly");
  parts.push(`SameSite=${opts.sameSite || "Lax"}`);
  if (opts.secure) parts.push("Secure");
  return parts.join("; ");
}

function appendSetCookie(res, cookieStr) {
  const prev = res.getHeader("Set-Cookie");
  if (!prev) res.setHeader("Set-Cookie", [cookieStr]);
  else if (Array.isArray(prev)) res.setHeader("Set-Cookie", [...prev, cookieStr]);
  else res.setHeader("Set-Cookie", [prev, cookieStr]);
}

function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cache-Control", "no-store");
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body || "{}");
    } catch {
      return {};
    }
  }
  return req.body;
}

async function createSession(req, res, userId, roleScope = "student", rememberMe = true) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = sha256(rawToken);
  const csrfToken = crypto.randomBytes(24).toString("hex");
  const ttlMs = roleScope === "admin"
    ? 1000 * 60 * 60 * 8 // 8 hours for admin
    : rememberMe
      ? 1000 * 60 * 60 * 24 * 14 // 14 days for student remember me
      : 1000 * 60 * 60 * 12; // 12 hours default

  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs).toISOString();
  const sessionId = `ses_${crypto.randomUUID()}`;

  await execRaw(
    `INSERT INTO sessions (id, user_id, token_hash, role_scope, ip_address, user_agent, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sessionId,
      userId,
      tokenHash,
      roleScope,
      getClientIp(req),
      String(req.headers["user-agent"] || "").slice(0, 200),
      expiresAt,
      now.toISOString(),
    ]
  );

  const secure = isHttpsRequest(req);
  const cookieName = roleScope === "admin" ? ADMIN_COOKIE : STUDENT_COOKIE;
  const maxAge = Math.floor(ttlMs / 1000);

  appendSetCookie(
    res,
    buildCookieHeader(cookieName, rawToken, {
      httpOnly: true,
      sameSite: roleScope === "admin" ? "Strict" : "Lax",
      secure,
      maxAge,
    })
  );
  appendSetCookie(
    res,
    buildCookieHeader(CSRF_COOKIE, csrfToken, {
      httpOnly: false,
      sameSite: "Lax",
      secure,
      maxAge: 60 * 60 * 24 * 14,
    })
  );
  return { sessionId, expiresAt, csrfToken };
}

async function revokeSessionFromRequest(req, res, roleScope = "student") {
  const cookies = parseCookies(req);
  const cookieName = roleScope === "admin" ? ADMIN_COOKIE : STUDENT_COOKIE;
  const rawToken = cookies[cookieName];
  if (rawToken) {
    await execRaw(`UPDATE sessions SET revoked_at = ? WHERE token_hash = ?`, [
      new Date().toISOString(),
      sha256(rawToken),
    ]);
  }
  appendSetCookie(
    res,
    buildCookieHeader(cookieName, "", {
      httpOnly: true,
      sameSite: roleScope === "admin" ? "Strict" : "Lax",
      secure: isHttpsRequest(req),
      maxAge: 0,
    })
  );
}

function verifyCsrf(req, res) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return true;
  const cookies = parseCookies(req);
  const cookieCsrf = cookies[CSRF_COOKIE];
  const headerCsrf = req.headers["x-csrf-token"];
  if (cookieCsrf && headerCsrf && cookieCsrf === headerCsrf) return true;
  // Allow same-origin JSON API calls when cookie wasn't seeded yet only on initial public auth routes; mutating authenticated routes require CSRF token!
  res.status(403).json({ error: "Invalid or missing CSRF token." });
  return false;
}

async function checkRateLimit(identifier, portal = "student") {
  await ensureSchema();
  const idHash = hashIdentifier(identifier);
  const windowMinutes = 15;
  const since = new Date(Date.now() - windowMinutes * 60 * 1000).toISOString();
  const row = await queryOne(
    `SELECT COUNT(*) AS cnt, MAX(created_at) AS last_at
     FROM login_attempts
     WHERE identifier_hash = ? AND portal = ? AND success = 0 AND created_at >= ?`,
    [idHash, portal, since]
  );
  const failures = Number(row?.cnt || 0);
  const limit = portal === "admin" ? 5 : 10;
  if (failures >= limit) {
    return {
      allowed: false,
      failures,
      retryMinutes: windowMinutes,
      message: `Too many failed attempts. Try again in ${windowMinutes} minutes.`,
    };
  }
  return { allowed: true, failures };
}

async function recordLoginAttempt(req, identifier, portal, success) {
  const idHash = hashIdentifier(identifier);
  await execRaw(
    `INSERT INTO login_attempts (id, identifier_hash, portal, success, ip_address, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      `att_${crypto.randomUUID()}`,
      idHash,
      portal,
      success ? 1 : 0,
      getClientIp(req),
      new Date().toISOString(),
    ]
  );
}

async function logAudit(req, adminUserId, action, targetType = null, targetId = null, metadata = null) {
  await execRaw(
    `INSERT INTO audit_logs (id, admin_user_id, action, target_type, target_id, metadata, ip_address, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      `aud_${crypto.randomUUID()}`,
      adminUserId,
      action,
      targetType,
      targetId,
      metadata ? JSON.stringify(metadata) : null,
      getClientIp(req),
      new Date().toISOString(),
    ]
  );
}

async function resolveSession(req, roleScope) {
  await ensureSchema();
  const cookies = parseCookies(req);
  const cookieName = roleScope === "admin" ? ADMIN_COOKIE : STUDENT_COOKIE;
  const rawToken = cookies[cookieName];
  if (!rawToken) return null;

  const row = await queryOne(
    `SELECT s.id AS session_id, s.expires_at, s.revoked_at, s.role_scope,
            u.id, u.name, u.email, u.role, u.status, u.email_verified, u.must_change_password,
            u.created_at, u.last_login_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.role_scope = ?`,
    [sha256(rawToken), roleScope]
  );
  if (!row) return null;
  if (row.revoked_at || new Date(row.expires_at).getTime() <= Date.now()) return null;
  if (row.status !== "ACTIVE") return null;

  return {
    sessionId: row.session_id,
    expiresAt: row.expires_at,
    user: {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      status: row.status,
      emailVerified: Boolean(row.email_verified),
      mustChangePassword: Boolean(row.must_change_password),
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
    },
  };
}

async function requireStudentSession(req, res, requireCsrf = true) {
  if (requireCsrf && !verifyCsrf(req, res)) return null;
  const auth = await resolveSession(req, "student");
  if (!auth) {
    res.status(401).json({ error: "Authentication required." });
    return null;
  }
  return auth;
}

async function requireAdminSession(req, res, opts = {}) {
  if (opts.requireCsrf !== false && !verifyCsrf(req, res)) return null;
  const auth = await resolveSession(req, "admin");
  if (!auth || !["ADMIN", "SUPER_ADMIN"].includes(auth.user.role)) {
    res.status(403).json({ error: "Administrator authorization required." });
    return null;
  }
  const adm = await queryOne(`SELECT id, admin_username FROM admin_accounts WHERE user_id = ?`, [auth.user.id]);
  if (!adm) {
    res.status(403).json({ error: "Administrator record not found." });
    return null;
  }
  if (opts.reauthPassword !== undefined) {
    const dbUser = await queryOne(`SELECT password_hash FROM users WHERE id = ?`, [auth.user.id]);
    const ok = await verifyPassword(opts.reauthPassword, dbUser?.password_hash);
    if (!ok) {
      await logAudit(req, auth.user.id, "ADMIN_REAUTH_FAILED", "admin", auth.user.id);
      res.status(403).json({ error: "Re-authentication password is incorrect." });
      return null;
    }
  }
  return { ...auth, adminUsername: adm.admin_username };
}

function ensureCsrfCookie(req, res) {
  const cookies = parseCookies(req);
  if (cookies[CSRF_COOKIE]) return cookies[CSRF_COOKIE];
  const token = crypto.randomBytes(24).toString("hex");
  appendSetCookie(
    res,
    buildCookieHeader(CSRF_COOKIE, token, {
      httpOnly: false,
      sameSite: "Lax",
      secure: isHttpsRequest(req),
      maxAge: 60 * 60 * 24 * 14,
    })
  );
  return token;
}

module.exports = {
  STUDENT_COOKIE,
  ADMIN_COOKIE,
  CSRF_COOKIE,
  sha256,
  hashIdentifier,
  hashPassword,
  verifyPassword,
  validateEmail,
  validateStrongPassword,
  getClientIp,
  parseBody,
  parseCookies,
  setSecurityHeaders,
  createSession,
  revokeSessionFromRequest,
  verifyCsrf,
  checkRateLimit,
  recordLoginAttempt,
  logAudit,
  resolveSession,
  requireStudentSession,
  requireAdminSession,
  ensureCsrfCookie,
};
