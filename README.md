# PREBO — Global News & Opportunity Intelligence Dashboard

PREBO is an editorial news and opportunity tracking platform designed to ingest global news, financial and market shifts, AI advancements, and venture/startup signals. It scores story importance using a conservative, calibrated rubric, synthesizes 2-sentence briefings and actionable "Why it matters" insights with AI, and pushes high-priority alerts via Email (Resend) and WhatsApp (Twilio) with strict idempotency and quiet-hours rate-limiting.

---

## 1. Architecture Overview

PREBO is architected as a **modular monolith** with clean layer separation:
- **Presentation Layer (React + Vite)**: Light minimalist news-reader aesthetic, Playfair Display serif headings, IBM Plex Sans body, thin charcoal grid borders, zero drop shadows, zero translucent glassmorphism overlays.
- **API & Application Layer (Node/Express)**: Modular services under `/src/server/` prefixed by `/api`:
  - `auth`: JWT token authentication (access + rotated refresh tokens), bcrypt (12 rounds), constant-time comparisons, generic authentication failure messages to prevent user enumeration.
  - `sources`: Verified RSS/Atom feeds across World, Markets, AI, and Startups. Source health tracking with automatic quarantine after consecutive failures.
  - `ingest`: Concurrent feed retrieval (10s timeout, backoff, conditional headers), canonical URL deduplication, and normalized token-set ratio similarity clustering (producing single story clusters for multi-outlet events).
  - `enrich`: Conservative scoring rubric (1–10), strict JSON schema validation, daily LLM budget tracking, prompt injection isolation, and deterministic heuristic fallback.
  - `alerts`: Idempotent queue with unique `(user_id, story_id, channel)` constraint, quiet hours calculations, hourly rate limiter, responsive email templates, and signed HMAC unsubscribe tokens.
  - `engagement`: Optimistic likes, 1–5 star ratings, threaded discussion comments, and community solutions.
- **Persistence Layer (`db.ts`)**: Unified repository supporting MongoDB connections via `MONGO_URL` with full unique indexing, falling back gracefully to an indexed, file-synced document store (`.prebo_data_store.json`) when external Mongo credentials are not supplied.

---

## 2. Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `JWT_SECRET` | Yes | — | Secret string for HMAC-SHA256 JWT access and refresh token signing (min 32 chars). |
| `MONGO_URL` | Optional | Local Store | MongoDB connection string. When omitted or unreachable, PREBO falls back to its indexed local document store. |
| `DB_NAME` | Optional | `prebo` | Target MongoDB database name. |
| `PORT` | Optional | `3000` | Port for Express server and Vite development middleware. |
| `FRONTEND_ORIGIN`| Optional | `http://localhost:3000` | Origin URL used for CORS locks and deep-link generation. |
| `UNSUBSCRIBE_SECRET`| Optional | Auto-generated | Secret used to sign HMAC unsubscribe tokens embedded in alert emails. |
| `EMERGENT_LLM_KEY`| Optional | Heuristics | Emergent Universal Key for Claude Sonnet 5 (`claude-sonnet-5`) enrichment. |
| `GEMINI_API_KEY` | Optional | Heuristics | Google GenAI SDK fallback key for Gemini 2.5 Flash enrichment. |
| `LLM_DAILY_BUDGET_USD`| Optional | `5.00` | Daily spend cap. When exceeded, the engine degrades gracefully to heuristics. |
| `RESEND_API_KEY` | Optional | Simulation | Resend API key for outbound transactional HTML emails. |
| `SENDER_EMAIL` | Optional | `alerts@prebo.news` | Verified sender address for alert emails. |
| `TWILIO_ACCOUNT_SID`| Optional | Sandbox | Twilio Account SID for WhatsApp alerts. |
| `TWILIO_AUTH_TOKEN`| Optional | Sandbox | Twilio Auth Token. |
| `TWILIO_WHATSAPP_FROM`| Optional | `whatsapp:+14155238886` | Twilio WhatsApp sender number or sandbox number. |

---

## 3. Assumptions & Decisions

1. **Modular Monolith over Microservices**: At MVP scale, a modular monolith minimizes network overhead, deployment complexity, and distributed transaction pitfalls while maintaining strict boundary separation.
2. **Graceful Fallback over Hard Crashes**: If external providers (MongoDB, Resend, Twilio, Emergent Claude) are missing or experiencing outages, PREBO continues serving feeds, scoring stories via heuristics, and logging alerts in its delivery ledger with explicit in-app notices rather than crashing.
3. **Token Storage Choice**: Tokens are stored in memory and synchronized with `localStorage` for cross-tab session restoration in SPA environments, accompanied by an `httpOnly` cookie option for standard browser sessions. Refresh tokens are rotated upon each renewal.
4. **Zero Stock Imagery Discipline**: In accordance with the design specification, stories without a verified image URL from feed enclosures or OpenGraph metadata render an intentional blank bordered placeholder rather than stock photography or broken image icons.

