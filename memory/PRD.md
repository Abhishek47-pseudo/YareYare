# STAND.OS — Placement + Rizz Life OS

## Original Problem Statement
"help me make an application that can help me manage my entire day as person who needs to secure a product based company placement. I need you to help me be disciplined stay on track and get a gf along the way. Take inspiration from JOJO and Rick and Morty."

## Architecture
- **Backend**: FastAPI + MongoDB (motor). Single-user mode. AI chat via `emergentintegrations` → Claude Sonnet 4.5 using `EMERGENT_LLM_KEY`.
- **Frontend**: React 19 + Tailwind + shadcn/ui + sonner toasts. Fonts: Anton (display) + JetBrains Mono (body). Neon dark theme (void black / toxic green / magenta / gold).

## Personas
- Engineering student preparing for FAANG-tier placements while trying to improve discipline and social life.

## Core Requirements
- Daily mission (task) tracking with XP per category
- Pomodoro focus timer (25/50/5m presets) with session log
- Habit tracker with streak
- DSA problem log (difficulty, topic, platform)
- Rizz Quest system with D/C/B/A/S ranks and XP rewards
- AI Mentor chat (JoJo + Rick persona) persisted to Mongo
- Daily journal with mood tagging
- Stats/XP/Level dashboard

## Implemented (2026-02)
- All 8 features above, end-to-end wired
- Bento-grid dashboard with header (sticky glassmorphism), neon accents, grain + scanline effects
- 100% backend test pass (11/11), 100% frontend test pass (8/8 flows)
- data-testid coverage on all interactive elements

## Backlog (P1/P2)
- P2: Multi-user auth (currently single-user `USER_ID="main"`)
- P2: Habit streak gap-detection (reset if last_completed < yesterday)
- P2: Weekly/monthly analytics charts (recharts already installed)
- P2: Calendar/reminder notifications
- P2: Split server.py into routers/models modules
- P2: Rate-limit + input length cap on /api/chat
- P1: Optional field rename — `xp_to_next` to mean remaining XP of current level

## Test Credentials
N/A — single-user mode, no auth.

## Feature Addition — Deep Work Execution System (2026-02)
- New `/grind` page with 24h interactive timeline (drag-to-move, resize via bottom handle, 15-min snap).
- Epoch tracking: reads `epoch1_day_plan.json` (21 days), computes Epoch Day from IST date, auto-loads today's theme + sessions + quote.
- Autofill from plan: one-click creates color-coded blocks starting 08:00 IST with 15-min breaks.
- Color code: Core CS=green, AI/ML=magenta, DSA=gold, Project=cyan.
- IST live clock, Asia/Kolkata timezone fixed.
- Backlog management: defer / restore / rollover-yesterday. Auto-rollover on reflection submit.
- Quick Tasks panel (non-time-bound, uses existing `/api/tasks` with category=general).
- End-of-day Reflection: 5-star rating + wins/confusions/losses; saving auto-defers remaining incomplete blocks.
- Data files live at `/app/backend/data/`: `epoch1_day_plan.json`, `epoch1_strategy.json`, `daily_quotes.json`.

### Fixes in this iteration
- BacklogPanel now accepts `tick` prop and re-fetches on GrindPage `refreshTick` changes (previously required page reload to see deferred blocks).

### Test Results
- Backend: 15/15 new epoch/block/reflection endpoints pass; 11/11 existing still pass.
- Frontend: /grind loads, autofill works, defer/restore now reflect instantly in Backlog panel.
