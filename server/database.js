// Centralized SQLite / Turso libSQL connection (CommonJS for Vercel Serverless Functions)
const fs = require("fs");
const path = require("path");
const { createClient } = require("@libsql/client");

let _client = null;
let _dbInfo = null;

function findTursoEnvPair() {
  const directUrl = (
    process.env.TURSO_DATABASE_URL ||
    process.env.TURSO_URL ||
    process.env.LIBSQL_DATABASE_URL ||
    process.env.LIBSQL_URL ||
    ""
  ).trim();
  const directToken = (
    process.env.TURSO_AUTH_TOKEN ||
    process.env.TURSO_TOKEN ||
    process.env.LIBSQL_AUTH_TOKEN ||
    process.env.LIBSQL_TOKEN ||
    ""
  ).trim();
  if (directUrl) return { url: directUrl, token: directToken };

  // Support Vercel Marketplace prefixes like <PREFIX>_TURSO_DATABASE_URL + <PREFIX>_TURSO_AUTH_TOKEN
  for (const [key, val] of Object.entries(process.env)) {
    if (!val || !key.endsWith("_TURSO_DATABASE_URL")) continue;
    const prefix = key.slice(0, -"TURSO_DATABASE_URL".length);
    const token = (process.env[`${prefix}TURSO_AUTH_TOKEN`] || process.env[`${prefix}AUTH_TOKEN`] || "").trim();
    return { url: String(val).trim(), token };
  }
  return { url: "", token: "" };
}

function resolveDbConfig() {
  const { url: tursoUrl, token: tursoToken } = findTursoEnvPair();
  if (tursoUrl) {
    return {
      url: tursoUrl,
      authToken: tursoToken || undefined,
      mode: "turso-persistent",
      note: "Connected to Turso libSQL persistent database.",
    };
  }

  const customLocal = (process.env.SQLITE_DB_PATH || "").trim();
  const isVercel = Boolean(process.env.VERCEL);
  const filePath = customLocal
    ? path.resolve(customLocal)
    : isVercel
      ? "/tmp/astrivo.db"
      : path.join(process.cwd(), "data", "astrivo.db");

  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  return {
    url: `file:${filePath.replace(/\\/g, "/")}`,
    authToken: undefined,
    mode: isVercel ? "ephemeral-tmp" : "local-sqlite",
    filePath,
    note: isVercel
      ? "WARNING: TURSO_DATABASE_URL is not configured; using temporary /tmp SQLite which resets across cold starts."
      : `Local SQLite file at ${filePath}`,
  };
}

function getDbClient() {
  if (_client) return _client;
  const cfg = resolveDbConfig();
  _dbInfo = cfg;
  _client = createClient({
    url: cfg.url,
    authToken: cfg.authToken,
  });
  return _client;
}

function getDbInfo() {
  if (!_dbInfo) resolveDbConfig();
  return _dbInfo || resolveDbConfig();
}

function resetDbClientForTests() {
  if (_client && typeof _client.close === "function") {
    try { _client.close(); } catch {}
  }
  _client = null;
  _dbInfo = null;
}

async function execRaw(sql, args = []) {
  const client = getDbClient();
  return client.execute({ sql, args });
}

async function queryAll(sql, args = []) {
  const res = await execRaw(sql, args);
  return res.rows || [];
}

async function queryOne(sql, args = []) {
  const rows = await queryAll(sql, args);
  return rows[0] || null;
}

async function withTransaction(fn) {
  const client = getDbClient();
  const tx = await client.transaction("write");
  const wrapped = {
    execute: (sql, args = []) => tx.execute({ sql, args }),
    queryAll: async (sql, args = []) => (await tx.execute({ sql, args })).rows || [],
    queryOne: async (sql, args = []) => ((await tx.execute({ sql, args })).rows || [])[0] || null,
  };
  try {
    const out = await fn(wrapped);
    await tx.commit();
    return out;
  } catch (err) {
    try {
      await tx.rollback();
    } catch {}
    throw err;
  }
}

module.exports = {
  getDbClient,
  getDbInfo,
  resetDbClientForTests,
  execRaw,
  queryAll,
  queryOne,
  withTransaction,
};
