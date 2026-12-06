import { getDbInfo } from "../server/database.js";
import { runMigrations } from "../server/migrations.js";

await runMigrations();
const info = getDbInfo();
console.log(`Astrivo SQLite migrations complete (${info.mode}): ${info.note}`);
process.exit(0);
