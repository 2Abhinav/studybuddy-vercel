# Astrivo · Full-Stack Study Platform & Admin Console

Astrivo combines an editorial student study productivity workspace (**React + TypeScript + Vite + Tailwind CSS v4**) with an independent enterprise **Admin Console** (`/admin`), backed by **Vercel Serverless Functions** and a **SQLite / Turso libSQL** database (`@libsql/client`).

> **Backup Notice:** The pre-migration vanilla implementation is preserved on branch `legacy-vanilla-backup`.

---

## Architecture

### Frontend (`src/`)
- **Student Auth Pages**: `/login`, `/signup`, `/forgot-password`, `/reset-password`
- **Protected Student Workspace** (`/dashboard`, `/planner`, `/cgpa`, `/focus`, `/notes`, `/flashcards`, `/quizzes`, `/nova`, `/study-rooms`, `/goals`, `/analytics`, `/vault`, `/achievements`, `/profile`, `/settings`, `/backup`, `/about`)
- **Separate Admin Portal**: `/admin/login` (role-protected) and `/admin` (`AdminOverview`, `AdminUsers`, `AdminUserDetail`, `AdminApplication`, `AdminAnalytics`, `AdminSecurity`, `AdminDatabase`, `AdminSettings`)

### Backend (`server/` + `api/`)
- `api/auth.js` -> `server/authHandler.js` (`/api/auth/signup`, `login`, `logout`, `me`, `profile`, `forgot-password`, `reset-password`)
- `api/study.js` -> `server/studyHandler.js` (`/api/study/state`, `migrate-guest`, `notifications`)
- `api/nova.js` -> `server/novaHandler.js` (`/api/nova/status`, `conversations/*`, `documents/*`, `chat`, `actions/execute`, `ocr`)
- `api/admin.js` -> `server/adminHandler.js` (`/api/admin/auth/*`, `dashboard/stats`, `users/*`, `application`, `analytics`, `audit-logs`, `security-events`, `accounts`, `database/*`, `settings`)
- Existing Room/YouTube/Notify/Sync endpoints preserved: `api/room.js`, `api/youtube.js`, `api/notify.js`, `api/sync.js`
- `server/database.js` & `server/migrations.js`: Centralized `@libsql/client` SQLite/Turso adapter enforcing foreign keys and 20 normalized tables.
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
3. **NOVA AI Provider Configuration (Server-Side Only — Required for NOVA)**:
   NOVA never exposes API keys to the browser or requires students to enter keys. Configure at least one server-side provider:
   - `GEMINI_API_KEY` *(Primary)* — Obtain a key from [Google AI Studio](https://aistudio.google.com/apikey)
   - `GEMINI_MODEL` *(Optional, default `gemini-2.5-flash`)*
   - `OPENROUTER_API_KEY` *(Secondary Fallback)* — Obtain a key from [OpenRouter](https://openrouter.ai/keys)
   - `OPENROUTER_MODEL` *(Optional, default `google/gemini-2.0-flash-exp:free`)*
   - `NOVA_PRIMARY_PROVIDER` *(Optional, default `gemini`)*
   - `NOVA_FALLBACK_PROVIDER` *(Optional, default `openrouter`)*
   - `NOVA_MAX_OUTPUT_TOKENS` *(Optional, default `4096`)*
   - `NOVA_REQUEST_TIMEOUT_MS` *(Optional, default `45000`)*
   - Optional extra compatible adapters: `OPENAI_API_KEY`, `XAI_API_KEY`, `GROQ_API_KEY`, `ANTHROPIC_API_KEY`

   **How to configure & test on Vercel:**
   1. Open **Vercel → Project Settings → Environment Variables**.
   2. Add `GEMINI_API_KEY` (and optionally `OPENROUTER_API_KEY`) for **Production** and **Preview**.
   3. Trigger a redeploy so the serverless functions receive the new environment variables.
   4. Sign in as a student, open **NOVA** (`/nova`), and send `"Hi"` or `"Summarize my PDF"`—responses stream progressively when configured.
   5. If free-tier quotas or rate limits are reached (`HTTP 429`), NOVA automatically fails over to the configured fallback (`OPENROUTER_API_KEY`) or displays a clear rate-limit notice until quota resets.

4. **Security & Optional Integrations**:
   - `SESSION_SECRET` (random high-entropy string for identifier hashing)
   - `RESEND_API_KEY` (optional, delivers password-reset and notification emails)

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
