# KodeMamas PRD (Living Document)

## Original Problem Statement
Create a mobile-first web app called **KodeMamas**: a gamified coding education platform designed for mothers and girls in African townships to learn programming in their own language and at their own pace.

The platform must be simple, inspiring, and optimized for low data usage and slow internet connections.

Required modules:
- Landing page with mission + CTA
- Auth (name, phone, password, language)
- Learner dashboard (XP, level, streak, progress)
- Gamification (missions, badges, leaderboard)
- Courses and lessons
- Coding playground
- MamaAI tutor
- Offline download + sync
- Community forum
- Profile page

## Architecture Decisions
- **Frontend:** React + React Router + Shadcn UI components + Tailwind utility styling.
- **Backend:** FastAPI with JWT authentication, route-based modular APIs.
- **Database:** MongoDB (Motor async client), seeded course content.
- **State & auth:** Token + user persisted in localStorage, axios auth header injection.
- **Offline strategy:** LocalStorage course-pack cache + offline completion queue + server sync endpoint.
- **Performance:** Mobile-first cards, lazy-loaded media, lightweight interactions.

## User Personas
1. **Township Mother (Beginner):** Wants practical digital skills, simple explanations, low-data experience.
2. **School Girl Learner:** Needs playful progression, streaks, rewards, and beginner-friendly practice.
3. **Community Mentor:** Shares projects and helps others in local discussions.

## Core Requirements (Static)
- Must support South African language selection in user onboarding.
- Must include gamification (XP, levels, badges, missions, leaderboard).
- Must include Visual Basic learning content as a programming path.
- Must provide offline download + delayed progress sync.
- Must remain mobile-first and beginner friendly.

## What’s Implemented
### 2026-03-15
- Built full landing, auth, dashboard, courses, lesson, playground, tutor, offline, community, and profile flows.
- Added South African language options in auth and UX copy support.
- Implemented JWT auth + protected routes + backend protected APIs.
- Implemented gamification engine (XP, levels, streaks, missions, badges, leaderboard).
- Added course curriculum for Digital Basics, Web Development, and Programming (with Visual Basic lessons).
- Added lesson completion logic with XP rewards and progress tracking.
- Added coding playground with **HTML/CSS/JavaScript/Visual Basic** language options.
- Added `/api/playground/languages` endpoint; frontend now loads supported coding languages dynamically.
- Added offline features: course pack download, offline queue, sync endpoint and UI.
- Added community forum create/list posts.
- Added MamaAI assistant endpoint and chat UI with beginner response style.
- Fixed connectivity UX bug: lesson offline banner now reacts live to online/offline events.
- Hardened auth setup by requiring JWT secret key from environment.
- Regression tested backend + frontend (latest report: `/app/test_reports/iteration_2.json`, success 100%).

### 2026-03-15 (Localization expansion)
- Implemented 11 South African language support wiring across frontend language system and backend localized responses.
- Added translation key engine (`t(lang, key)`) and integrated language-aware labels across landing, auth, dashboard, lesson, playground, tutor, community, profile, offline, and shared shell navigation.
- Localized backend dashboard welcome message and daily mission titles based on learner language.
- Extended MamaAI greeting behavior for all South African language codes.
- Added and passed localization regression tests (`/app/test_reports/iteration_3.json`, backend+frontend 100%).

### 2026-03-16 (Excellence upgrade sprint)
- Upgraded MamaAI to real LLM-backed tutoring using `emergentintegrations` (`openai/gpt-5.2`) with persistent chat history in MongoDB and automatic rule-based fallback.
- Added fail-fast reliability for tutor calls (timeout + cooldown circuit breaker) to prevent intermittent upstream failures.
- Added global in-app language switcher in header with backend persistence via `/api/profile/language`.
- Enhanced community experience with categories (general/question/project/help), search, and filter chips.
- Enhanced learning UX with course search + “resume where you left off” action.
- Added weekly challenge progress card on dashboard for stronger engagement.
- Added profile achievement certificate endpoint and frontend download action.
- Completed full backend/frontend regression and bug-fix cycle; intermittent tutor 502 issue mitigated.

