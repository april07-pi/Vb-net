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
1. Integrate production-grade AI model for MamaAI with language-aware prompts.
2. Add auth rate limiting and account lockout policy for repeated failed logins.
3. Expand all static UI text into full South African language localization packs.
4. Add moderation tools for community discussions.