---

## 4. How to Add a News Source

1. Navigate to the **Settings** page (`/settings`) in the application.
2. Under **Ingestion Pipeline Telemetry**, inspect the list of active sources.
3. To add a source programmatically via the API, dispatch an authenticated admin request:
   ```bash
   curl -X POST http://localhost:3000/api/sources \
     -H "Authorization: Bearer <TOKEN>" \
     -H "Content-Type: application/json" \
     -d '{
       "name": "MIT Technology Review",
       "url": "https://www.technologyreview.com/feed/",
       "type": "rss",
       "category_hint": "ai",
       "trust_weight": 1.2,
       "poll_interval": 15
     }'
   ```
4. PREBO verifies the source URL against SSRF filters (blocking private/loopback IP ranges and non-http schemes) before saving.

---

## 5. How to Tune AI Scoring

PREBO's scoring engine operates on a strict 1–10 conservative rubric:
- **9–10**: World-moving geopolitical events, emergency federal interest rate actions, or major market collapses.
- **7–8**: Significant sector developments, frontier foundation model releases, multi-billion-dollar mergers.
- **4–6**: Standard quarterly reports, venture rounds, product announcements.
- **1–3**: Routine commentary, opinion pieces, or market noise.

To tune scoring behavior:
- Modify `src/server/enrich.ts` to adjust keyword weights or rubric definitions.
- Individual source `trust_weight` (0.5 to 1.5) can be updated in Settings to nudge scores for reputable outlets.

---

## 6. Twilio WhatsApp & Resend Go-Live Checklist

### Twilio WhatsApp
1. **Development/Sandbox**: Join the Twilio sandbox by sending `join <sandbox-code>` to `+1 415 523 8886` from your WhatsApp mobile client.
2. Verify that your destination phone number in PREBO Settings is in valid E.164 format (e.g., `+14155552678`).
3. **Production Go-Live**: Submit a WhatsApp Business Profile and pre-approved message template in the Twilio Console before sending unprompted outbound alerts.

### Resend Email
1. Add your custom sending domain (e.g. `prebo.news`) to Resend.
2. Add the required SPF, DKIM, and DMARC DNS TXT records to your domain registrar.
3. Set `RESEND_API_KEY` and set `SENDER_EMAIL` to your verified domain address.

---

## 7. Story Detail Page Notes

- **Three-Column Desktop Layout**: Left column features sticky "On this page" navigation; center column displays headline, reference, summary, related links, and reviews; right column houses media documentation.
- **Anchor Navigation Behavior**: Clicking an anchor link (`#title`, `#reference`, `#summary`, `#reviews`, `#links`) executes a smooth in-page scroll via `scrollIntoView` and updates the active section highlight. It **never** causes a browser page navigation, reload, or new tab.
- **Image Fallback Rule**: When `image_url` is `null` or fails to load, an intentional blank bordered placeholder is rendered on desktop, and no empty gap is rendered on mobile. Stock photos are never substituted.
- **Community Solutions**: Users can post and view technical approaches and workaround solutions. Clicking "Submit your solution" routes directly to `/stories/:id/submit-solution`.

---

## 8. Troubleshooting

- **Server fails to start**: Ensure port 3000 is available. Set `PORT=3001` in `.env` if necessary.
- **Unit test execution**: Run `npx --yes tsx --test src/server/logic.test.ts` to verify SSRF defenses, token similarity clustering, and alert rule evaluation.
- **Feed ingestion timeout**: Check individual source status in Settings. Sources with 5 consecutive network failures are quarantined automatically to prevent pipeline stalls.

---

## 9. Landing Page Notes

