// Normalized SQLite / Turso Schema + Idempotent Migration Runner + One-Time Admin Seeding
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { execRaw, queryOne } = require("./database");

let _schemaReadyPromise = null;

const SCHEMA_STATEMENTS = [
  `PRAGMA foreign_keys = ON`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'STUDENT' CHECK (role IN ('STUDENT', 'ADMIN', 'SUPER_ADMIN')),
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED')),
    email_verified INTEGER NOT NULL DEFAULT 0,
    must_change_password INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    last_login_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`,
  `CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status)`,
  `CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at)`,

  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    role_scope TEXT NOT NULL DEFAULT 'student' CHECK (role_scope IN ('student', 'admin')),
    ip_address TEXT,
    user_agent TEXT,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    revoked_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash)`,

  `CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_prt_token ON password_reset_tokens(token_hash)`,

  `CREATE TABLE IF NOT EXISTS admin_accounts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    admin_username TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id)`,

  `CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL DEFAULT 'General',
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    difficulty INTEGER NOT NULL DEFAULT 3,
    hours REAL NOT NULL DEFAULT 1,
    due_date TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id)`,

  `CREATE TABLE IF NOT EXISTS focus_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL DEFAULT 'General',
    duration INTEGER NOT NULL,
    started_at TEXT NOT NULL,
    completed_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'COMPLETED'
  )`,
  `CREATE INDEX IF NOT EXISTS idx_focus_user ON focus_sessions(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_focus_completed ON focus_sessions(completed_at)`,

  `CREATE TABLE IF NOT EXISTS flashcards (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    box INTEGER NOT NULL DEFAULT 0,
    due_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_flashcards_user ON flashcards(user_id)`,

  `CREATE TABLE IF NOT EXISTS quizzes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'Practice Quiz',
    score INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_quizzes_user ON quizzes(user_id)`,

  `CREATE TABLE IF NOT EXISTS study_rooms (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    admin_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    target_type TEXT,
    target_id TEXT,
    metadata TEXT,
    ip_address TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at)`,

  `CREATE TABLE IF NOT EXISTS login_attempts (
    id TEXT PRIMARY KEY,
    identifier_hash TEXT NOT NULL,
    portal TEXT NOT NULL DEFAULT 'student',
    success INTEGER NOT NULL DEFAULT 0,
    ip_address TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_attempts_lookup ON login_attempts(identifier_hash, portal, created_at)`,

  `CREATE TABLE IF NOT EXISTS app_settings (
    id TEXT PRIMARY KEY,
    setting_key TEXT NOT NULL UNIQUE,
    setting_value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id)`,

  `CREATE TABLE IF NOT EXISTS user_study_meta (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    meta_json TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS database_backups (
    id TEXT PRIMARY KEY,
    created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
    summary_json TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS nova_conversations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'New Conversation',
    mode TEXT NOT NULL DEFAULT 'general',
    summary TEXT NOT NULL DEFAULT '',
    document_ids_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_nova_conv_user ON nova_conversations(user_id, updated_at)`,

  `CREATE TABLE IF NOT EXISTS nova_messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL REFERENCES nova_conversations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    attachments_json TEXT NOT NULL DEFAULT '[]',
    actions_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_nova_msg_conv ON nova_messages(conversation_id, created_at)`,

  `CREATE TABLE IF NOT EXISTS nova_documents (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size INTEGER NOT NULL DEFAULT 0,
    page_count INTEGER NOT NULL DEFAULT 1,
    char_count INTEGER NOT NULL DEFAULT 0,
    scanned_notice TEXT NOT NULL DEFAULT '',
    chunks_json TEXT NOT NULL DEFAULT '[]',
    summary TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_nova_docs_user ON nova_documents(user_id, created_at)`,

  `CREATE TABLE IF NOT EXISTS nova_usage_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    prompt_tokens_est INTEGER NOT NULL DEFAULT 0,
    completion_tokens_est INTEGER NOT NULL DEFAULT 0,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    error_code TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_nova_usage_user_time ON nova_usage_logs(user_id, created_at)`,

  `CREATE TABLE IF NOT EXISTS co_study_rooms (
    room_code TEXT PRIMARY KEY,
    state_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
];

async function runMigrations() {
  for (const stmt of SCHEMA_STATEMENTS) {
    await execRaw(stmt);
  }
  const now = new Date().toISOString();
  const defaults = [
    ["allow_student_signup", "true"],
    ["maintenance_mode", "false"],
    ["default_daily_goal_minutes", "120"],
    ["site_announcement", ""],
    ["team_profiles", "{}"],
  ];
  for (const [k, v] of defaults) {
    await execRaw(
      `INSERT OR IGNORE INTO app_settings (id, setting_key, setting_value, updated_at) VALUES (?, ?, ?, ?)`,
      [`set_${k}`, k, v, now]
    );
  }
}

async function seedAdminFromEnv() {
  const adminUsername = (process.env.ADMIN_USERNAME || "").trim();
  const rawHash = (process.env.ADMIN_PASSWORD_HASH || "").trim();
  const bootstrapPlain = (process.env.ADMIN_BOOTSTRAP_PASSWORD || "").trim();
  if (!adminUsername || (!rawHash && !bootstrapPlain)) {
    return { seeded: false, reason: "ADMIN_USERNAME / ADMIN_PASSWORD_HASH env vars not set" };
  }

  const existing = await queryOne(
    `SELECT aa.user_id FROM admin_accounts aa JOIN users u ON u.id = aa.user_id WHERE LOWER(aa.admin_username) = LOWER(?) OR LOWER(u.email) = LOWER(?)`,
    [adminUsername, adminUsername]
  );
  if (existing) {
    return { seeded: false, reason: "Admin account already exists", adminId: existing.user_id };
  }

  const passwordHash = rawHash || (await bcrypt.hash(bootstrapPlain, 12));
  const now = new Date().toISOString();
  const defaultEmail = adminUsername.includes("@") ? adminUsername : `${adminUsername}@admin.astrivo.local`;
  const adminEmail = (process.env.ADMIN_EMAIL || defaultEmail).toLowerCase();
  const forceChange =
    process.env.ADMIN_FORCE_PASSWORD_CHANGE !== undefined
      ? process.env.ADMIN_FORCE_PASSWORD_CHANGE === "true"
      : Boolean(bootstrapPlain);

  const existingUserByEmail = await queryOne(`SELECT id FROM users WHERE LOWER(email) = LOWER(?)`, [adminEmail]);
  let userId = existingUserByEmail?.id;
  if (!userId) {
    userId = `adm_${crypto.randomUUID()}`;
    await execRaw(
      `INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status, email_verified, must_change_password, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'SUPER_ADMIN', 'ACTIVE', 1, ?, ?, ?)`,
      [userId, process.env.ADMIN_DISPLAY_NAME || "Abhinav (Admin)", adminEmail, passwordHash, forceChange ? 1 : 0, now, now]
    );
    const resolved = await queryOne(`SELECT id FROM users WHERE LOWER(email) = LOWER(?)`, [adminEmail]);
    userId = resolved?.id || userId;
  } else {
    await execRaw(
      `UPDATE users SET name = ?, password_hash = ?, role = 'SUPER_ADMIN', status = 'ACTIVE', email_verified = 1, must_change_password = ?, updated_at = ? WHERE id = ?`,
      [process.env.ADMIN_DISPLAY_NAME || "Abhinav (Admin)", passwordHash, forceChange ? 1 : 0, now, userId]
    );
  }
  await execRaw(
    `INSERT OR IGNORE INTO admin_accounts (id, user_id, admin_username, created_at, updated_at) VALUES (?, ?, ?, ?, ?)`,
    [`aa_${crypto.randomUUID()}`, userId, adminUsername, now, now]
  );
  return { seeded: true, adminId: userId, adminUsername };
}

async function ensureSchema() {
  if (!_schemaReadyPromise) {
    _schemaReadyPromise = (async () => {
      await runMigrations();
      await seedAdminFromEnv();
    })().catch((err) => {
      _schemaReadyPromise = null;
      throw err;
    });
  }
  return _schemaReadyPromise;
}

function resetSchemaCacheForTests() {
  _schemaReadyPromise = null;
}

module.exports = {
  SCHEMA_STATEMENTS,
  runMigrations,
  seedAdminFromEnv,
  ensureSchema,
  resetSchemaCacheForTests,
};
