import bcrypt from "bcryptjs";
import { runMigrations, seedAdminFromEnv } from "../server/migrations.js";

await runMigrations();

if (process.argv.includes("--hash")) {
  const pw = process.argv[process.argv.indexOf("--hash") + 1] || "";
  if (!pw) {
    console.error("Usage: node scripts/seed-admin.mjs --hash <your-strong-password>");
    process.exit(1);
  }
  const hash = await bcrypt.hash(pw, 12);
  console.log("Generated ADMIN_PASSWORD_HASH:");
  console.log(hash);
  process.exit(0);
}

const res = await seedAdminFromEnv();
if (!res.seeded) {
  console.error("Admin seed skipped:", res.reason);
  console.error("Set ADMIN_USERNAME and ADMIN_PASSWORD_HASH (or ADMIN_BOOTSTRAP_PASSWORD) in server env variables first.");
  process.exit(res.adminId ? 0 : 1);
}

console.log(`Initial SUPER_ADMIN created: username="${res.adminUsername}", id="${res.adminId}" (must_change_password=true).`);
process.exit(0);
