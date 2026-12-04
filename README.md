# StudyBuddy · Vercel Edition

A zero-build, full-featured Neon-Glass Study Assistant ready for **Vercel** deployment with **zero data loss** from your existing `study_data.json`.

## Project Structure
- `public/` — Frontend (`index.html`, `styles.css`, `app.js`) served directly by Vercel
- `api/ai.js` — Serverless proxy for Google Gemini (Free), Groq Llama 3.3 (Free), Claude, and Vision OCR
- `api/youtube.js` — Serverless YouTube caption transcript importer
- `api/room.js` — Real-Time Co-Study Room sync (shared timer, chat, XP leaderboard)
- `api/sync.js` — Optional cloud profile persistence (Supabase Postgres)
- `supabase_schema.sql` — One-time SQL setup if you want permanent cloud sync & global Co-Study rooms

## 1. Deploy to Vercel (2 Minutes, No Local Node.js Needed)
1. Push `studybuddy-vercel` to a **GitHub** repository (via VS Code Source Control or `git init` + `git push`).
2. Go to **[vercel.com](https://vercel.com)** → **Add New Project** → select your GitHub repo.
3. Leave **Framework Preset** as `Other`, **Build Command** blank, and **Output Directory** as `public`.
4. Click **Deploy**!

## 2. Migrate Your Existing `study_data.json` (Zero Data Loss)
1. Open your deployed Vercel URL.
2. In the bottom-left sidebar, click **💾 Backup / Import**.
3. Upload your existing `D:\study_assistant\study_assistant\study_data.json`.
   All your sessions, tasks, quizzes, notebooks, flashcards, mistake vault, and XP will restore immediately!

## 3. Optional: Enable Permanent Cloud Sync & Global Co-Study Rooms
1. Create a free project at **[supabase.com](https://supabase.com)**.
2. Open **SQL Editor** in Supabase and run the contents of `supabase_schema.sql`.
3. In **Vercel → Project Settings → Environment Variables**, add:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - *(Optional)* `GEMINI_API_KEY` or `GROQ_API_KEY` (so users don't even have to paste a key in Ask the Tutor)
4. Redeploy on Vercel.