### 2026-05-03 (Google-grade i18n + moderation + sandbox hardening)
- Implemented **full lesson-body translation pipeline** for all 11 SA languages using LLM-backed translation + MongoDB cache (`content_translations`) with safe fallback to source text.
- Added localization support to `/api/courses`, `/api/courses/{id}`, `/api/lessons/{course}/{lesson}`, and offline download packs with language-aware payloads.
- Added translation cache prewarm endpoint `/api/translations/prewarm?language=...` and profile UI trigger to optimize all language packs.
- Upgraded community moderation with safety filtering, report workflow, auto-hide threshold, moderator queue endpoint, and moderator actions (restore/hide/remove).
- Hardened playground security: fixed JS sandbox runtime, moved safe JS execution to isolated worker iframe, blocked dangerous API patterns, and sanitized HTML previews.
- Added language-aware offline pack keys per course+language for better multilingual offline behavior.
- Added test credentials memo file and passed review test suite (`/app/test_reports/iteration_6.json`, backend/frontend 100%).

### 2026-05-03 (Final polish: detailed lessons + analytics + stability)
- Added detailed lesson experience for all lessons: step-by-step path, worksheet text, mini quiz, and video lesson placeholders in schema/API/UI.
- Extended translation coverage to include new lesson detail fields and enabled full multilingual lesson delivery path for all 11 languages.
- Added Google-style runtime UI language pack hydration endpoint (`/api/i18n/ui-pack`) with non-blocking background translation caching.
- Added new moderation analytics API (`/api/community/moderation/analytics`) and frontend Moderation Dashboard route with trend cards, category stats, and reporter activity table.
- Deepened Visual Basic validator with checklist scoring, level grading, and actionable hints.
- Fixed auth/bootstrap race conditions and protected-route reload stability by adding synchronous token bootstrap + 401 retry interceptor + startup profile sync.
- Fixed dashboard stale XP flash (removed hardcoded 0 placeholder; now loading state shown until data resolves).
- Added transient retry logic for signup/login to handle occasional network-abort scenarios gracefully.
- Latest verification: `/app/test_reports/iteration_10.json` confirms requested stabilization scope passed.

### 2026-05-03 (Language completion patch)
- Fixed non-isiZulu language gaps by prewarming and validating translation caches for all remaining SA languages.
- Improved translation robustness: added strict re-translation retry when output is unchanged English for non-English targets.
- Fixed stale UI language-pack behavior by detecting and replacing old English-filled runtime caches.
- Increased runtime hydration retry frequency and confirmed translated nav/microcopy rendering for Tshivenda and other remaining languages.
- Regenerated missing Afrikaans + Sepedi lesson translations and validated localized detailed lesson fields.

## Prioritized Backlog
### P0 (Critical)
- Replace static JWT secret in env with rotated secure secret management policy.
- Add rate limiting + brute-force protection for login endpoint.

### P1 (Important)
- Replace rule-based MamaAI with external LLM integration for richer explanations.
- Add real code execution sandbox for JavaScript and safer HTML preview constraints.
- Improve forum moderation controls (report post, simple admin actions).

### P2 (Enhancement)
- Add richer localization text coverage across all screens.
- Add learning reminders/notifications.
- Add downloadable completion certificates.

## Remaining Features by Priority
- **P0 remaining:** Security hardening (secret rotation policy + auth rate limiting).
- **P1 remaining:** Advanced AI tutor integration; stronger playground sandboxing.
- **P2 remaining:** Full multilingual content expansion + engagement extras.

## Next Tasks List
1. Add auth rate limiting and account lockout policy for repeated failed logins.
2. Expand **all remaining UI labels/messages** to full 11-language parity (currently core paths done, some secondary labels still English fallback).
3. Add moderation analytics dashboard (flags, review trends, abuse hotspots).
4. Upgrade Visual Basic playground from guided simulation to richer rule-based validator with multi-step hints.
