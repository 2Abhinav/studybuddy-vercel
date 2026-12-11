const crypto = require("crypto");
const { execRaw, getDbInfo, queryAll, queryOne, withTransaction } = require("./database");
const { ensureSchema } = require("./migrations");
const { getAdminProviderDiagnostics, getSetupInstructions } = require("./nova/config");
const { executeNovaChain } = require("./nova/adapters");
const {
  checkRateLimit,
  createSession,
  ensureCsrfCookie,
  hashPassword,
  logAudit,
  parseBody,
  recordLoginAttempt,
  requireAdminSession,
  resolveSession,
  revokeSessionFromRequest,
  setSecurityHeaders,
  validateEmail,
  validateStrongPassword,
  verifyPassword,
} = require("./security");

function getSubPath(req) {
  if (req.query?.route) {
    return Array.isArray(req.query.route) ? req.query.route.join("/") : String(req.query.route);
  }
  const raw = String(req.url || "").split("?")[0];
  return raw.replace(/^\/api\/admin\/?/, "").replace(/\/+$/, "");
}

function getQueryParam(req, name, fallback = "") {
  if (req.query && req.query[name] !== undefined) return String(req.query[name]);
  try {
    const u = new URL(req.url, "http://localhost");
    return u.searchParams.get(name) ?? fallback;
  } catch {
    return fallback;
  }
}

