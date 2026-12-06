# Astrivo · Study Workspace (React + Vite + Tailwind CSS + Vercel APIs)

Astrivo is a modular, responsive academic productivity platform built with **React**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **React Router**, **Lucide React**, and **Recharts**, backed by Vercel Serverless Functions (`/api/*`) and optional Supabase Postgres persistence.

## Architecture Overview

- `src/pages/` — Route-level views (`Dashboard`, `Planner`, `Focus`, `Notes`, `Flashcards`, `Quizzes`, `AITutor`, `StudyRooms`, `Goals`, `Analytics`, `MistakeVault`, `Achievements`, `Profile`, `Settings`, `Backup`)
- `src/components/layout/` — `AppLayout` (collapsible sidebar, topbar, command palette `⌘K`, scratchpad drawer, mobile nav, fullscreen focus overlay) & `AstrivoSplash`
- `src/components/dashboard/` — `DeveloperAboutSection` (Lead Developer + Co-Developers cards, portrait slots, editable About Me bios & social links)
- `src/components/common/` — Shared design-system primitives (`Card`, `StatCard`, `Button`, `Badge`, `Modal`, `EmptyState`, `ProgressBar`)
- `src/context/StudyContext.tsx` — Centralized state, live Pomodoro countdown loop, Light/Dark theme sync, persistence (`localStorage` + `/api/sync`)
- `src/services/` — Isolated API & document-extraction modules (`aiService.ts`, `youtubeService.ts`, `roomService.ts`, `syncService.ts`, `notifyService.ts`)
- `src/utils/` — Pure study algorithms (`study.ts`) and Web Audio synthesizer (`audio.ts`)
- `api/` — Preserved Vercel Serverless Functions (`ai.js`, `youtube.js`, `room.js`, `sync.js`, `notify.js`)
- `public/astrivo-logo.jpg` — Brand emblem static asset

> **Backup Notice:** The pre-migration vanilla implementation is preserved on branch `legacy-vanilla-backup`.

## Local Development

```bash
npm install
npm run typecheck
npm run dev
```

## Production Build & Vercel Deployment

1. Push repository changes to GitHub.
2. Connect repository in **Vercel**:
   - **Framework Preset**: `Vite` (`vercel.json` preconfigured)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Optional Environment Variables in Vercel:
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY` (run `supabase_schema.sql` once in Supabase SQL Editor)
   - `GEMINI_API_KEY` or `GROQ_API_KEY`
   - `RESEND_API_KEY` (for `/api/notify`)
