# KodeMamas — Mobile App PRD

## Overview
Mobile conversion of `learn-code-za.preview.emergentagent.com` — a coding education platform empowering township mothers and girls in South Africa to learn HTML, CSS, and Python through gamified, low-data, multilingual lessons.

## Stack
- **Frontend**: Expo Router (React Native, SDK 54), TypeScript, AsyncStorage, lucide-react-native, expo-haptics
- **Backend**: FastAPI + MongoDB (motor), JWT auth, bcrypt
- **AI Tutor**: Claude Sonnet 4.5 via `emergentintegrations` (Emergent LLM Key)

## Features (MVP)
1. **Onboarding** — Splash with hero image + language selector (English / isiZulu / isiXhosa)
2. **Auth** — Email/password register & login with JWT bearer tokens
3. **Home Dashboard** — Streak / XP / Level stat cards, level progress bar, track tiles
4. **Lessons** — 3 tracks (HTML, CSS, Python) × 3 lessons each = 9 total seeded
5. **Lesson Player** — Step-by-step (text → code snippet → quiz), progress bar, XP reward, completion celebration
6. **AI Tutor "Sis Kode"** — Claude-powered, warm tutor persona, multi-turn conversation, message persistence
7. **Profile** — Avatar, stats, badges, language switcher, logout
8. **Gamification** — XP per lesson, streak (consecutive day), level (every 100+ XP), 4 badges (first_lesson, five_lessons, streak_3, streak_7)
9. **i18n** — Backend `/api/i18n/{lang}` returns translation dict; client caches selected language

## Backend API (all under `/api`)
- Auth: register / login / me
- Lessons: tracks, lessons by track, lesson detail, complete
- Progress: aggregate user stats
- Tutor: chat, sessions, session messages
- i18n: language strings

## Smart Business Enhancement
**Streak-driven retention loop**: Daily streaks + escalating badge rewards + Sis Kode greeting users by name = strong daily-active-user habit, critical for educational app virality.

## Future (post-MVP)
- Sisterhood community feed + posts/comments
- Offline lesson download & sync
- Voice-based Sis Kode (TTS in local languages)
- Push notifications for streak reminders
- Teacher/sponsor dashboard
- Certification + share-to-WhatsApp completion cards
