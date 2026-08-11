# PRD — GPS5.5 OS / PARRAKE Landing Page

## Original Problem Statement
"Crea una página de aterrizaje" — Landing page for **GPS5.5 OS**, an intelligent
business operating system for hospitality, with AI assistant **PARRAKE**.
Founder: Leo Minaya. Version 0.0.1 Alpha. Directive: award-worthy (Awwwards SOTD)
dark editorial landing with kinetic hero, framer-motion + lenis, waitlist capture.

## Architecture
- Frontend: React 19 + Tailwind + framer-motion + lenis (smooth scroll). Spanish copy.
  - Design: "Gourmet Brutalism" dark theme. Fonts: Cormorant Garamond (serif),
    Outfit (body), JetBrains Mono (data/AI).
  - Components: /app/frontend/src/components/landing/* (Navbar, Hero, Marquee,
    Manifesto, BentoModules, ParrakeAI, Waitlist, FAQ, Footer, SmoothScroll, Reveal)
  - Page: /app/frontend/src/pages/Landing.jsx
- Backend: FastAPI + MongoDB (motor).
  - POST /api/waitlist (email validation, dedupe 409, unique index)
  - GET /api/waitlist/count
  - GET /api/  (health)

## What's Implemented (2025-12)
- Kinetic masked line-by-line hero reveal + parallax background image.
- Editorial marquee of the 7 modules.
- Numbered manifesto chapters (3).
- Tetris bento grid of 7 modules (Inventario, Recetas, Cocina, Compras, Personal, Informes, TPV).
- PARRAKE AI section: animated terminal chat demo (typewriter) with spotlight glow. STATIC DEMO, not a live API.
- Waitlist form: persists emails to MongoDB, live signup count, success + duplicate handling.
- FAQ accordion (shadcn), massive footer with founder credit.
- Tested: backend + frontend 100% pass (iteration_1.json). No auth in app.

## Prioritized Backlog
- P1: Real PARRAKE chat backed by an LLM (Emergent LLM key) over sample business data.
- P1: Admin view / CSV export of waitlist signups; email confirmation (Resend).
- P2: i18n (EN), pricing/plans section, testimonials.
- P2: SEO meta/OG images, sitemap.

## Next Tasks
- Confirm with user whether to wire PARRAKE to a live LLM demo.

## Update 2 (2025-12) — Consola web PARRAKE (/console)
Full web environment where the user can WRITE, TALK, LISTEN, SEE and MANAGE.
- Backend (server.py + auth.py + parrake_ai.py): JWT bearer auth (usuario/contraseña, seed leo/gps55),
  full mirror of the real PARRAKE API — productos/recetas/personal/compras CRUD, cocina (producir),
  informes, dashboard, settings/agent. AI via EMERGENT_LLM_KEY: /parrake/chat (Claude Sonnet, grounded
  on live business data), /parrake/vision (image), /parrake/transcribe-body (Whisper). Sample seed data.
- Frontend (/console): AuthContext + api.js (bearer), Login, Sidebar, views Panel/Parrake/Inventario/
  Recetas/Cocina/Compras/Personal/Informes + VisionPanel. Chat with mic (STT), TTS (browser voice),
  camera + upload vision. Same Gourmet Brutalism theme.
- Portability: to use the user's REAL local PARRAKE server, change frontend .env REACT_APP_BACKEND_URL
  to their server (e.g. http://192.168.0.227:8001) — same endpoints.
- Tested: iteration_3.json — backend 15/15 + frontend 100%. Fixed transcribe Path + silence handling.

## Backlog (updated)
- P1: Product photo vision auto-fill inventory; export/print informes.
- P1: Real-time agent (:9010) settings wiring + OS command passthrough on the real server.
- P2: Edit-in-place for productos/personal (currently create + delete).

## Update 3 (2026-08) — Modo 100% local + acceso desde cualquier parte
Backend refactorizado para IA offline (activado con `AI_MODE=local` en el .env):
- `local_ai.py` habla con **Ollama** para chat + visión (qwen2.5:7b / llava:7b),
  usa **faster-whisper** en proceso para STT y **Piper** por subproceso para TTS.
- `parrake_ai.py` es un despachador que enruta a local o Emergent según env.
- Content-Type del TTS se ajusta a `audio/wav` en local (Piper) o `audio/mpeg` en Emergent.

Empaquetado para mini PC (`/app/scripts/`):
- `install-local.sh` — un solo comando: instala Ollama + modelos + Piper + voz ES +
  faster-whisper + nginx (sirviendo frontend y proxy `/api` al backend) + systemd.
- `cloudflared-config.yml.example` — un hostname → nginx en :3000 (HTTPS remoto).
- `README-LOCAL.md` — pasos completos.

Frontend: `REACT_APP_BACKEND_URL=""` en el build local, para que use URL relativa
compartida por nginx y por el túnel Cloudflare (evita CORS y mezcla http/https).

Verificado en Emergent: dispatch OK, login/chat/tts sin regresión (audio/mpeg).
