# FORMA® Collective

> *We give brands a form.*

FORMA® Collective is a fictional, conceptual branding, visual identity, packaging, and creative direction studio website built as a portfolio project. It pairs a warm, magazine-inspired editorial design system with scroll-choreographed motion and a server-side project enquiry system powered by Brevo.

---

## Features

- **Warm Editorial Identity:** Magazine-inspired layout using Warm Paper (`#F1EEE6`), Ink Black (`#171717`), Oxide Red (`#A83E32`), Pale Sand (`#D9D0C1`), and Muted Olive (`#77765F`), paired with **Bodoni Moda**, **Instrument Sans**, and **IBM Plex Mono**.
- **Responsive React + Vite Architecture:** Modular component and CSS Module structure with zero external runtime UI frameworks.
- **GSAP & ScrollTrigger Motion:** Coordinated opening hero sequence, line-mask reveals, image clip wipes, parallax imagery, and reduced-motion fallbacks (`prefers-reduced-motion`).
- **Stacked Card Scrolling:** Pinned desktop presentation-board stack for conceptual portfolio studies (`01`–`04`) alongside asymmetric panoramic and offset spreads (`05`–`06`), plus inspectable project monograph modals.
- **Horizontal Scroll Timeline:** Scroll-driven horizontal creative process sequence (`01 DISCOVER` → `04 DELIVER`) on desktop, adapting cleanly to a vertical stepped timeline on mobile and tablet viewports.
- **Interactive Navigation:** Fixed desktop vertical rail with live scroll progress and active section tracking, sticky mobile header, and a full-screen GSAP-animated editorial menu overlay.
- **Responsive Contact Modal & Brevo Integration:** Shared accessible enquiry modal wired to a Vercel-compatible serverless endpoint (`POST /api/contact`) using Brevo's transactional email API.
- **Server-Side Validation & Security Hardening:** Strict payload shape/type validation, HTML escaping, CRLF header stripping, same-origin checks, honeypot and completion-time anti-spam checks, duplicate submission guard, and hardened HTTP security headers.

---

## Technology Stack

- **Frontend:** React 19, Vite 6, CSS Modules & CSS Custom Properties
- **Motion & Scrolling:** GSAP (`ScrollTrigger`), Lenis
- **Icons:** Lucide React
- **Backend / Serverless:** Node.js Vercel Serverless Function (`api/contact.js`)
- **Email Delivery:** Brevo Transactional Email API (`POST https://api.brevo.com/v3/smtp/email`)

---

## Installation

1. Clone the repository:
   ```bash
   git clone <your-repository-url>
   cd forma-collective
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables (see below), then start the development server:
   ```bash
   npm run dev
   ```
   The Vite configuration includes a local middleware bridge so `POST /api/contact` runs the same `api/contact.js` serverless handler during local development and `npm run preview`.

---

## Environment Variables

Copy `.env.example` to `.env` for local development:

```bash
cp .env.example .env
```

Fill in `.env` with your verified Brevo credentials (never commit `.env` and never prefix secrets with `VITE_`):

| Variable | Required | Description |
| --- | --- | --- |
| `BREVO_API_KEY` | Yes | Server-side Brevo v3 API key |
| `BREVO_SENDER_EMAIL` | Yes | Sender email address verified in your Brevo account |
| `BREVO_SENDER_NAME` | No | Sender display name (defaults to `FORMA Collective`) |
| `CONTACT_RECIPIENTS` | Yes | Comma-separated list of studio recipient email addresses |

---

## Build

Generate a production build in `dist/`:

```bash
npm run build
```

Preview the production bundle locally:

```bash
npm run preview
```

---

## Deployment (GitHub & Vercel)

1. Push the repository to GitHub (verify `.env` is ignored and never committed).
2. Import the repository into **Vercel** (Vercel detects Vite and `api/contact.js` automatically via `vercel.json`).
3. In **Vercel Project Settings → Environment Variables**, configure:
   - `BREVO_API_KEY`
   - `BREVO_SENDER_EMAIL`
   - `BREVO_SENDER_NAME`
   - `CONTACT_RECIPIENTS`
4. Deploy to production. Both the static frontend and `/api/contact` serverless endpoint run under the same origin.

---

## Security

Implemented protections:

- **HTTP Security Headers (`vercel.json` & `api/contact.js`):** `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **API Input & Origin Hardening (`api/contact.js`):** `POST`-only enforcement, `application/json` content-type validation, `Origin`/`Referer` same-origin checks, `24 KB` request body limit (including pre-parsed bodies), strict payload key allowlisting, prototype-pollution key rejection, strict string-type validation, and allowlist checks for project type, budget, and timeline options.
- **Injection Prevention:** CRLF/control character stripping on email headers and HTML entity escaping on all user-supplied values before constructing email templates.
- **Anti-Spam & Error Safety:** Hidden honeypot field, `1,200ms` minimum completion-time check, URL/character-repetition heuristics, duplicate-submission window (`90s`), `10s` upstream Brevo timeout, and safe error responses that never expose stack traces or provider credentials.

**Known Limitations:**

- **Per-Instance Rate Limiting:** The built-in IP rate limiter (`5` requests per `10` minutes) and duplicate-submission guard use in-memory `Map` stores. On Vercel, separate serverless instances and cold starts do not share memory, so this provides best-effort per-instance protection rather than globally distributed enforcement. For distributed rate limiting, add an external store such as Upstash Redis or Vercel WAF rules.
- **Client-Supplied Timing Check:** The `formLoadedAt` completion-time check is a lightweight anti-bot heuristic rather than cryptographic proof.

---

## Project Status

This is a **conceptual portfolio project** showcasing fictional brand identity case studies (*Maison Élan*, *Botanica*, *Sunday Table*, *Atelier Noir*, *Common Ground*, and *Object / 01*). FORMA® Collective is not an operating commercial agency, and no real client claims or commercial metrics are represented.