function isoDateDaysAgo(daysAgo) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function handleAdminRequest(req, res) {
  setSecurityHeaders(res);
  await ensureSchema();
  const sub = getSubPath(req);
  const body = parseBody(req);

  try {
    // ---- Public Admin Auth Endpoints ----
    if (req.method === "GET" && (sub === "auth/me" || sub === "auth")) {
      const csrfToken = ensureCsrfCookie(req, res);
      const auth = await resolveSession(req, "admin");
      if (!auth || !["ADMIN", "SUPER_ADMIN"].includes(auth.user.role)) {
        return res.status(200).json({ authenticated: false, admin: null, csrfToken });
      }
      const adm = await queryOne(`SELECT admin_username FROM admin_accounts WHERE user_id = ?`, [auth.user.id]);
      if (!adm) return res.status(200).json({ authenticated: false, admin: null, csrfToken });
      return res.status(200).json({
        authenticated: true,
        csrfToken,
        admin: { ...auth.user, adminUsername: adm.admin_username },
      });
    }

    if (req.method === "POST" && sub === "auth/login") {
      const identifier = String(body.username || body.adminId || "").trim();
      const password = String(body.password || "");
      if (!identifier || !password) {
        return res.status(400).json({ error: "Admin username and password are required." });
      }

      const limit = await checkRateLimit(identifier, "admin");
      if (!limit.allowed) {
        await logAudit(req, null, "ADMIN_RATE_LIMITED", "admin_login", identifier, { failures: limit.failures });
        return res.status(429).json({ error: limit.message });
      }

      // Match against admin_accounts.admin_username, admin email, or user ID
      const row = await queryOne(
        `SELECT u.*, aa.admin_username
         FROM admin_accounts aa
         JOIN users u ON u.id = aa.user_id
         WHERE LOWER(aa.admin_username) = LOWER(?) OR LOWER(u.email) = LOWER(?) OR u.id = ?`,
        [identifier, identifier, identifier]
      );

      if (!row || !["ADMIN", "SUPER_ADMIN"].includes(row.role) || row.status !== "ACTIVE") {
        await recordLoginAttempt(req, identifier, "admin", false);
        await logAudit(req, null, "ADMIN_LOGIN_FAILED", "admin_login", identifier);
        return res.status(401).json({ error: "Invalid administrator credentials." });
      }

      const valid = await verifyPassword(password, row.password_hash);
      if (!valid) {
        await recordLoginAttempt(req, identifier, "admin", false);
        await logAudit(req, row.id, "ADMIN_LOGIN_FAILED", "admin_login", row.admin_username);
        return res.status(401).json({ error: "Invalid administrator credentials." });
      }

      await recordLoginAttempt(req, identifier, "admin", true);
      const now = new Date().toISOString();
      await execRaw(`UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?`, [now, now, row.id]);
      const sess = await createSession(req, res, row.id, "admin", false);
      await logAudit(req, row.id, "ADMIN_LOGIN_SUCCESS", "admin", row.admin_username);

      return res.status(200).json({
        ok: true,
        csrfToken: sess.csrfToken,
        admin: {
          id: row.id,
          name: row.name,
          email: row.email,
          role: row.role,
          status: row.status,
          adminUsername: row.admin_username,
          mustChangePassword: Boolean(row.must_change_password),
        },
      });
    }

    if (req.method === "POST" && sub === "auth/logout") {
      const auth = await resolveSession(req, "admin");
      if (auth) await logAudit(req, auth.user.id, "ADMIN_LOGOUT", "admin", auth.user.id);
      await revokeSessionFromRequest(req, res, "admin");
      return res.status(200).json({ ok: true });
    }

    // ---- Protected Admin Endpoints Below ----
    if (req.method === "POST" && sub === "auth/change-password") {
      const auth = await requireAdminSession(req, res);
      if (!auth) return;
      const currentPw = String(body.currentPassword || "");
      const newPw = String(body.newPassword || "");
      const confirmPw = String(body.confirmPassword ?? newPw);

      const dbUser = await queryOne(`SELECT password_hash FROM users WHERE id = ?`, [auth.user.id]);
      if (!(await verifyPassword(currentPw, dbUser?.password_hash))) {
        return res.status(400).json({ error: "Current password is incorrect." });
      }
      const pwErr = validateStrongPassword(newPw);
      if (pwErr) return res.status(400).json({ error: pwErr });
      if (newPw !== confirmPw) return res.status(400).json({ error: "New passwords do not match." });

      const nextHash = await hashPassword(newPw);
      await execRaw(`UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?`, [
        nextHash,
        new Date().toISOString(),
        auth.user.id,
      ]);
      await logAudit(req, auth.user.id, "ADMIN_PASSWORD_CHANGED", "admin", auth.user.id);
      return res.status(200).json({ ok: true });
    }

    // GET /api/admin/dashboard/stats
    if (req.method === "GET" && sub === "dashboard/stats") {
      const auth = await requireAdminSession(req, res, { requireCsrf: false });
      if (!auth) return;

      const today = isoDateDaysAgo(0);
      const weekAgo = isoDateDaysAgo(7);
      const monthAgo = isoDateDaysAgo(30);

      const [
        totalUsersR,
        activeUsersR,
        suspendedUsersR,
        newTodayR,
        newWeekR,
        newMonthR,
        dauR,
        mauR,
        focusR,
        notesR,
        tasksDoneR,
        roomsR,
        quizzesR,
        cardsR,
        recentRegs,
        recentLogins,
        recentActivity,
        recentAudits,
        growthRows,
        studyRows,
      ] = await Promise.all([
        queryOne(`SELECT COUNT(*) AS c FROM users`),
        queryOne(`SELECT COUNT(*) AS c FROM users WHERE status = 'ACTIVE'`),
        queryOne(`SELECT COUNT(*) AS c FROM users WHERE status = 'SUSPENDED'`),
        queryOne(`SELECT COUNT(*) AS c FROM users WHERE substr(created_at, 1, 10) >= ?`, [today]),
        queryOne(`SELECT COUNT(*) AS c FROM users WHERE substr(created_at, 1, 10) >= ?`, [weekAgo]),
        queryOne(`SELECT COUNT(*) AS c FROM users WHERE substr(created_at, 1, 10) >= ?`, [monthAgo]),
        queryOne(`SELECT COUNT(*) AS c FROM users WHERE substr(COALESCE(last_login_at,''), 1, 10) >= ?`, [today]),
        queryOne(`SELECT COUNT(*) AS c FROM users WHERE substr(COALESCE(last_login_at,''), 1, 10) >= ?`, [monthAgo]),
        queryOne(`SELECT COUNT(*) AS c, COALESCE(SUM(duration), 0) AS mins FROM focus_sessions`),
        queryOne(`SELECT COUNT(*) AS c FROM notes`),
        queryOne(`SELECT COUNT(*) AS c FROM tasks WHERE completed = 1`),
        queryOne(`SELECT COUNT(*) AS c FROM study_rooms`),
        queryOne(`SELECT COUNT(*) AS c FROM quizzes`),
        queryOne(`SELECT COUNT(*) AS c FROM flashcards`),
        queryAll(`SELECT id, name, email, role, status, created_at FROM users ORDER BY created_at DESC LIMIT 6`),
        queryAll(`SELECT id, identifier_hash, portal, success, ip_address, created_at FROM login_attempts ORDER BY created_at DESC LIMIT 8`),
        queryAll(
          `SELECT fs.id, fs.subject, fs.duration, fs.completed_at, u.name AS user_name
           FROM focus_sessions fs LEFT JOIN users u ON u.id = fs.user_id
           ORDER BY fs.completed_at DESC LIMIT 8`
        ),
        queryAll(
          `SELECT al.*, u.name AS admin_name
           FROM audit_logs al LEFT JOIN users u ON u.id = al.admin_user_id
           ORDER BY al.created_at DESC LIMIT 8`
        ),
        queryAll(`SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS count FROM users WHERE substr(created_at,1,10) >= ? GROUP BY day ORDER BY day ASC`, [isoDateDaysAgo(13)]),
        queryAll(`SELECT substr(completed_at, 1, 10) AS day, COUNT(*) AS sessions, COALESCE(SUM(duration),0) AS minutes FROM focus_sessions WHERE substr(completed_at,1,10) >= ? GROUP BY day ORDER BY day ASC`, [isoDateDaysAgo(13)]),
      ]);

      const days14 = Array.from({ length: 14 }, (_, k) => isoDateDaysAgo(13 - k));
      const regMap = Object.fromEntries(growthRows.map((r) => [r.day, Number(r.count)]));
      const stuMap = Object.fromEntries(studyRows.map((r) => [r.day, { sessions: Number(r.sessions), minutes: Number(r.minutes) }]));

      const registrationSeries = days14.map((d) => ({ day: d.slice(5), registrations: regMap[d] || 0 }));
      const studySeries = days14.map((d) => ({
        day: d.slice(5),
        sessions: stuMap[d]?.sessions || 0,
        hours: Number(((stuMap[d]?.minutes || 0) / 60).toFixed(1)),
      }));

      const featureUsage = [
        { feature: "Notes", count: Number(notesR?.c || 0) },
        { feature: "Completed Tasks", count: Number(tasksDoneR?.c || 0) },
        { feature: "Focus Sessions", count: Number(focusR?.c || 0) },
        { feature: "Quizzes", count: Number(quizzesR?.c || 0) },
        { feature: "Flashcards", count: Number(cardsR?.c || 0) },
        { feature: "Study Rooms", count: Number(roomsR?.c || 0) },
      ];

      return res.status(200).json({
        dbInfo: getDbInfo(),
        kpis: {
          totalUsers: Number(totalUsersR?.c || 0),
          activeUsers: Number(activeUsersR?.c || 0),
          suspendedUsers: Number(suspendedUsersR?.c || 0),
          newToday: Number(newTodayR?.c || 0),
          newWeek: Number(newWeekR?.c || 0),
          newMonth: Number(newMonthR?.c || 0),
          dau: Number(dauR?.c || 0),
          mau: Number(mauR?.c || 0),
          totalFocusSessions: Number(focusR?.c || 0),
          totalStudyHours: Number((Number(focusR?.mins || 0) / 60).toFixed(1)),
          totalNotes: Number(notesR?.c || 0),
          totalTasksCompleted: Number(tasksDoneR?.c || 0),
          totalStudyRooms: Number(roomsR?.c || 0),
        },
        charts: {
          registrationSeries,
          studySeries,
          featureUsage,
        },
        recent: {
          registrations: recentRegs,
          logins: recentLogins,
          studyActivity: recentActivity,
          auditLogs: recentAudits,
        },
      });
    }

    // GET /api/admin/users
    if (req.method === "GET" && sub === "users") {
      const auth = await requireAdminSession(req, res, { requireCsrf: false });
      if (!auth) return;

      const search = getQueryParam(req, "search").trim().toLowerCase();
      const status = getQueryParam(req, "status").toUpperCase();
      const role = getQueryParam(req, "role").toUpperCase();
      const dateFrom = getQueryParam(req, "dateFrom").trim();
      const sort = getQueryParam(req, "sort", "newest");
      const page = Math.max(1, Number(getQueryParam(req, "page", "1")));
      const limit = Math.min(100, Math.max(5, Number(getQueryParam(req, "limit", "15"))));
      const offset = (page - 1) * limit;

      const where = [];
      const args = [];
      if (search) {
        where.push(`(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.id) LIKE ?)`);
        args.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }
      if (status && ["ACTIVE", "SUSPENDED"].includes(status)) {
        where.push(`u.status = ?`);
        args.push(status);
      }
      if (role && ["STUDENT", "ADMIN", "SUPER_ADMIN"].includes(role)) {
        where.push(`u.role = ?`);
        args.push(role);
      }
      if (dateFrom) {
        where.push(`substr(u.created_at, 1, 10) >= ?`);
        args.push(dateFrom);
      }

      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const orderSql =
        sort === "oldest"
          ? "u.created_at ASC"
          : sort === "name"
            ? "LOWER(u.name) ASC"
            : sort === "last_login"
              ? "COALESCE(u.last_login_at, '') DESC"
              : "u.created_at DESC";

      const countRow = await queryOne(`SELECT COUNT(*) AS c FROM users u ${whereSql}`, args);
      const users = await queryAll(
        `SELECT u.id, u.name, u.email, u.role, u.status, u.email_verified, u.created_at, u.last_login_at,
                (SELECT COUNT(*) FROM notes n WHERE n.user_id = u.id) AS notes_count,
                (SELECT COUNT(*) FROM tasks t WHERE t.user_id = u.id) AS tasks_count,
                (SELECT COUNT(*) FROM focus_sessions f WHERE f.user_id = u.id) AS focus_count,
                (SELECT COALESCE(SUM(duration), 0) FROM focus_sessions f WHERE f.user_id = u.id) AS focus_minutes
         FROM users u
         ${whereSql}
         ORDER BY ${orderSql}
         LIMIT ? OFFSET ?`,
        [...args, limit, offset]
      );

      return res.status(200).json({
        users,
        total: Number(countRow?.c || 0),
        page,
        limit,
      });
    }

    // Dynamic /api/admin/users/:id and /api/admin/users/:id/status|role
    if (sub.startsWith("users/")) {
      const parts = sub.split("/");
      const targetId = parts[1];
      const action = parts[2] || "";

      if (req.method === "GET" && !action) {
        const auth = await requireAdminSession(req, res, { requireCsrf: false });
        if (!auth) return;

        const user = await queryOne(
          `SELECT id, name, email, role, status, email_verified, created_at, updated_at, last_login_at FROM users WHERE id = ?`,
          [targetId]
        );
        if (!user) return res.status(404).json({ error: "User not found." });

        const [notes, tasks, sessions, quizzes, cardsCount] = await Promise.all([
          queryAll(`SELECT id, title, updated_at, length(content) AS chars FROM notes WHERE user_id = ? ORDER BY updated_at DESC`, [targetId]),
          queryAll(`SELECT id, subject, title, priority, due_date, completed FROM tasks WHERE user_id = ? ORDER BY due_date ASC`, [targetId]),
          queryAll(`SELECT id, subject, duration, completed_at FROM focus_sessions WHERE user_id = ? ORDER BY completed_at DESC LIMIT 20`, [targetId]),
          queryAll(`SELECT id, title, score, total_questions, completed_at FROM quizzes WHERE user_id = ? ORDER BY completed_at DESC`, [targetId]),
          queryOne(`SELECT COUNT(*) AS c, SUM(CASE WHEN box >= 3 THEN 1 ELSE 0 END) AS mastered FROM flashcards WHERE user_id = ?`, [targetId]),
        ]);

        const totalMinutes = sessions.reduce((a, s) => a + Number(s.duration || 0), 0);
        return res.status(200).json({
          user,
          stats: {
            studyHours: Number((totalMinutes / 60).toFixed(1)),
            focusSessions: sessions.length,
            tasksTotal: tasks.length,
            tasksCompleted: tasks.filter((t) => Boolean(t.completed)).length,
            notesCount: notes.length,
            flashcardsCount: Number(cardsCount?.c || 0),
            flashcardsMastered: Number(cardsCount?.mastered || 0),
            quizzesCount: quizzes.length,
          },
          recentActivity: { notes, tasks, sessions, quizzes },
        });
      }

      if (req.method === "PATCH" && action === "status") {
        const auth = await requireAdminSession(req, res);
        if (!auth) return;
        const nextStatus = String(body.status || "").toUpperCase();
        if (!["ACTIVE", "SUSPENDED"].includes(nextStatus)) {
          return res.status(400).json({ error: "Status must be ACTIVE or SUSPENDED." });
        }
        if (targetId === auth.user.id) {
          return res.status(400).json({ error: "Administrators cannot suspend their own account." });
        }
        const target = await queryOne(`SELECT id, role, status, email FROM users WHERE id = ?`, [targetId]);
        if (!target) return res.status(404).json({ error: "User not found." });
        if (target.role === "SUPER_ADMIN" && auth.user.role !== "SUPER_ADMIN") {
          return res.status(403).json({ error: "Only SUPER_ADMIN can modify another SUPER_ADMIN." });
        }

        const now = new Date().toISOString();
        await withTransaction(async (tx) => {
          await tx.execute(`UPDATE users SET status = ?, updated_at = ? WHERE id = ?`, [nextStatus, now, targetId]);
          if (nextStatus === "SUSPENDED") {
            await tx.execute(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`, [now, targetId]);
          }
        });
        await logAudit(req, auth.user.id, nextStatus === "SUSPENDED" ? "USER_SUSPENDED" : "USER_REACTIVATED", "user", targetId, {
          email: target.email,
        });
        return res.status(200).json({ ok: true, status: nextStatus });
      }

      if (req.method === "PATCH" && action === "role") {
        const auth = await requireAdminSession(req, res, { reauthPassword: body.reauthPassword || "" });
        if (!auth) return;
        if (auth.user.role !== "SUPER_ADMIN") {
          return res.status(403).json({ error: "Only SUPER_ADMIN can grant or change administrative roles." });
        }
        const nextRole = String(body.role || "").toUpperCase();
        if (!["STUDENT", "ADMIN", "SUPER_ADMIN"].includes(nextRole)) {
          return res.status(400).json({ error: "Invalid role." });
        }
        if (targetId === auth.user.id) {
          return res.status(400).json({ error: "Cannot change your own role." });
        }
        const target = await queryOne(`SELECT id, name, email FROM users WHERE id = ?`, [targetId]);
        if (!target) return res.status(404).json({ error: "User not found." });

        const now = new Date().toISOString();
        await withTransaction(async (tx) => {
          await tx.execute(`UPDATE users SET role = ?, updated_at = ? WHERE id = ?`, [nextRole, now, targetId]);
          if (nextRole === "ADMIN" || nextRole === "SUPER_ADMIN") {
            const uname = String(body.adminUsername || target.email.split("@")[0]).trim();
            await tx.execute(
              `INSERT OR IGNORE INTO admin_accounts (id, user_id, admin_username, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
              [`aa_${crypto.randomUUID()}`, targetId, uname, now, now]
            );
          } else {
            await tx.execute(`DELETE FROM admin_accounts WHERE user_id = ?`, [targetId]);
            await tx.execute(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND role_scope = 'admin'`, [now, targetId]);
          }
        });
        await logAudit(req, auth.user.id, "USER_ROLE_CHANGED", "user", targetId, { nextRole });
        return res.status(200).json({ ok: true, role: nextRole });
      }

      if (req.method === "DELETE" && !action) {
        const auth = await requireAdminSession(req, res, { reauthPassword: body.reauthPassword || "" });
        if (!auth) return;
        if (targetId === auth.user.id) {
          return res.status(400).json({ error: "Cannot delete your own administrator account." });
        }
        const target = await queryOne(`SELECT id, email, role FROM users WHERE id = ?`, [targetId]);
        if (!target) return res.status(404).json({ error: "User not found." });
        if (target.role === "SUPER_ADMIN" && auth.user.role !== "SUPER_ADMIN") {
          return res.status(403).json({ error: "Only SUPER_ADMIN can delete a SUPER_ADMIN account." });
        }
        await execRaw(`DELETE FROM users WHERE id = ?`, [targetId]);
        await logAudit(req, auth.user.id, "USER_DELETED", "user", targetId, { email: target.email });
        return res.status(200).json({ ok: true });
      }
    }

    // GET /api/admin/application (Notes, Tasks, Focus Sessions, Study Rooms)
    if (req.method === "GET" && sub === "application") {
      const auth = await requireAdminSession(req, res, { requireCsrf: false });
      if (!auth) return;
      const [notes, tasks, sessions, rooms] = await Promise.all([
        queryAll(
          `SELECT n.id, n.title, length(n.content) AS chars, n.updated_at, u.name AS owner_name, u.email AS owner_email
           FROM notes n JOIN users u ON u.id = n.user_id ORDER BY n.updated_at DESC LIMIT 40`
        ),
        queryAll(
          `SELECT t.id, t.subject, t.title, t.priority, t.due_date, t.completed, u.name AS owner_name
           FROM tasks t JOIN users u ON u.id = t.user_id ORDER BY t.updated_at DESC LIMIT 40`
        ),
        queryAll(
          `SELECT f.id, f.subject, f.duration, f.completed_at, f.status, u.name AS owner_name
           FROM focus_sessions f JOIN users u ON u.id = f.user_id ORDER BY f.completed_at DESC LIMIT 40`
        ),
        queryAll(
          `SELECT r.id, r.name, r.created_at, u.name AS creator_name
           FROM study_rooms r LEFT JOIN users u ON u.id = r.created_by ORDER BY r.created_at DESC LIMIT 40`
        ),
      ]);
      return res.status(200).json({ notes, tasks, sessions, rooms });
    }

    // GET /api/admin/analytics
    if (req.method === "GET" && sub === "analytics") {
      const auth = await requireAdminSession(req, res, { requireCsrf: false });
      if (!auth) return;
      const [bySubject, monthlyRegs, loginSeries, topStudents] = await Promise.all([
        queryAll(`SELECT subject, COUNT(*) AS sessions, COALESCE(SUM(duration), 0) AS minutes FROM focus_sessions GROUP BY subject ORDER BY minutes DESC LIMIT 12`),
        queryAll(`SELECT substr(created_at, 1, 7) AS month, COUNT(*) AS users FROM users GROUP BY month ORDER BY month ASC LIMIT 12`),
        queryAll(`SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS logins FROM login_attempts WHERE success = 1 AND substr(created_at,1,10) >= ? GROUP BY day ORDER BY day ASC`, [isoDateDaysAgo(29)]),
        queryAll(
          `SELECT u.id, u.name, u.email, COALESCE(SUM(f.duration), 0) AS minutes, COUNT(f.id) AS sessions
           FROM users u LEFT JOIN focus_sessions f ON f.user_id = u.id
           WHERE u.role = 'STUDENT'
           GROUP BY u.id ORDER BY minutes DESC LIMIT 10`
        ),
      ]);
      return res.status(200).json({ bySubject, monthlyRegs, loginSeries, topStudents });
    }

    // GET /api/admin/audit-logs | security-events | accounts
    if (req.method === "GET" && sub === "audit-logs") {
      const auth = await requireAdminSession(req, res, { requireCsrf: false });
      if (!auth) return;
      const logs = await queryAll(
        `SELECT al.*, u.name AS admin_name, u.email AS admin_email
         FROM audit_logs al LEFT JOIN users u ON u.id = al.admin_user_id
         ORDER BY al.created_at DESC LIMIT 100`
      );
      return res.status(200).json({ logs });
    }

    if (req.method === "GET" && sub === "security-events") {
      const auth = await requireAdminSession(req, res, { requireCsrf: false });
      if (!auth) return;
      const [attempts, securityAudits] = await Promise.all([
        queryAll(`SELECT * FROM login_attempts ORDER BY created_at DESC LIMIT 80`),
        queryAll(
          `SELECT al.*, u.name AS admin_name
           FROM audit_logs al LEFT JOIN users u ON u.id = al.admin_user_id
           WHERE al.action LIKE '%FAILED%' OR al.action LIKE '%RATE%' OR al.action LIKE '%SUSPENDED%' OR al.action LIKE '%ROLE%' OR al.action LIKE '%DELETED%'
           ORDER BY al.created_at DESC LIMIT 60`
        ),
      ]);
      return res.status(200).json({ attempts, securityAudits });
    }

    if (sub === "accounts") {
      if (req.method === "GET") {
        const auth = await requireAdminSession(req, res, { requireCsrf: false });
        if (!auth) return;
        const accounts = await queryAll(
          `SELECT aa.id, aa.admin_username, aa.created_at, u.id AS user_id, u.name, u.email, u.role, u.status, u.last_login_at
           FROM admin_accounts aa JOIN users u ON u.id = aa.user_id ORDER BY aa.created_at ASC`
        );
        return res.status(200).json({ accounts });
      }
      if (req.method === "POST") {
        const auth = await requireAdminSession(req, res, { reauthPassword: body.reauthPassword || "" });
        if (!auth) return;
        if (auth.user.role !== "SUPER_ADMIN") {
          return res.status(403).json({ error: "Only SUPER_ADMIN can create administrator accounts." });
        }
        const adminUsername = String(body.adminUsername || "").trim();
        const name = String(body.name || "").trim();
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const role = body.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "ADMIN";

        if (adminUsername.length < 3 || name.length < 2 || !validateEmail(email)) {
          return res.status(400).json({ error: "Valid admin username, full name, and email are required." });
        }
        const pwErr = validateStrongPassword(password);
        if (pwErr) return res.status(400).json({ error: pwErr });

        const dup = await queryOne(
          `SELECT u.id FROM users u LEFT JOIN admin_accounts aa ON aa.user_id = u.id WHERE u.email = ? OR LOWER(COALESCE(aa.admin_username,'')) = LOWER(?)`,
          [email, adminUsername]
        );
        if (dup) return res.status(409).json({ error: "Email or admin username already in use." });

        const hash = await hashPassword(password);
        const now = new Date().toISOString();
        const userId = `adm_${crypto.randomUUID()}`;
        await withTransaction(async (tx) => {
          await tx.execute(
            `INSERT INTO users (id, name, email, password_hash, role, status, email_verified, must_change_password, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'ACTIVE', 1, 1, ?, ?)`,
            [userId, name, email, hash, role, now, now]
          );
          await tx.execute(
            `INSERT INTO admin_accounts (id, user_id, admin_username, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
            [`aa_${crypto.randomUUID()}`, userId, adminUsername, now, now]
          );
        });
        await logAudit(req, auth.user.id, "ADMIN_ACCOUNT_CREATED", "admin", userId, { adminUsername, role });
        return res.status(201).json({ ok: true, userId });
      }
    }

    // ---- Database Overview, Backup, Export & Restore ----
    if (req.method === "GET" && sub === "database/overview") {
      const auth = await requireAdminSession(req, res, { requireCsrf: false });
      if (!auth) return;
      const tables = [
        "users", "sessions", "password_reset_tokens", "admin_accounts", "notes", "tasks",
        "focus_sessions", "flashcards", "quizzes", "study_rooms", "audit_logs",
        "login_attempts", "app_settings", "notifications", "user_study_meta", "database_backups",
      ];
      const counts = {};
      for (const tbl of tables) {
        const r = await queryOne(`SELECT COUNT(*) AS c FROM ${tbl}`);
        counts[tbl] = Number(r?.c || 0);
      }
      const backups = await queryAll(
        `SELECT b.id, b.summary_json, b.created_at, u.name AS created_by_name
         FROM database_backups b LEFT JOIN users u ON u.id = b.created_by
         ORDER BY b.created_at DESC LIMIT 15`
      );
      return res.status(200).json({ dbInfo: getDbInfo(), counts, backups });
    }

    if (req.method === "POST" && sub === "database/backup") {
      const auth = await requireAdminSession(req, res);
      if (!auth) return;
      const [users, notes, tasks, focusSessions, flashcards, quizzes, studyRooms, appSettings, userStudyMeta] =
        await Promise.all([
          queryAll(`SELECT id, name, email, role, status, email_verified, created_at, updated_at, last_login_at FROM users`),
          queryAll(`SELECT * FROM notes`),
          queryAll(`SELECT * FROM tasks`),
          queryAll(`SELECT * FROM focus_sessions`),
          queryAll(`SELECT * FROM flashcards`),
          queryAll(`SELECT * FROM quizzes`),
          queryAll(`SELECT * FROM study_rooms`),
          queryAll(`SELECT * FROM app_settings`),
          queryAll(`SELECT * FROM user_study_meta`),
        ]);

      const payload = { version: 1, exportedAt: new Date().toISOString(), users, notes, tasks, focusSessions, flashcards, quizzes, studyRooms, appSettings, userStudyMeta };
      const summary = {
        users: users.length,
        notes: notes.length,
        tasks: tasks.length,
        focusSessions: focusSessions.length,
        quizzes: quizzes.length,
      };
      const id = `bak_${Date.now()}`;
      const now = new Date().toISOString();
      await execRaw(
        `INSERT INTO database_backups (id, created_by, summary_json, payload_json, created_at) VALUES (?, ?, ?, ?, ?)`,
        [id, auth.user.id, JSON.stringify(summary), JSON.stringify(payload), now]
      );
      await logAudit(req, auth.user.id, "DATABASE_BACKUP_CREATED", "database", id, summary);
      return res.status(201).json({ ok: true, backupId: id, createdAt: now, summary });
    }

    // ---- NOVA AI Provider Diagnostics & Live Test (Admin Only) ----
    if (req.method === "GET" && sub === "nova/status") {
      const auth = await requireAdminSession(req, res, { requireCsrf: false });
      if (!auth) return;
      const [recentLogs, totals] = await Promise.all([
        queryAll(
          `SELECT id, provider, model, latency_ms, status, error_code, created_at
           FROM nova_usage_logs ORDER BY created_at DESC LIMIT 12`
        ),
        queryOne(
          `SELECT COUNT(*) AS total,
                  SUM(CASE WHEN status = 'ok' THEN 1 ELSE 0 END) AS succeeded,
                  SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) AS failed
           FROM nova_usage_logs WHERE created_at >= ?`,
          [new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()]
        ),
      ]);
      return res.status(200).json({
        ok: true,
        diagnostics: getAdminProviderDiagnostics(),
        setup: getSetupInstructions(),
        last24h: {
          total: Number(totals?.total || 0),
          succeeded: Number(totals?.succeeded || 0),
          failed: Number(totals?.failed || 0),
        },
        recentLogs,
      });
    }

    if (req.method === "POST" && sub === "nova/test") {
      const auth = await requireAdminSession(req, res);
      if (!auth) return;
      const startedAt = Date.now();
      try {
        const result = await executeNovaChain({
          systemInstruction: "You are NOVA. Answer briefly.",
          messages: [{ role: "user", content: "Reply with OK." }],
          maxOutputTokens: 32,
          temperature: 0.1,
          stream: false,
        });
        const latencyMs = Date.now() - startedAt;
        await logAudit(req, auth.user.id, "NOVA_HEALTH_CHECK_OK", "nova", result.provider, {
          model: result.model,
          latencyMs,
        });
        return res.status(200).json({
          ok: true,
          provider: result.provider,
          model: result.model,
          latencyMs,
          preview: result.text.trim().slice(0, 100),
        });
      } catch (err) {
        await logAudit(req, auth.user.id, "NOVA_HEALTH_CHECK_FAILED", "nova", err.provider || "none", {
          code: err.code || "PROVIDER_ERROR",
          diagnosticCode: err.diagnosticCode || "",
        });
        return res.status(err.status || 502).json({
          ok: false,
          error: err.message || "AI connection check failed.",
          code: err.code || "PROVIDER_ERROR",
          diagnosticCode: err.diagnosticCode || "",
          setup: getSetupInstructions(),
        });
      }
    }

    if (req.method === "GET" && sub === "database/export") {
      const auth = await requireAdminSession(req, res, { requireCsrf: false });
      if (!auth) return;
      const format = getQueryParam(req, "format", "json").toLowerCase();
      const target = getQueryParam(req, "target", "users").toLowerCase();

      if (format === "csv" && target === "users") {
        const rows = await queryAll(
          `SELECT id, name, email, role, status, created_at, last_login_at FROM users ORDER BY created_at DESC`
        );
        const header = "id,name,email,role,status,created_at,last_login_at";
        const csv = [
          header,
          ...rows.map((r) => [r.id, r.name, r.email, r.role, r.status, r.created_at, r.last_login_at || ""].map(csvEscape).join(",")),
        ].join("\n");
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="astrivo_users_${isoDateDaysAgo(0)}.csv"`);
        await logAudit(req, auth.user.id, "DATABASE_EXPORT_CSV", "users", null, { count: rows.length });
        return res.status(200).send(csv);
      }

      if (format === "csv" && target === "analytics") {
        const rows = await queryAll(
          `SELECT substr(completed_at,1,10) AS date, subject, COUNT(*) AS sessions, COALESCE(SUM(duration),0) AS minutes
           FROM focus_sessions GROUP BY date, subject ORDER BY date DESC`
        );
        const csv = ["date,subject,sessions,minutes", ...rows.map((r) => [r.date, r.subject, r.sessions, r.minutes].map(csvEscape).join(","))].join("\n");
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="astrivo_analytics_${isoDateDaysAgo(0)}.csv"`);
        await logAudit(req, auth.user.id, "DATABASE_EXPORT_CSV", "analytics", null, { count: rows.length });
        return res.status(200).send(csv);
      }

      const [users, notes, tasks, focusSessions, flashcards, quizzes, appSettings] = await Promise.all([
        queryAll(`SELECT id, name, email, role, status, created_at, last_login_at FROM users`),
        queryAll(`SELECT * FROM notes`),
        queryAll(`SELECT * FROM tasks`),
        queryAll(`SELECT * FROM focus_sessions`),
        queryAll(`SELECT * FROM flashcards`),
        queryAll(`SELECT * FROM quizzes`),
        queryAll(`SELECT * FROM app_settings`),
      ]);
      await logAudit(req, auth.user.id, "DATABASE_EXPORT_JSON", "database", null);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="astrivo_db_export_${isoDateDaysAgo(0)}.json"`);
      return res.status(200).send(JSON.stringify({ exportedAt: new Date().toISOString(), users, notes, tasks, focusSessions, flashcards, quizzes, appSettings }, null, 2));
    }

    if (req.method === "POST" && sub === "database/restore") {
      const auth = await requireAdminSession(req, res, { reauthPassword: body.reauthPassword || "" });
      if (!auth) return;
      if (body.confirmRestore !== true) {
        return res.status(400).json({ error: "Explicit restore confirmation is required." });
      }
      const bak = await queryOne(`SELECT id, payload_json FROM database_backups WHERE id = ?`, [String(body.backupId || "")]);
      if (!bak) return res.status(404).json({ error: "Backup snapshot not found." });
      const payload = JSON.parse(bak.payload_json || "{}");

      // Restore non-credential workspace tables inside a transaction safely
      await withTransaction(async (tx) => {
        await tx.execute(`DELETE FROM notes`);
        for (const n of payload.notes || []) {
          await tx.execute(`INSERT OR IGNORE INTO notes (id, user_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`, [
            n.id, n.user_id, n.title, n.content, n.created_at, n.updated_at,
          ]);
        }
        await tx.execute(`DELETE FROM tasks`);
        for (const t of payload.tasks || []) {
          await tx.execute(
            `INSERT OR IGNORE INTO tasks (id, user_id, subject, title, description, priority, difficulty, hours, due_date, completed, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [t.id, t.user_id, t.subject, t.title, t.description, t.priority, t.difficulty, t.hours, t.due_date, t.completed, t.created_at, t.updated_at]
          );
        }
        await tx.execute(`DELETE FROM focus_sessions`);
        for (const f of payload.focusSessions || []) {
          await tx.execute(
            `INSERT OR IGNORE INTO focus_sessions (id, user_id, subject, duration, started_at, completed_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [f.id, f.user_id, f.subject, f.duration, f.started_at, f.completed_at, f.status]
          );
        }
      });
      await logAudit(req, auth.user.id, "DATABASE_BACKUP_RESTORED", "database", bak.id);
      return res.status(200).json({ ok: true, restoredBackupId: bak.id });
    }

    // ---- App Settings ----
    if (sub === "settings") {
      if (req.method === "GET") {
        const auth = await requireAdminSession(req, res, { requireCsrf: false });
        if (!auth) return;
        const rows = await queryAll(`SELECT setting_key, setting_value, updated_at FROM app_settings`);
        const settings = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
        return res.status(200).json({ settings });
      }
      if (req.method === "PATCH") {
        const auth = await requireAdminSession(req, res);
        if (!auth) return;
        const updates = body.settings && typeof body.settings === "object" ? body.settings : body;
        const allowed = ["allow_student_signup", "maintenance_mode", "default_daily_goal_minutes", "site_announcement", "team_profiles"];
        const now = new Date().toISOString();
        for (const k of allowed) {
          if (updates[k] !== undefined) {
            const valStr = typeof updates[k] === "string" ? updates[k] : JSON.stringify(updates[k]);
            await execRaw(
              `INSERT INTO app_settings (id, setting_key, setting_value, updated_at)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = excluded.updated_at`,
              [`set_${k}`, k, valStr, now]
            );
          }
        }
        await logAudit(req, auth.user.id, "APP_SETTINGS_UPDATED", "settings", null, updates);
        return res.status(200).json({ ok: true });
      }
    }

    return res.status(404).json({ error: "Admin endpoint not found." });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Admin server error" });
  }
}

module.exports = handleAdminRequest;
