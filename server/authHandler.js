const crypto = require("crypto");
const { execRaw, getDbInfo, queryOne, withTransaction } = require("./database");
const { ensureSchema } = require("./migrations");
const {
  checkRateLimit,
  createSession,
  ensureCsrfCookie,
  hashPassword,
  parseBody,
  recordLoginAttempt,
  requireStudentSession,
  resolveSession,
  revokeSessionFromRequest,
  setSecurityHeaders,
  sha256,
  validateEmail,
  validateStrongPassword,
  verifyPassword,
} = require("./security");

function getSubPath(req, basePrefix) {
  if (req.query?.route) {
    return Array.isArray(req.query.route) ? req.query.route.join("/") : String(req.query.route);
  }
  const raw = String(req.url || "").split("?")[0];
  return raw.replace(new RegExp(`^${basePrefix}/?`), "").replace(/\/+$/, "");
}

async function handleAuthRequest(req, res) {
  setSecurityHeaders(res);
  await ensureSchema();
  const action = getSubPath(req, "/api/auth");
  const body = parseBody(req);

  try {
    // GET /api/auth/team (public read-only developer profiles configured by backend/admin)
    if (req.method === "GET" && action === "team") {
      const tp = await queryOne(`SELECT setting_value FROM app_settings WHERE setting_key = 'team_profiles'`);
      let teamProfiles = {};
      try {
        teamProfiles = tp?.setting_value ? JSON.parse(tp.setting_value) : {};
      } catch {
        teamProfiles = {};
      }
      return res.status(200).json({ teamProfiles });
    }

    // GET /api/auth/me
    if (req.method === "GET" && (action === "me" || action === "")) {
      const csrfToken = ensureCsrfCookie(req, res);
      const auth = await resolveSession(req, "student");
      const dbPersistent = getDbInfo().mode !== "ephemeral-tmp";
      const tp = await queryOne(`SELECT setting_value FROM app_settings WHERE setting_key = 'team_profiles'`);
      let teamProfiles = {};
      try {
        teamProfiles = tp?.setting_value ? JSON.parse(tp.setting_value) : {};
      } catch {
        teamProfiles = {};
      }
      if (!auth) return res.status(200).json({ authenticated: false, user: null, csrfToken, teamProfiles, dbPersistent });
      return res.status(200).json({ authenticated: true, user: auth.user, csrfToken, teamProfiles, dbPersistent });
    }

    // POST /api/auth/signup
    if (req.method === "POST" && action === "signup") {
      const setting = await queryOne(`SELECT setting_value FROM app_settings WHERE setting_key = 'allow_student_signup'`);
      if (setting && setting.setting_value === "false") {
        return res.status(403).json({ error: "New student registrations are temporarily disabled by an administrator." });
      }

      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const confirmPassword = String(body.confirmPassword ?? body.password ?? "");
      const acceptedTerms = Boolean(body.acceptedTerms);

      if (name.length < 2) return res.status(400).json({ error: "Full name must be at least 2 characters." });
      if (!validateEmail(email)) return res.status(400).json({ error: "Please enter a valid email address." });
      const pwErr = validateStrongPassword(password);
      if (pwErr) return res.status(400).json({ error: pwErr });
      if (password !== confirmPassword) return res.status(400).json({ error: "Passwords do not match." });
      if (!acceptedTerms) return res.status(400).json({ error: "You must accept the terms and conditions." });

      const existing = await queryOne(`SELECT id FROM users WHERE email = ?`, [email]);
      if (existing) return res.status(409).json({ error: "An account with this email already exists." });

      const passwordHash = await hashPassword(password);
      const userId = `usr_${crypto.randomUUID()}`;
      const now = new Date().toISOString();

      await withTransaction(async (tx) => {
        await tx.execute(
          `INSERT INTO users (id, name, email, password_hash, role, status, email_verified, must_change_password, created_at, updated_at, last_login_at)
           VALUES (?, ?, ?, ?, 'STUDENT', 'ACTIVE', 0, 0, ?, ?, ?)`,
          [userId, name, email, passwordHash, now, now, now]
        );
        await tx.execute(
          `INSERT INTO user_study_meta (user_id, meta_json, updated_at) VALUES (?, ?, ?)`,
          [userId, JSON.stringify({ daily_goal: 120 }), now]
        );
      });

      const sess = await createSession(req, res, userId, "student", true);
      return res.status(201).json({
        ok: true,
        csrfToken: sess.csrfToken,
        user: { id: userId, name, email, role: "STUDENT", status: "ACTIVE", emailVerified: false },
      });
    }

    // POST /api/auth/login
    if (req.method === "POST" && action === "login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const rememberMe = body.rememberMe !== false;

      if (!validateEmail(email) || !password) {
        return res.status(400).json({ error: "Email and password are required." });
      }

      const limit = await checkRateLimit(email, "student");
      if (!limit.allowed) {
        return res.status(429).json({ error: limit.message });
      }

      const user = await queryOne(`SELECT * FROM users WHERE email = ?`, [email]);
      if (!user || user.role !== "STUDENT") {
        await recordLoginAttempt(req, email, "student", false);
        return res.status(401).json({ error: "Invalid email or password." });
      }
      if (user.status !== "ACTIVE") {
        await recordLoginAttempt(req, email, "student", false);
        return res.status(403).json({ error: "This account has been suspended. Contact an administrator." });
      }

      const valid = await verifyPassword(password, user.password_hash);
      if (!valid) {
        await recordLoginAttempt(req, email, "student", false);
        return res.status(401).json({ error: "Invalid email or password." });
      }

      await recordLoginAttempt(req, email, "student", true);
      const now = new Date().toISOString();
      await execRaw(`UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?`, [now, now, user.id]);
      const sess = await createSession(req, res, user.id, "student", rememberMe);

      return res.status(200).json({
        ok: true,
        csrfToken: sess.csrfToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          emailVerified: Boolean(user.email_verified),
        },
      });
    }

    // POST /api/auth/logout
    if (req.method === "POST" && action === "logout") {
      await revokeSessionFromRequest(req, res, "student");
      return res.status(200).json({ ok: true });
    }

    // PATCH /api/auth/profile
    if (req.method === "PATCH" && action === "profile") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;

      const nextName = body.name !== undefined ? String(body.name).trim() : auth.user.name;
      if (nextName.length < 2) return res.status(400).json({ error: "Name must be at least 2 characters." });
      const now = new Date().toISOString();

      if (body.newPassword) {
        const currentPw = String(body.currentPassword || "");
        const dbUser = await queryOne(`SELECT password_hash FROM users WHERE id = ?`, [auth.user.id]);
        if (!(await verifyPassword(currentPw, dbUser?.password_hash))) {
          return res.status(400).json({ error: "Current password is incorrect." });
        }
        const pwErr = validateStrongPassword(body.newPassword);
        if (pwErr) return res.status(400).json({ error: pwErr });
        const newHash = await hashPassword(body.newPassword);
        await execRaw(`UPDATE users SET name = ?, password_hash = ?, updated_at = ? WHERE id = ?`, [
          nextName,
          newHash,
          now,
          auth.user.id,
        ]);
      } else {
        await execRaw(`UPDATE users SET name = ?, updated_at = ? WHERE id = ?`, [nextName, now, auth.user.id]);
      }

      return res.status(200).json({ ok: true, user: { ...auth.user, name: nextName } });
    }

    // DELETE /api/auth/account (Student self-service permanent deletion)
    if (req.method === "DELETE" && action === "account") {
      const auth = await requireStudentSession(req, res, true);
      if (!auth) return;
      if (auth.user.role !== "STUDENT") {
        return res.status(403).json({ error: "Administrator accounts cannot be self-deleted here." });
      }
      const password = String(body.password || body.currentPassword || "");
      if (!password) {
        return res.status(400).json({ error: "Current password is required to delete your account." });
      }
      const dbUser = await queryOne(`SELECT password_hash FROM users WHERE id = ?`, [auth.user.id]);
      if (!(await verifyPassword(password, dbUser?.password_hash))) {
        return res.status(403).json({ error: "Password is incorrect." });
      }

      await withTransaction(async (tx) => {
        await tx.execute(`DELETE FROM nova_usage_logs WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM nova_messages WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM nova_conversations WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM nova_documents WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM sessions WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM password_reset_tokens WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM notes WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM tasks WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM focus_sessions WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM flashcards WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM quizzes WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM user_study_meta WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM notifications WHERE user_id = ?`, [auth.user.id]);
        await tx.execute(`UPDATE study_rooms SET created_by = NULL WHERE created_by = ?`, [auth.user.id]);
        await tx.execute(`DELETE FROM users WHERE id = ?`, [auth.user.id]);
      });

      await revokeSessionFromRequest(req, res, "student");
      return res.status(200).json({ ok: true, message: "Your account and saved study data have been permanently deleted." });
    }

    // POST /api/auth/forgot-password
    if (req.method === "POST" && action === "forgot-password") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!validateEmail(email)) return res.status(400).json({ error: "Valid email required." });

      const user = await queryOne(`SELECT id, name, email, role FROM users WHERE email = ?`, [email]);
      let emailDispatched = false;
      let devPreviewToken = undefined;

      if (user && user.role === "STUDENT") {
        const rawToken = crypto.randomBytes(24).toString("hex");
        const tokenHash = sha256(rawToken);
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 1000 * 60 * 30).toISOString();

        await execRaw(
          `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`,
          [`prt_${crypto.randomUUID()}`, user.id, tokenHash, expiresAt, now.toISOString()]
        );

        const resendKey = process.env.RESEND_API_KEY;
        if (resendKey) {
          const origin = req.headers.origin || "";
          const resetUrl = `${origin}/reset-password?token=${rawToken}`;
          const mailRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: process.env.RESEND_FROM || "Astrivo <onboarding@resend.dev>",
              to: [user.email],
              subject: "Astrivo Password Reset",
              html: `<p>Hello ${user.name},</p><p>Reset your password using the link below (valid for 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
            }),
          });
          emailDispatched = mailRes.ok;
        } else if (process.env.ALLOW_DEV_RESET_PREVIEW === "true" || !process.env.VERCEL) {
          // Local development convenience when no email provider is configured
          devPreviewToken = rawToken;
        }
      }

      return res.status(200).json({
        ok: true,
        emailDispatched,
        devPreviewToken,
        message: emailDispatched
          ? "If an account exists for that email, a password reset link has been sent."
          : "If an account exists, reset instructions were generated (configure RESEND_API_KEY in Vercel to deliver emails externally).",
      });
    }

    // POST /api/auth/reset-password
    if (req.method === "POST" && action === "reset-password") {
      const token = String(body.token || "").trim();
      const newPassword = String(body.newPassword || "");
      const confirmPassword = String(body.confirmPassword ?? newPassword);

      if (!token) return res.status(400).json({ error: "Reset token is required." });
      const pwErr = validateStrongPassword(newPassword);
      if (pwErr) return res.status(400).json({ error: pwErr });
      if (newPassword !== confirmPassword) return res.status(400).json({ error: "Passwords do not match." });

      const rec = await queryOne(
        `SELECT prt.*, u.role FROM password_reset_tokens prt JOIN users u ON u.id = prt.user_id WHERE prt.token_hash = ?`,
        [sha256(token)]
      );
      if (!rec || rec.used_at || new Date(rec.expires_at).getTime() <= Date.now() || rec.role !== "STUDENT") {
        return res.status(400).json({ error: "Reset token is invalid or has expired." });
      }

      const now = new Date().toISOString();
      const nextHash = await hashPassword(newPassword);
      await withTransaction(async (tx) => {
        await tx.execute(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`, [nextHash, now, rec.user_id]);
        await tx.execute(`UPDATE password_reset_tokens SET used_at = ? WHERE id = ?`, [now, rec.id]);
        await tx.execute(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`, [now, rec.user_id]);
      });

      return res.status(200).json({ ok: true, message: "Password updated. You may now sign in." });
    }

    return res.status(404).json({ error: "Auth endpoint not found." });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Authentication error" });
  }
}

module.exports = handleAuthRequest;
