import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

// Configure isolated temp SQLite database & test admin bootstrap env vars BEFORE importing handlers
const tempDbPath = path.join(os.tmpdir(), `astrivo-test-${Date.now()}.db`);
process.env.SQLITE_DB_PATH = tempDbPath;
process.env.ADMIN_USERNAME = "superadmin";
process.env.ADMIN_BOOTSTRAP_PASSWORD = "AdminBootPassword123";
process.env.ALLOW_DEV_RESET_PREVIEW = "true";

const { resetDbClientForTests, queryOne } = require("../server/database.js");
const { ensureSchema, resetSchemaCacheForTests } = require("../server/migrations.js");
const authHandler = require("../server/authHandler.js");
const studyHandler = require("../server/studyHandler.js");
const adminHandler = require("../server/adminHandler.js");
const roomHandler = require("../api/room.js");
const notifyHandler = require("../api/notify.js");
const syncHandler = require("../api/sync.js");

function makeCookieJar() {
  const map = new Map();
  return {
    ingest(setCookieHeader) {
      if (!setCookieHeader) return;
      const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
      for (const raw of list) {
        const pair = raw.split(";")[0];
        const eq = pair.indexOf("=");
        if (eq > 0) {
          const k = pair.slice(0, eq).trim();
          const v = pair.slice(eq + 1).trim();
          if (!v || raw.includes("Max-Age=0")) map.delete(k);
          else map.set(k, v);
        }
      }
    },
    header() {
      return [...map.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
    },
    get(name) {
      const val = map.get(name);
      return val ? decodeURIComponent(val) : "";
    },
  };
}

async function invoke(handler, { method = "GET", url, body = null, jar = null, csrf = "" }) {
  const headers = { "x-forwarded-for": "127.0.0.1" };
  if (jar && jar.header()) headers.cookie = jar.header();
  if (csrf) headers["x-csrf-token"] = csrf;
  const req = { method, url, body, headers, query: {} };
  let statusCode = 200;
  let payload = null;
  const resHeaders = {};
  const res = {
    setHeader(k, v) { resHeaders[k.toLowerCase()] = v; },
    getHeader(k) { return resHeaders[k.toLowerCase()]; },
    status(c) { statusCode = c; return res; },
    json(obj) { payload = obj; return res; },
    send(raw) { payload = raw; return res; },
  };
  await handler(req, res);
  if (jar) jar.ingest(resHeaders["set-cookie"]);
  return { status: statusCode, data: payload, headers: resHeaders };
}

test.before(async () => {
  resetDbClientForTests();
  resetSchemaCacheForTests();
  await ensureSchema();
});

test.after(() => {
  resetDbClientForTests();
  for (const suffix of ["", "-shm", "-wal"]) {
    try { fs.unlinkSync(tempDbPath + suffix); } catch {}
  }
});

test("End-to-end Student Auth, Isolation, Password Reset, RBAC & Admin Operations", async () => {
  const jarA = makeCookieJar();
  const jarB = makeCookieJar();

  // 1. Validation & Signup Student A (attempting role escalation via body should be ignored -> STUDENT)
  const badPw = await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/signup",
    jar: jarA,
    body: { name: "Alice", email: "alice@uni.edu", password: "weak", confirmPassword: "weak", acceptedTerms: true },
  });
  assert.equal(badPw.status, 400);

  const regA = await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/signup",
    jar: jarA,
    body: {
      name: "Alice Scholar",
      email: "alice@uni.edu",
      password: "Password123",
      confirmPassword: "Password123",
      acceptedTerms: true,
      role: "SUPER_ADMIN", // Must NOT elevate!
    },
  });
  assert.equal(regA.status, 201);
  assert.equal(regA.data.user.role, "STUDENT");

  // Duplicate email rejected
  const dup = await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/signup",
    body: { name: "Alice 2", email: "alice@uni.edu", password: "Password123", confirmPassword: "Password123", acceptedTerms: true },
  });
  assert.equal(dup.status, 409);

  // Password hashed in SQLite (never plaintext)
  const dbAlice = await queryOne(`SELECT password_hash, role FROM users WHERE email = 'alice@uni.edu'`);
  assert.ok(dbAlice.password_hash.startsWith("$2"));
  assert.equal(dbAlice.role, "STUDENT");

  // 2. User-scoped data isolation & CSRF enforcement
  const noCsrf = await invoke(studyHandler, {
    method: "PUT",
    url: "/api/study/state",
    jar: jarA,
    body: { data: { notebooks: { Secret: "Alice private note" }, tasks: [], sessions: [] } },
  });
  assert.equal(noCsrf.status, 403);

  const saveA = await invoke(studyHandler, {
    method: "PUT",
    url: "/api/study/state",
    jar: jarA,
    csrf: jarA.get("astrivo_csrf"),
    body: {
      data: {
        notebooks: { OS: "Alice OS notes" },
        tasks: [{ id: "t1", subject: "OS", title: "Alice Task", due: "2026-12-10", hours: 2, difficulty: 4, done: true }],
        sessions: [{ date: "2026-12-06", subject: "OS", minutes: 40 }],
      },
    },
  });
  assert.equal(saveA.status, 200);

  // Signup Student B -> must see ZERO of Alice's data & ZERO admin access
  await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/signup",
    jar: jarB,
    body: { name: "Bob Scholar", email: "bob@uni.edu", password: "Password123", confirmPassword: "Password123", acceptedTerms: true },
  });
  const stateB = await invoke(studyHandler, { method: "GET", url: "/api/study/state", jar: jarB });
  assert.equal(stateB.status, 200);
  assert.equal(Object.keys(stateB.data.data.notebooks).length, 0);
  assert.equal(stateB.data.data.tasks.length, 0);

  // Student cannot access ANY Admin endpoint -> 403
  const forbiddenStats = await invoke(adminHandler, { method: "GET", url: "/api/admin/dashboard/stats", jar: jarB });
  assert.equal(forbiddenStats.status, 403);
  const forbiddenUsers = await invoke(adminHandler, { method: "GET", url: "/api/admin/users", jar: jarB });
  assert.equal(forbiddenUsers.status, 403);

  // 3. Forgot & Reset Password flow
  const forgot = await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/forgot-password",
    body: { email: "bob@uni.edu" },
  });
  assert.equal(forgot.status, 200);
  assert.ok(forgot.data.devPreviewToken);

  const reset = await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/reset-password",
    body: { token: forgot.data.devPreviewToken, newPassword: "NewPassword123", confirmPassword: "NewPassword123" },
  });
  assert.equal(reset.status, 200);

  const oldLoginFail = await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/login",
    body: { email: "bob@uni.edu", password: "Password123" },
  });
  assert.equal(oldLoginFail.status, 401);

  // 4. Admin Rate Limiting (brute-force protection) + Admin Auth + RBAC + DB Operations
  for (let k = 0; k < 5; k++) {
    const fail = await invoke(adminHandler, {
      method: "POST",
      url: "/api/admin/auth/login",
      body: { username: "rate_test_admin", password: "WrongPassword1" },
    });
    assert.equal(fail.status, 401);
  }
  const blocked = await invoke(adminHandler, {
    method: "POST",
    url: "/api/admin/auth/login",
    body: { username: "rate_test_admin", password: "WrongPassword1" },
  });
  assert.equal(blocked.status, 429);

  // Valid Admin Login with seeded bootstrap SUPER_ADMIN
  const admJar = makeCookieJar();
  const admLogin = await invoke(adminHandler, {
    method: "POST",
    url: "/api/admin/auth/login",
    jar: admJar,
    body: { username: "superadmin", password: "AdminBootPassword123" },
  });
  assert.equal(admLogin.status, 200);
  assert.equal(admLogin.data.admin.role, "SUPER_ADMIN");
  assert.equal(admLogin.data.admin.mustChangePassword, true);

  // Change initial password
  const admChg = await invoke(adminHandler, {
    method: "POST",
    url: "/api/admin/auth/change-password",
    jar: admJar,
    csrf: admJar.get("astrivo_csrf"),
    body: { currentPassword: "AdminBootPassword123", newPassword: "SuperStrongAdmin99", confirmPassword: "SuperStrongAdmin99" },
  });
  assert.equal(admChg.status, 200);

  // Real DB Stats
  const stats = await invoke(adminHandler, { method: "GET", url: "/api/admin/dashboard/stats", jar: admJar });
  assert.equal(stats.status, 200);
  assert.equal(stats.data.kpis.totalUsers, 3); // Alice, Bob, superadmin
  assert.equal(stats.data.kpis.totalNotes, 1);
  assert.equal(stats.data.kpis.totalTasksCompleted, 1);
  assert.equal(stats.data.kpis.totalFocusSessions, 1);

  // List Users exposes zero password_hash secrets
  const userList = await invoke(adminHandler, { method: "GET", url: "/api/admin/users?search=alice", jar: admJar });
  assert.equal(userList.status, 200);
  assert.equal(userList.data.users.length, 1);
  assert.equal(userList.data.users[0].password_hash, undefined);

  // Suspend Alice -> revokes her active session immediately
  const sus = await invoke(adminHandler, {
    method: "PATCH",
    url: `/api/admin/users/${regA.data.user.id}/status`,
    jar: admJar,
    csrf: admJar.get("astrivo_csrf"),
    body: { status: "SUSPENDED" },
  });
  assert.equal(sus.status, 200);

  const aliceMeAfterSuspend = await invoke(authHandler, { method: "GET", url: "/api/auth/me", jar: jarA });
  assert.equal(aliceMeAfterSuspend.data.authenticated, false);

  // Backup + Export + Delete Re-auth Check
  const bak = await invoke(adminHandler, {
    method: "POST",
    url: "/api/admin/database/backup",
    jar: admJar,
    csrf: admJar.get("astrivo_csrf"),
  });
  assert.equal(bak.status, 201);
  assert.ok(bak.data.backupId);

  const expCsv = await invoke(adminHandler, {
    method: "GET",
    url: "/api/admin/database/export?format=csv&target=users",
    jar: admJar,
  });
  assert.equal(expCsv.status, 200);
  assert.ok(expCsv.data.includes("alice@uni.edu"));

  const delWrongPw = await invoke(adminHandler, {
    method: "DELETE",
    url: `/api/admin/users/${regA.data.user.id}`,
    jar: admJar,
    csrf: admJar.get("astrivo_csrf"),
    body: { reauthPassword: "WrongPassword" },
  });
  assert.equal(delWrongPw.status, 403);

  const delOk = await invoke(adminHandler, {
    method: "DELETE",
    url: `/api/admin/users/${regA.data.user.id}`,
    jar: admJar,
    csrf: admJar.get("astrivo_csrf"),
    body: { reauthPassword: "SuperStrongAdmin99" },
  });
  assert.equal(delOk.status, 200);

  // Audit logs captured admin actions
  const audits = await invoke(adminHandler, { method: "GET", url: "/api/admin/audit-logs", jar: admJar });
  assert.equal(audits.status, 200);
  assert.ok(audits.data.logs.some((l) => l.action === "USER_DELETED"));
  assert.ok(audits.data.logs.some((l) => l.action === "DATABASE_BACKUP_CREATED"));

  // 5. Team profiles: students cannot edit (403); admin email login + PATCH /api/admin/settings persists to GET /api/auth/team
  const studentPatchTeam = await invoke(adminHandler, {
    method: "PATCH",
    url: "/api/admin/settings",
    jar: jarB,
    csrf: jarB.get("astrivo_csrf"),
    body: { team_profiles: { abhinav: { about: "Unauthorized edit attempt" } } },
  });
  assert.equal(studentPatchTeam.status, 403);

  const admEmailJar = makeCookieJar();
  const admEmailLogin = await invoke(adminHandler, {
    method: "POST",
    url: "/api/admin/auth/login",
    jar: admEmailJar,
    body: { username: "superadmin@admin.astrivo.local", password: "SuperStrongAdmin99" },
  });
  assert.equal(admEmailLogin.status, 200);
  assert.equal(admEmailLogin.data.admin.role, "SUPER_ADMIN");

  const saveTeam = await invoke(adminHandler, {
    method: "PATCH",
    url: "/api/admin/settings",
    jar: admEmailJar,
    csrf: admEmailJar.get("astrivo_csrf"),
    body: {
      team_profiles: {
        abhinav: {
          about: "Lead Architect & Creator",
          socials: { github: "https://github.com/2Abhinav" },
        },
      },
    },
  });
  assert.equal(saveTeam.status, 200);

  const publicTeam = await invoke(authHandler, { method: "GET", url: "/api/auth/team" });
  assert.equal(publicTeam.status, 200);
  assert.equal(publicTeam.data.teamProfiles?.abhinav?.socials?.github, "https://github.com/2Abhinav");

  // 6. Student B remains permanently login-able across sessions until self-deletion with password confirmation
  const jarB2 = makeCookieJar();
  const reLoginB = await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/login",
    jar: jarB2,
    body: { email: "bob@uni.edu", password: "NewPassword123" },
  });
  assert.equal(reLoginB.status, 200);

  // 5b. Hardened /api/room, /api/notify, /api/sync endpoints block unauthenticated traffic & persist rooms in SQLite
  const anonRoom = await invoke(roomHandler, { method: "GET", url: "/api/room?code=SEC101" });
  assert.equal(anonRoom.status, 401);
  const anonNotify = await invoke(notifyHandler, { method: "POST", url: "/api/notify", body: { email: "evil@test.com", message: "spam" } });
  assert.ok([401, 403].includes(anonNotify.status));
  const anonSync = await invoke(syncHandler, { method: "GET", url: "/api/sync?userId=123" });
  assert.equal(anonSync.status, 401);

  const authRoomNoCsrf = await invoke(roomHandler, {
    method: "POST",
    url: "/api/room",
    jar: jarB2,
    body: { action: "message", code: "SEC101", text: "Hello room" },
  });
  assert.equal(authRoomNoCsrf.status, 403);

  const authRoomMsg = await invoke(roomHandler, {
    method: "POST",
    url: "/api/room",
    jar: jarB2,
    csrf: jarB2.get("astrivo_csrf"),
    body: { action: "message", code: "SEC101", text: "Hello room" },
  });
  assert.equal(authRoomMsg.status, 200, JSON.stringify(authRoomMsg.data));
  assert.ok(authRoomMsg.data.room.cheers.some((c) => c.includes("Hello room")));

  const authRoomGet = await invoke(roomHandler, { method: "GET", url: "/api/room?code=SEC101", jar: jarB2 });
  assert.equal(authRoomGet.status, 200);
  assert.ok(authRoomGet.data.room.cheers.some((c) => c.includes("Hello room")));

  const wrongDelSelf = await invoke(authHandler, {
    method: "DELETE",
    url: "/api/auth/account",
    jar: jarB2,
    csrf: jarB2.get("astrivo_csrf"),
    body: { password: "WrongPassword123" },
  });
  assert.equal(wrongDelSelf.status, 403);

  const delSelf = await invoke(authHandler, {
    method: "DELETE",
    url: "/api/auth/account",
    jar: jarB2,
    csrf: jarB2.get("astrivo_csrf"),
    body: { password: "NewPassword123" },
  });
  assert.equal(delSelf.status, 200);

  const loginAfterSelfDelete = await invoke(authHandler, {
    method: "POST",
    url: "/api/auth/login",
    body: { email: "bob@uni.edu", password: "NewPassword123" },
  });
  assert.equal(loginAfterSelfDelete.status, 401);
});