- **Routing & Silent Authentication Redirect**: Visiting `/` renders the quiet, editorial landing page for unauthenticated visitors. If a valid user session is detected, the app performs a silent, zero-flash redirection to `/dashboard` while presenting a blank off-white screen during auth determination.
- **Unauthenticated Preview Endpoint**: `GET /api/public/preview` serves the top 4 stories sorted by importance from the last 24 hours. Strictly enforces a field whitelist (`id`, `title`, `category`, `importance_score`, `published_at`, `source_names`, `summary_short` capped at 160 characters). Full summaries, "Why it matters", opportunity signals, and user data remain strictly behind authentication.
- **60-Second In-Memory Caching & Rate Limiting**: The public endpoint caches results for 60 seconds and enforces per-IP rate limits (60 req/min) to shield database storage against scraper traffic.
- **Graceful Static Fallback**: If the preview endpoint is empty or encounters an error, the landing page seamlessly displays a curated "Example briefing" with zero visual degradation or broken states.
- **Editorial Newspaper Aesthetic**: Incorporates a traditional newspaper nameplate with double rule, current edition date line, trust strip, 3-step ruled methodology, 6-feature capability grid, dual sample alert mockups (Email and WhatsApp), an editorial honesty pull-quote, and a minimalist footer.
- **Zero In-Page Routing Drift**: All anchor links (`#how-it-works`, `#alerts`) trigger smooth in-page scrolling respecting `prefers-reduced-motion` and visible keyboard focus rings without route churn or tab reloading.

---

## 10. Design System Notes (Material Design 3 Conversion)

PREBO has been converted to **Material Design 3 (M3)** with a calm, high-performance visual and interaction layer:

1. **Single Brand Seed & Color Palette**:
   - **Seed Color**: `#1F5F7A` (deep blue-teal), generated build-time via `@material/material-color-utilities` (HCT color space). Evokes quiet, trusted investigative journalism and decision-grade intelligence.
   - **Key Roles (Light)**: Primary `#276580`, On-Primary `#ffffff`, Primary Container `#c1e8ff`, Surface `#f6fafe`, Surface Container Low `#f0f4f8`, Outline `#70787d`, Outline Variant `#c0c8cc`.
   - **Key Roles (Dark)**: Primary `#95ceed`, On-Primary `#003548`, Primary Container `#004d67`, Surface `#0e1418`, Surface Container Low `#121b20`, Outline `#8a9296`.
   - **Tertiary Accent (Opportunity Radar)**: Custom warm desaturated ochre (`H65, C32`) mapped to `tertiary-container` (`#ffdcbd` Light, `#5c4200` Dark) to distinguish market and startup opportunities from general news without visual competition.

2. **Typography (Roboto Flex)**:
   - Self-hosted via `@fontsource/roboto-flex` (zero external CDN network requests, zero layout shift).
   - Full M3 type scale with standard optical grades and weights: Display Large/Medium/Small, Headline Large/Medium/Small, Title Large/Medium/Small, Body Large/Medium/Small, Label Large/Medium/Small.

3. **Iconography (Material Symbols Outlined)**:
   - Single unified icon family: Material Symbols Outlined (`24px` optical size, `400` weight, filled toggled for active navigation and selected ratings).
   - Rendered inline via zero-dependency SVG primitive (`src/components/ui/Icon.tsx`), eliminating third-party network requests.

4. **Component Conversion & Shape Scale**:
   - **Buttons**: M3 Filled (Primary action), Tonal (Secondary action), Outlined, and Text variants. 40dp height with 48dp minimum touch targets. Full pill radius (9999px).
   - **Cards**: 12dp / 16dp rounded corners (`rounded-xl` / `rounded-2xl`). Tonal elevation applied via `--md-sys-color-surface-container-*` rather than drop shadows.
   - **Controls**: M3 Switch (52×32dp track with thumb icon support), M3 Slider (4dp track, discrete and continuous modes), M3 Dialog (28dp radius, fully opaque `surface-container-high`, focus trap), M3 Snackbar (`inverse-surface`), and M3 Linear Progress bar.
   - **Status Indicators**: Color is never used alone to communicate status; always paired with explicit icons (`check_circle` for sent, `schedule` for pending/skipped, `error` for failed).

5. **Accessibility & Contrast Verification**:
   - Tested automatically across all 17 M3 color role pairings in both Light and Dark modes (`scripts/check-contrast.ts`). All pairings exceed WCAG AA requirements (minimum 4.5:1 for body copy and 3.0:1 for components, with text reaching up to 16.38:1).
   - Respects user OS `prefers-reduced-motion` and `prefers-color-scheme`.
   - All interactive controls provide high-visibility 3dp focus rings (`focus-visible:outline-3 focus-visible:outline-primary`).

6. **Test ID Fidelity**:
   - All 120 baseline `data-testid` values from `initial-test-ids.json` are preserved across all converted pages with zero removals or renamings. Verified by `scripts/verify-m3.ts`.

