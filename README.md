# Astrivo · Full-Stack Study Platform & Admin Console

Astrivo combines an editorial student study productivity workspace (**React + TypeScript + Vite + Tailwind CSS v4**) with an independent enterprise **Admin Console** (`/admin`), backed by **Vercel Serverless Functions** and a **SQLite / Turso libSQL** database (`@libsql/client`).

> **Backup Notice:** The pre-migration vanilla implementation is preserved on branch `legacy-vanilla-backup`.

---

## Architecture

### Frontend (`src/`)
- **Student Auth Pages**: `/login`, `/signup`, `/forgot-password`, `/reset-password`
- **Protected Student Workspace** (`/dashboard`, `/planner`, `/focus`, `/notes`, `/flashcards`, `/quizzes`, `/ai-tutor`, `/study-rooms`, `/goals`, `/analytics`, `/vault`, `/achievements`, `/profile`, `/settings`, `/backup`, `/about`)
- **Separate Admin Portal**: `/admin/login` (role-protected) and `/admin` (`AdminOverview`, `AdminUsers`, `AdminUserDetail`, `AdminApplication`, `AdminAnalytics`, `AdminSecurity`, `AdminDatabase`, `AdminSettings`)

### Backend (`server/` + `api/`)
- `api/auth.js` -> `server/authHandler.js` (`/api/auth/signup`, `login`, `logout`, `me`, `profile`, `forgot-password`, `reset-password`)
- `api/study.js` -> `server/studyHandler.js` (`/api/study/state`, `migrate-guest`, `notifications`)
- `api/admin.js` -> `server/adminHandler.js` (`/api/admin/auth/*`, `dashboard/stats`, `users/*`, `application`, `analytics`, `audit-logs`, `security-events`, `accounts`, `database/*`, `settings`)
- Existing AI/Room/YouTube/Notify/Sync endpoints preserved: `api/ai.js`, `api/room.js`, `api/youtube.js`, `api/notify.js`, `api/sync.js`
- `server/database.js` & `server/migrations.js`: Centralized `@libsql/client` SQLite/Turso adapter enforcing foreign keys and 16 normalized tables.
- `server/security.js`: `bcryptjs` hashing, `HttpOnly` + `SameSite` cookies (`astrivo_student_session`, `astrivo_admin_session`), CSRF double-submit token validation, rate limiting, audit logging, and strict backend RBAC guards.

---

## Required Server Environment Variables (Vercel)

Set these **server-side** environment variables in **Vercel → Project Settings → Environment Variables** (never expose them as `VITE_*` client variables):

1. **Persistent SQLite / Turso Database** (Required for Vercel production persistence):
   - `TURSO_DATABASE_URL` (e.g. `libsql://your-db.turso.io`)
   - `TURSO_AUTH_TOKEN`
2. **Initial Administrator Bootstrap**:
   - Generate a secure hash locally using:
     ```bash
     node scripts/seed-admin.mjs --hash "YourStrongAdminPass123"
     ```
   - `ADMIN_USERNAME` (e.g. `admin`)
   - `ADMIN_PASSWORD_HASH` (paste generated `$2b$12$...` bcrypt hash)
   - *(On first login at `/admin/login`, Astrivo requires setting a new permanent password.)*
3. **Security & Optional Integrations**:
   - `SESSION_SECRET` (random high-entropy string for identifier hashing)
   - `RESEND_API_KEY` (optional, delivers password-reset and notification emails)
   - `GEMINI_API_KEY` / `GROQ_API_KEY` (optional AI defaults)

---

## Local Development & Verification

```bash
npm install
npm run db:migrate
npm run typecheck
npm test
npm run dev
```

Generate a bcrypt hash or seed local SQLite admin:
```bash
node scripts/seed-admin.mjs --hash "MyStrongBootstrap1"
```
