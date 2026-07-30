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
