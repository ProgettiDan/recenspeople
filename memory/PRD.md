# RecensPeople - PRD

## Original Problem Statement
Sistema verticale, multitasking con struttura completa GDPR-compliant. Social network di recensioni per persone (tipo TripAdvisor/Google Reviews ma per esseri umani). Registrazione con KYC documento + selfie, maggiorenne, accettazione regolamento severo. IA controlla commenti/foto e moderazione umana per casi dubbi. 50/60 skill votabili per persona, ogni utente sceglie quali rendere pubbliche. Profili in stile Instagram/Facebook (solo foto + bio + recensioni ricevute, NO post). Admin con accesso AdminDanieleRecens/Solorecens.10!, pannello con chat IA, bottone "LANCIA APP" (pre-lancio max 100k utenti). App italiana, tema verde, target 18-35.

## Architecture
- **Backend**: FastAPI + MongoDB (motor async). JWT auth (bcrypt + pyjwt). AI moderation via emergentintegrations (GPT-5.2). Admin auto-seeded on startup.
- **Frontend**: React 19, React Router 7, Shadcn UI, sonner toasts, lucide-react icons. Bricolage Grotesque + Manrope fonts.
- **AI**: Emergent Universal LLM Key, GPT-5.2 for text moderation + admin natural language chat.

## Core Requirements (Static)
- 18+ age gate, KYC mock (base64 doc + selfie)
- GDPR consent (rules + privacy checkboxes)
- 60 Italian skills, user-toggle public
- Reviews: 1-5 stars per skill + comment, AI-moderated
- Admin: stats, KYC queue, moderation queue, user mgmt, ban/unban, LANCIA APP toggle, AI chat
- 100k user limit pre-launch

## Personas
- **Recensore**: utente 18-35 che vuole valutare persone reali (amici, ex-colleghi, conoscenze).
- **Recensito**: chiunque viene valutato sulle skill che ha reso pubbliche.
- **Admin Daniele**: controlla KYC, moderazione, lancio piattaforma.

## What's Implemented (2026-02)
- Auth JWT + bcrypt, 3-step registration (privacy → dati → KYC), login by email/username
- Admin seed on startup (AdminDanieleRecens / Solorecens.10!)
- 60 skills, profile CRUD (bio, photo, public_skills)
- Reviews + AI moderation (GPT-5.2): approved/pending/rejected, ratings recomputed
- Feed (recent approved reviews enriched), user search
- Profile page: avatar, verified badge, tabs (recensioni/skill aggregati), edit modals
- Admin dashboard: 4 stats cards, AI chat, KYC queue (approve/reject + view docs), moderation queue, users mgmt with ban, LANCIA APP toggle
- Italian UI throughout, green theme (#059669), Bricolage Grotesque headings

## Status
- Backend tests: 27/27 passing
- Frontend smoke tests: pass (landing, login redirect, admin dashboard, register flow)

## Backlog (P1/P2)
- P1: Email verification + password reset
- P1: Notifiche in-app per nuove recensioni ricevute
- P1: Real KYC integration (Onfido/Veriff)
- P2: AI image moderation (profile photos)
- P2: Reporting/flag system per utenti (segnala recensione)
- P2: Pagine legali GDPR (Privacy Policy, Termini, Cookie)
- P2: Object storage per foto invece di base64 in DB
- P2: i18n EN/FR/DE switch
- P3: PWA + push notifications
- P3: Verified badges multipli (telefono, social)
