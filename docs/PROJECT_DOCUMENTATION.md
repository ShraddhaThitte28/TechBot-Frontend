# TECHBOT – AI MULTI-ASSISTANT CHATBOT

---

## Title Page

- **Official Project Title:** AI Chat Bot (MCA Project 4)
- **Application Name:** TechBot – AI Multi-Assistant Chatbot
- **Student Name:** Shraddha Thitte
- **Roll / Seat Number:** `[Enter Roll / Seat Number]`
- **Program & Semester:** Master of Computer Applications (MCA) — `[Enter Semester]`
- **Institution:** IMCC Pune
- **Internship Organization / Mentor:** `[Enter Organization / Mentor Name]`
- **Academic Year:** `[Enter Academic Year, e.g., 2025–2026]`
- **Submission Date:** 5 December 2026
- **Live Frontend URL:** https://tech-bot-frontend.vercel.app
- **Live Backend URL:** https://techbot-backend-d5fd.onrender.com
- **Frontend Repository:** https://github.com/ShraddhaThitte28/TechBot-Frontend
- **Backend Repository:** https://github.com/ShraddhaThitte28/TechBot-Backend

---

## Abstract

TechBot is a full-stack, real-time AI multi-assistant web application designed to support students across two distinct learning domains from a single unified platform: a **Technical Assistant** for computer science, programming, databases, and interview preparation, and an **English Learning Assistant** for grammar, vocabulary, sentence correction, pronunciation, and communication practice. The frontend is built using Next.js 16 (App Router), React 19, TypeScript, and Tailwind CSS 4, while the backend is implemented in Python using Flask, Flask-SocketIO, Flask-Limiter, PyJWT, and `bcrypt`, backed by MongoDB Atlas via PyMongo and powered by **OpenRouter** (`https://openrouter.ai/api/v1`, `openrouter/free`) via the OpenAI-compatible Python SDK.

The platform delivers JWT-authenticated sessions, Confirm Password and independent show/hide password controls across `/login`, `/register`, and `AuthModal`, rich React Markdown rendering for assistant responses, persistent multi-turn conversation history with a 20-message chronological context window, atomic conversation renaming and cascade deletion, personalization preferences (Light/Dark/System themes, custom assistant names, and chat tone categories), assistant response ratings with feedback, bounded LRU+TTL response caching, and a strictly database-backed role-based Admin Analytics dashboard. Real-time communication uses Socket.IO with room-ownership verification and a tested single-transport contract (`executeMessageSend`) that falls back to HTTP only before Socket.IO emission, eliminating duplicate messages.

The system is deployed on free cloud infrastructure — Vercel (Frontend), Render (Backend on Gunicorn `gthread`), and MongoDB Atlas M0 Free (`techbot_db`) — and verified with 107/107 automated backend tests, 4/4 frontend transport tests, 14/14 Markdown rendering tests, 64/64 local Chrome & Edge Playwright QA checks, 7/7 live Chrome AuthModal QA checks, and live production verification of both assistants, chat history, and response ratings via OpenRouter with 0 CORS errors and 0 browser page errors.

---

## 1. Introduction

Students pursuing technical degrees frequently switch between disconnected tools when studying computer science subjects and improving their English communication skills. Generic conversational interfaces often mix unrelated chat histories, lack domain boundaries, fail to persist structured learning sessions, or require page refreshes for updates.

**TechBot – AI Multi-Assistant Chatbot** addresses this need by providing a cohesive, responsive web platform where authenticated users interact with two specialized, persona-guardrailed assistants in real time. Each assistant maintains isolated conversation threads stored in MongoDB, supports customizable display names and tone categories, and provides graceful error handling and retry recovery when upstream AI services are unavailable.

---

## 2. Problem Statement

Students and learners face several practical limitations when using general-purpose chat tools:
1. **Lack of Domain Specialization:** Single generic chatbots do not enforce topic boundaries between technical CS study and English language practice.
2. **Poor Session Organization:** Without persona-filtered history, inline renaming, categories, and deletion, past study conversations become difficult to revisit.
3. **Reliability & Duplicate Delivery Risks:** Naive WebSocket + HTTP fallback implementations can accidentally send the same user message twice or leave orphaned messages in the database on failure.
4. **Security & Administrative Visibility:** Educational deployments require strong password hashing, strict cross-user data isolation, rate limiting, CORS enforcement, and role-protected usage analytics.

---

## 3. Existing System

Conventional or prototype student chatbots typically exhibit the following shortcomings:
- Reliance on synchronous request/response polling or page refreshes instead of real-time WebSockets.
- Unauthenticated or weakly isolated sessions without strict per-user ownership checks.
- Absence of rate limiting, response caching, or compensating database rollbacks when an AI provider times out.
- Hardcoded single-persona prompts with no personalization (theme mode, custom assistant names, tone categories) or response rating feedback loop.
- No administrative analytics dashboard or role-based access control (RBAC).

---

## 4. Proposed System

TechBot introduces a modular, cloud-deployed full-stack architecture with the following capabilities:
- **Dual Specialized Personas:** `technical_assistant` and `english_learning_assistant`, each with dedicated system prompts, starter prompts, and isolated history tabs.
- **Secure Authentication & Registration UX:** `bcrypt` password hashing, `HS256` JWT authentication, Confirm Password validation, and independent show/hide password toggles on `/login` and `/register` (never transmitting `confirmPassword` to the backend).
- **Real-Time Socket.IO + Safe HTTP Fallback:** Authenticated WebSocket rooms (`conv:<id>`) with server acknowledgements and a unit-tested `executeMessageSend()` contract guaranteeing at most one transport per user action.
- **Personalization & Engagement:** Persisted Light/Dark/System themes, custom bot names, 4 conversation tone categories (`general`, `casual`, `professional`, `creative`), and assistant response ratings (`up`/`down`) with optional text feedback.
- **Security & Performance Engineering:** Strict `CORS_ORIGINS`, HTTP security headers, 1 MB payload cap, `Flask-Limiter`, bounded LRU+TTL `ResponseCache`, 8 MongoDB indexes, and `$facet` aggregation for admin analytics.
- **Database-Backed Admin Analytics (`/admin`):** Server-enforced `@admin_required` RBAC denying normal users with HTTP `403`, displaying real persisted usage, engagement, and cache telemetry without exposing PII or secrets.

---

## 5. Objectives

1. Design and build a responsive Next.js + Tailwind CSS frontend supporting desktop (`1280px`), tablet (`768px`), and mobile (`375px`) viewports.
2. Implement a modular Flask + Flask-SocketIO backend with 15 REST API endpoints and 5 real-time Socket.IO handlers.
3. Persist users, conversations, messages, preferences, and ratings securely in MongoDB with strict cross-user ownership isolation and automatic index creation.
4. Integrate an OpenAI-compatible AI service (**OpenRouter**, `https://openrouter.ai/api/v1`, `openrouter/free`) with persona guardrails, category tone modifiers, caching, and compensating rollback.
5. Enforce production security controls (JWT, `bcrypt`, RBAC, strict CORS, rate limits, security headers) and deploy the complete stack on free cloud tiers (Vercel, Render, MongoDB Atlas).

---

## 6. Functional Requirements

1. **User Authentication:** Register with Full Name, Email, Password, and Confirm Password (client-side match validation + independent show/hide toggles); log in with show/hide password toggle (hidden by default); restore session via `/api/auth/me`; log out cleanly.
2. **Assistant Selection & Switching:** Select or switch between Technical Assistant and English Learning Assistant from `/` or `/chat` Sidebar.
3. **Real-Time & Fallback Messaging:** Send messages up to 8,000 characters via Socket.IO (or HTTP fallback before emission), display loading indicators, render formatted text and fenced code blocks with copy actions, and preserve failed text for manual retry.
4. **Conversation Lifecycle:** Create new chats, list conversations filtered by assistant/category, load chronological message history, rename conversations inline, change conversation category, and delete conversations with inline confirmation and message cascade deletion.
5. **Personalization & Ratings:** Save Light/Dark/System theme, custom assistant names (<= 40 chars), and default category in MongoDB; rate assistant messages (`up`/`down`/`null`) and attach optional feedback (<= 500 chars).
6. **Admin Analytics & RBAC:** Restrict `/api/admin/analytics` to accounts with persisted MongoDB `role == "admin"`, returning HTTP `401` to unauthenticated users and HTTP `403` to normal users.

---

## 7. Non-Functional Requirements

- **Security:** `bcrypt` password hashing, `HS256` JWT tokens, `password_hash` projection exclusion, strict `CORS_ORIGINS` (no wildcard `*`), HTTP security headers (`nosniff`, `DENY`, `no-store`), 1 MB payload limit (`HTTP 413`), and zero hardcoded secrets.
- **Performance:** Indexed MongoDB queries (`IXSCAN` verified), `$facet` analytics consolidation (cutting `/api/admin/analytics` from 15 to 5 DB round-trips and average latency from `16.20ms` to `6.18ms`), atomic `find_one_and_update`, `React.memo` on `MessageBubble`, `next/dynamic` modal code-splitting, and `display: "swap"` font loading.
- **Usability & Responsiveness:** Zero horizontal overflow at `375px`, `768px`, and `1280px`; mobile `h-[100dvh]` viewport handling; touch-visible Rename/Delete controls; accessible `aria-label` attributes.
- **Reliability:** Compensating database rollback on partial write failures; zero SDK auto-retries (`AI_MAX_RETRIES=0`) to prevent duplicate billing/messages.
- **Maintainability:** Clear separation of routes, models, middleware, and services in Flask, and App Router pages, components, and `lib/` modules in Next.js.

---

## 8. Technology Stack & Justification

| Layer | Technology & Version | Justification |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js `16.4.6` (App Router, Turbopack), React `19.3.0` | Fast static/client hybrid rendering, file-based routing, native Vercel deployment. |
| **Language & Styling** | TypeScript `5.x`, Tailwind CSS `4.3.3`, ESLint `9.x` | Compile-time type safety, utility-first responsive design, dark mode support. |
| **Real-Time Client** | `socket.io-client ^4.8.4` | WebSocket + polling transport with room acknowledgements and auto-reconnect. |
| **Backend Framework** | Python 3, Flask `3.1.0`, Flask-SocketIO `5.5.1` | Lightweight, modular Blueprint architecture with native Socket.IO integration. |
| **Production Server** | Gunicorn `23.0.0` (`gthread`), `simple-websocket 1.1.0` | Production-grade WSGI + native WebSockets compatible with Python 3.12+ without gevent/eventlet monkey-patching. |
| **Database** | MongoDB Atlas (M0 Free), PyMongo `4.10.1`, `dnspython 2.7.0` | Flexible document schema for nested user preferences, conversations, and messages with SRV cloud connectivity. |
| **Security & Auth** | PyJWT `2.10.1`, `bcrypt 4.2.1`, Flask-CORS `5.0.1`, Flask-Limiter `3.12` | Industry-standard stateless JWT auth, salted password hashing, strict CORS, and rate limiting. |
| **AI Integration** | `openai 1.63.2` (**OpenRouter**, `https://openrouter.ai/api/v1`, `openrouter/free`) | OpenAI-compatible Python SDK targeting OpenRouter's globally accessible inference endpoint. |

---

## 9. System Architecture

TechBot follows a decoupled client-server architecture deployed across three free-tier cloud platforms:

```text
  [User Browser: Desktop / Tablet / Mobile]
                     |
                     v
  [Vercel Hobby Free: Next.js 16 Frontend]
  https://tech-bot-frontend.vercel.app
    - App Router Pages: /, /login, /register, /chat, /admin
    - REST Client (api.ts) + Socket.IO Client (socket.ts) + executeMessageSend (transport.ts)
                     |
      HTTPS REST (/api/*) & WSS (/socket.io)
      Authorization: Bearer <JWT> | Strict CORS_ORIGINS
                     |
                     v
  [Render Free: Flask + Gunicorn gthread (-w 1 --threads 100)]
  https://techbot-backend-d5fd.onrender.com
    - Middleware: @token_required (JWT), @admin_required (DB RBAC)
    - Security: Flask-CORS, Flask-Limiter, Security Headers, 1MB Cap
    - Services: AIService (OpenAI-compatible SDK), Prompts, ResponseCache (LRU+TTL)
                     |
         +-----------+-----------+
         |                       |
         v                       v
  [MongoDB Atlas M0 Free]   [OpenRouter API]
  Database: techbot_db       https://openrouter.ai/api/v1
  Collections: users,        Model: openrouter/free
  conversations, messages    (Live production verified)
```

### Mentor PDF Folder Structure Comparison (Page 4 Authority)
- **Frontend (`frontend/`):** Uses `public/`, `src/app/` (Next.js 16 App Router equivalent of `pages/`), `src/components/`, `src/app/globals.css` (Next.js default instead of `styles/`), `src/lib/` (API, Socket.IO, transport, theme helpers instead of separate `services/` and `utils/`), and `src/types/`.
- **Backend (`backend/`):** Uses `app/routes/`, `app/models/`, `app/middleware/`, `app/services/`, and `app/config.py` (single config module + `init_mongo()` in `app/__init__.py` instead of a `config/` directory; Flask route handlers act directly as controllers rather than a separate `controllers/` directory).
- **Documentation (`docs/`):** Added at repository root (`docs/screenshots/`, `docs/PROJECT_DOCUMENTATION.md`) without modifying `frontend/` or `backend/` structure.

---

## 10. Frontend Implementation

- **Pages (`frontend/src/app/`):**
  - `page.tsx` (`/`): Landing page presenting Technical Assistant and English Learning Assistant cards and architecture highlights.
  - `login/page.tsx` (`/login`): Email/password login form with show/hide password toggle (hidden by default) and clear error banner.
  - `register/page.tsx` (`/register`): Full Name, Email, Password, and Confirm Password fields with independent show/hide toggles, live `"Passwords do not match."` feedback, and client-side submit blocking (`confirmPassword` is never sent to the backend).
  - `chat/page.tsx` (`/chat`): Main dual-assistant workspace using `h-[100dvh]`, dynamic modal imports (`next/dynamic` for `AuthModal` and `SettingsModal`), hydration-safe theme sync, Socket.IO lifecycle management, and conditional `Admin` header link for `user?.role === "admin"`.
  - `admin/page.tsx` (`/admin`): Responsive analytics dashboard handling loading, `401` unauthenticated, `403` forbidden, error+retry, empty-DB, and populated states.
- **Reusable Components (`frontend/src/components/`):** `Sidebar.tsx` (responsive drawer, assistant switcher, history list, mobile-visible Rename/Delete actions), `MessageBubble.tsx` (`React.memo`, code block rendering, safe clipboard copy, thumbs-up/down ratings & feedback form), `ChatInput.tsx` (auto-resizing textarea, 8,000-char counter, loading spinner), `SettingsModal.tsx` (scrollable modal for theme, custom bot names, default category), `WelcomeScreen.tsx`, `AuthModal.tsx`, and `Icons.tsx` (including `EyeIcon` & `EyeOffIcon`).
- **Client Libraries (`frontend/src/lib/`):** `api.ts` (normalized `NEXT_PUBLIC_API_URL`, Bearer auth, `401` token cleanup), `socket.ts` (JWT reconnect auth, room join acks, timeout handling), `transport.ts` (`executeMessageSend`), and `theme.ts`.

---

## 11. Backend Implementation

- **Application Factory (`backend/app/__init__.py`):** Configures strict `CORS_ORIGINS`, resets/configures `ai_response_cache`, attaches `Flask-Limiter`, HTTP security headers, JSON error handlers, initializes MongoDB (`serverSelectionTimeoutMS=5000`), initializes Flask-SocketIO (`threading` mode), and registers all 6 Blueprints.
- **Entrypoint (`backend/run.py`):** Exposes `app = create_app()` for Gunicorn (`run:app`) and defaults `FLASK_DEBUG` to `"False"` for local execution.
- **Middleware (`backend/app/middleware/auth_middleware.py`):** `generate_jwt_token`, `decode_jwt_token`, `@token_required`, and `@admin_required` (strictly checks persisted `user.get("role") == "admin"`).
- **Models (`backend/app/models/`):** `user_model.py`, `conversation_model.py` (atomic `find_one_and_update` for rename/category, cascade delete), `message_model.py`, and `db_init.py`.
- **Services (`backend/app/services/`):** `ai_service.py`, `prompts.py`, and `cache_service.py`.

---

## 12. MongoDB Database Design (`techbot_db`)

### Collections & Schema
1. **`users`**
   - `_id` (`ObjectId`), `name` (`string`), `email` (`string`, unique), `role` (`"user" | "admin"`, default `"user"`), `password_hash` (`string`, bcrypt), `preferences` (`{ theme, custom_bot_names: { technical_assistant, english_learning_assistant }, default_category }`), `created_at` (`datetime`), `updated_at` (`datetime`).
2. **`conversations`**
   - `_id` (`ObjectId`), `user_id` (`ObjectId`), `chatbot_id` (`"technical_assistant" | "english_learning_assistant"`), `category` (`"general" | "casual" | "professional" | "creative"`), `title` (`string`), `created_at` (`datetime`), `updated_at` (`datetime`).
3. **`messages`**
   - `_id` (`ObjectId`), `conversation_id` (`ObjectId`), `user_id` (`ObjectId`), `sender` (`"user" | "assistant"`), `content` (`string`), `rating` (`"up" | "down" | null`), `feedback` (`string | null`), `rated_at` (`datetime | null`), `created_at` (`datetime`).

### Automatically Created Indexes (`backend/app/models/db_init.py` — 8 Indexes)
1. `users`: `idx_users_email_unique` (`email: 1`, unique)
2. `conversations`: `idx_conversations_user_created` (`user_id: 1, created_at: -1`)
3. `conversations`: `idx_conversations_chatbot_id` (`chatbot_id: 1`)
4. `conversations`: `idx_conversations_user_chatbot_created` (`user_id: 1, chatbot_id: 1, created_at: -1`)
5. `conversations`: `idx_conversations_user_category_created` (`user_id: 1, category: 1, created_at: -1`)
6. `messages`: `idx_messages_conversation_created` (`conversation_id: 1, created_at: 1`)
7. `messages`: `idx_messages_conv_user_created` (`conversation_id: 1, user_id: 1, created_at: 1`)
8. `messages`: `idx_messages_user_rating` (`user_id: 1, rating: 1`)

---

## 13. Module Descriptions

1. **Authentication Module:** Registration, login, JWT issuance/verification, `bcrypt` hashing, Confirm Password & show/hide UI controls, and `/api/auth/me` session restore.
2. **Dual-Assistant Chat Module:** Persona registry (`prompts.py`), 20-message chronological context assembly, OpenAI-compatible AI client (`ai_service.py` configured for OpenRouter), compensating rollback persistence, and rich React Markdown & code-block rendering (`MessageBubble.tsx`).
3. **Real-Time Transport Module:** Flask-SocketIO server (`socket_events.py`), Socket.IO client (`socket.ts`), and `executeMessageSend()` single-transport contract (`transport.ts`).
4. **Conversation Management Module:** Per-assistant and per-category filtering, inline renaming, category updating, and cascade deletion (`conversation_routes.py`, `Sidebar.tsx`).
5. **Personalization & Feedback Module:** Persisted theme mode, custom bot names, default category (`preferences_routes.py`, `SettingsModal.tsx`), and assistant message rating/feedback (`chat_routes.py`, `MessageBubble.tsx`).
6. **Admin Analytics Module:** Server-side `@admin_required` RBAC and `$facet` MongoDB analytics (`admin_routes.py`, `admin/page.tsx`).

---

## 14. Authentication & Authorization Flow

1. User submits `/register` (client verifies `password === confirmPassword`, sends only `{ name, email, password }`) or `/login` (`{ email, password }`).
2. Backend validates non-empty string credentials, hashes/verifies password with `bcrypt`, assigns `role = "user"` on registration (ignoring any client-supplied `role`), and returns a signed `HS256` JWT (`sub`, `email`, `iat`, `exp`).
3. Frontend stores the token in `localStorage` (`techbot_token`) and attaches `Authorization: Bearer <token>` on REST requests and `auth: { token: "Bearer <token>" }` on Socket.IO connections/reconnects.
4. `@token_required` decodes the JWT and loads the user from MongoDB (excluding `password_hash`).
5. `@admin_required` verifies `request.current_user.get("role") == "admin"` directly from MongoDB; normal users receive HTTP `403 forbidden`.

---

## 15. Technical Assistant & English Learning Assistant (AI & Persona Architecture)

- **Technical Assistant (`technical_assistant`):** System prompt directs structured explanations, clean code snippets, time/space complexity analysis, and polite refusal of non-CS queries.
- **English Learning Assistant (`english_learning_assistant`):** System prompt focuses on accurate grammar rules and verb/auxiliary classifications (explicitly distinguishing `"do"/"does"/"did"` as forms of **"to do"** rather than **"to be"**), vocabulary enrichment, phonetic pronunciation guides, formal/casual phrasing, and clean standard Markdown formatting.
- **Tone Categories:** `general` (balanced), `casual` (friendly everyday analogies), `professional` (concise, interview-ready), and `creative` (vivid analogies and engaging examples).
- **AI Service (`ai_service.py`):** Calls **OpenRouter's** OpenAI-compatible chat completions endpoint (`AI_PROVIDER_BASE_URL=https://openrouter.ai/api/v1`, `AI_MODEL_NAME=openrouter/free`, `AI_MAX_TOKENS=2048`, `AI_MAX_RETRIES=0`) via the `openai 1.63.2` Python SDK with bounded LRU+TTL caching (`ResponseCache`) and safe error translation (`503 ai_unconfigured`, `429`, `504`, `502`).
- **Production AI Status:** Verified live in production for both the Technical Assistant and English Learning Assistant, including conversation persistence and response rating/feedback persistence.

---

## 16. Complete REST API Documentation (15 Verified Endpoints)

| # | Method | Endpoint | Auth | Purpose |
| :-: | :--- | :--- | :---: | :--- |
| 1 | `GET` | `/api/health` | Public | MongoDB ping health check (`200` / `503`) |
| 2 | `POST` | `/api/auth/register` | Public | Create user (`role="user"`), return JWT + profile |
| 3 | `POST` | `/api/auth/login` | Public | Authenticate user, return JWT + profile |
| 4 | `GET` | `/api/auth/me` | JWT | Return authenticated user profile & preferences |
| 5 | `POST` | `/api/conversations` | JWT | Create conversation (`chatbot_id`, `title`, `category`) |
| 6 | `GET` | `/api/conversations` | JWT | List owned conversations (`?chatbot_id=`, `?category=`) |
| 7 | `GET` | `/api/conversations/<conversation_id>` | JWT | Fetch owned conversation & messages |
| 8 | `PATCH` | `/api/conversations/<conversation_id>/rename` | JWT | Atomically rename owned conversation |
| 9 | `PATCH` | `/api/conversations/<conversation_id>/category` | JWT | Atomically update owned conversation category |
| 10 | `DELETE` | `/api/conversations/<conversation_id>` | JWT | Delete owned conversation & cascade-delete messages |
| 11 | `POST` | `/api/chat/message` | JWT | Send user message, invoke AI, persist turn |
| 12 | `PATCH` | `/api/chat/messages/<message_id>/rating` | JWT | Save rating (`up`/`down`/`null`) & optional feedback |
| 13 | `GET` | `/api/preferences` | JWT | Get user preferences |
| 14 | `PATCH` | `/api/preferences` | JWT | Update user preferences |
| 15 | `GET` | `/api/admin/analytics` | JWT + Admin | Return `$facet` aggregated analytics (`403` for non-admins) |

---

## 17. Socket.IO Real-Time Communication (5 Handlers)

1. **`connect`**: Authenticates JWT in `auth.token`; rejects missing/invalid/expired/query-string tokens.
2. **`join_conversation`**: Verifies MongoDB ownership of `conversation_id`, joins room `conv:<id>`, returns acknowledgement `{ status: "ok" }`.
3. **`leave_conversation`**: Leaves room `conv:<id>`.
4. **`send_message`**: Validates ownership, persona, and 8,000-char limit; calls `AIService`; persists user+assistant messages with compensating rollback; broadcasts `new_message` to `conv:<id>`; sends acknowledgement.
5. **`disconnect`**: Evicts session from `authenticated_sessions`.

**Single-Transport Guarantee (`executeMessageSend`):** When Socket.IO is connected and the room join succeeds, the message is sent via Socket.IO only (a negative ack or ack timeout never triggers HTTP fallback). HTTP fallback (`POST /api/chat/message`) executes once **only** if the socket is offline or room joining fails prior to emission.

---

## 18. Application Screenshots

All 15 screenshots below are genuine captures from the actual TechBot application.

### 18.1 Authentication (Login, Registration & Password Visibility)
![Login Page](screenshots/01_Login_Page.jpg)
![Registration Page](screenshots/02_Registration_Page.png)
![Registration Password Visible and Mismatch Validation](screenshots/09_Registration_password_Visible.png)

### 18.2 Landing & Assistant Workspaces
![Assistant Selection](screenshots/05_Assistant_Selection.png)
![Technical Assistant Workspace](screenshots/03_Technical_Assistant.png)
![English Learning Assistant Workspace](screenshots/04_English-Learning-Assistant.png)

### 18.3 Live AI Responses, Chat History & Feedback Ratings
![Technical Assistant Live Response](screenshots/12_Technical_Assistance_Response.jpg)
![English Learning Assistant Live Response](screenshots/13_English_Learning_Assistance_Response.jpg)
![Chat History](screenshots/14_Chat_History.jpg)
![Response Ratings and Feedback](screenshots/15_Feedback.jpg)

### 18.4 Conversation Management (Rename & Delete)
![Inline Conversation Rename](screenshots/10_Rename_Conversation.png)
![Inline Conversation Delete Confirmation](screenshots/08_Delete_Conversation.png)

### 18.5 Personalization Settings, Light Theme & Dark Theme
![Personalization Settings Modal](screenshots/11_Settings_Page.png)
![Light Theme](screenshots/07_Light_Theme.png)
![Dark Theme](screenshots/06_Dark_Theme.png)

---

## 19. Testing Methodology & Verified Results

| Test Suite / Verification | Scope | Actual Result | Exit Code |
| :--- | :--- | :--- | :---: |
| `backend/tests/test_day2.py` | Registration, bcrypt, JWT, conversations, isolation, indexes | **12/12 passed** | `0` |
| `backend/tests/test_day3.py` | Chat endpoint, personas, 8k limit, rollback, error handling | **12/12 passed** | `0` |
| `backend/tests/test_day5.py` | Auth session, rename, cascade delete, persona filtering | **10/10 passed** | `0` |
| `backend/tests/test_day6.py` | Timeouts, 429/5xx translation, Flask-Limiter, IXSCAN plans | **12/12 passed** | `0` |
| `backend/tests/test_day7.py` | End-to-end integration, expired/tampered JWTs, isolation | **10/10 passed** | `0` |
| `backend/tests/test_day8.py` | Socket.IO auth, rooms, reconnect, rollback, ordering | **16/16 passed** | `0` |
| `backend/tests/test_day9.py` | Preferences, chat categories, tone injection, ratings/feedback | **10/10 passed** | `0` |
| `backend/tests/test_day10.py` | Security headers, strict CORS, 1MB cap, LRU+TTL cache, indexes | **10/10 passed** | `0` |
| `backend/tests/test_day11.py` | DB-backed Admin RBAC (`401`/`403`/`200`), analytics, privacy | **15/15 passed** | `0` |
| **Total Backend Automated** | **9 suites on isolated `techbot_test_db`** | **107/107 passed** | **`0`** |
| `npm run test:transport` | `executeMessageSend()` single-transport contract | **4/4 passed** | `0` |
| `MessageBubble` Markdown Rendering Tests | Headings, bold/italic, tables, lists, code blocks, unescaping | **14/14 passed** | `0` |
| `npm run lint` / `tsc --noEmit` / `next build` | Static quality, types & production bundle | **0 errors / Succeeded** | `0` |
| Local Playwright QA (Chrome & Edge) | `1280px`, `768px`, `375px` full UI + admin + seeded ratings | **64/64 passed (`pageErrors=0`)** | `0` |
| Live AuthModal & Auth UI QA (Chrome) | Sign In & Register eye toggles, Confirm Password, mismatch, `375px` | **7/7 passed** | `0` |
| **Live Production QA (Vercel + Render + Atlas + OpenRouter)** | End-to-end against `tech-bot-frontend.vercel.app` (including live AI & ratings) | **Passed, 0 CORS errors, 0 page errors** | **`0`** |

---

## 20. Deployment Architecture

- **Frontend (Vercel Hobby Free):** Deployed from `ShraddhaThitte28/TechBot-Frontend` (`main`), `npm run build`, environment variable `NEXT_PUBLIC_API_URL=https://techbot-backend-d5fd.onrender.com`.
- **Backend (Render Free `$0/month`, Singapore):** Deployed from `ShraddhaThitte28/TechBot-Backend` (`main`), build `pip install -r requirements.txt`, start `gunicorn --worker-class gthread -w 1 --threads 100 --timeout 120 --bind 0.0.0.0:$PORT run:app`, health check `/api/health`, `CORS_ORIGINS=https://tech-bot-frontend.vercel.app`.
- **Database (MongoDB Atlas M0 Free):** Database `techbot_db`, least-privilege `techbot_app` user (`readWrite` on `techbot_db`), Network Access `0.0.0.0/0`, verified connected (`HTTP 200` on `/api/health`).

---

## 21. Security Implementation

- `bcrypt` salted password hashing; `password_hash` projected out on auth lookups and never serialized.
- Separate `SECRET_KEY` and `JWT_SECRET_KEY` enforced in production (`FLASK_ENV=production`).
- Strictly database-backed `@admin_required` RBAC (unverified email allowlist vulnerability identified and removed during Day 11 security audit).
- Strict cross-user ownership filters (`_id` + `user_id`) on all conversation, message, rating, and Socket.IO room operations.
- Strict `CORS_ORIGINS` (unauthorized origins receive no `Access-Control-Allow-Origin` header).
- HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Cache-Control: no-store`), 1 MB request payload limit, non-string login guard, safe generic HTTP `500` responses, and `Flask-Limiter` rate limits.

---

## 22. Challenges & Solutions

1. **Duplicate Message Delivery Risk (Socket.IO vs. HTTP):** Solved by extracting `executeMessageSend()` into `frontend/src/lib/transport.ts` with a strict contract and 4 automated contract tests ensuring HTTP fallback never runs after Socket.IO emission.
2. **Admin Privilege Escalation Audit (Day 11):** Identified that an unverified `ADMIN_EMAILS` allowlist could allow public registration takeover; removed email-based promotion and enforced strictly database-backed `role == "admin"` with a regression test.
3. **React Theme Hydration Mismatch (Day 12 Live QA):** Caught `🌙`/`☀️` SSR mismatch on `/chat` in Playwright Chrome/Edge QA; fixed by initializing `preferences` deterministically to `DEFAULT_USER_PREFERENCES` and syncing `localStorage` theme in `useEffect` (`pageErrors=0`).
4. **MongoDB Atlas RFC 3986 URI Encoding on Render (Day 13):** Resolved PyMongo URI parsing failure by resetting `techbot_app` to a strong alphanumeric password and updating `MONGO_URI` in Render (`/api/health` verified `HTTP 200`).
5. **Analytics Query Latency (Day 12):** Consolidated 15 MongoDB queries in `/api/admin/analytics` into 5 round-trips via `$facet`, reducing average latency by 61.9% (`16.20ms` -> `6.18ms`).

---

## 23. Limitations & Feature Status Matrix

### 23.1 Clear Status Separation (Implemented vs. Production-Verified vs. Future Scope)

| Status Category | Scope & Details |
| :--- | :--- |
| **Implemented Features (Code & Automated Tests)** | Dual specialized assistants (`technical_assistant`, `english_learning_assistant`), 15 REST API endpoints, 5 Socket.IO handlers, `executeMessageSend()` single-transport contract, Confirm Password + 3 independent show/hide password toggles (`/login`, `/register`, `AuthModal`), zero-dependency React Markdown renderer (`MessageBubble.tsx`), JWT + `bcrypt` auth, MongoDB persistence & 8 indexes, conversation rename/category/delete, personalization settings, message ratings/feedback, bounded LRU+TTL `ResponseCache`, `Flask-Limiter`, HTTP security headers, strict `CORS_ORIGINS`, DB-backed `@admin_required` RBAC + `$facet` analytics, and OpenAI-compatible SDK integration (**107/107** backend tests, **4/4** transport tests, **14/14** Markdown tests, **64/64** local Chrome & Edge QA, **7/7** AuthModal QA). |
| **Verified Production Features (Vercel + Render + Atlas + OpenRouter)** | Live `/api/health` (`HTTP 200`, Atlas `techbot_db` connected), strict CORS enforcement (`0` CORS errors), landing page, Sign In & Register flows, JWT reload persistence, Socket.IO connection to Render, live **OpenRouter** (`openrouter/free`) AI responses for both Technical Assistant and English Learning Assistant, conversation create/history/rename/delete, response ratings & feedback persistence, assistant switching, Light/Dark theme & settings persistence in Atlas, normal-user Admin `403` RBAC, `375px` mobile responsiveness, and logout/re-login. |
| **Future Scope (Post-Submission Enhancements)** | Editing sent messages in place with response regeneration, token-by-token Socket.IO streaming, multilingual translation, speech-to-text & text-to-speech voice interaction, Redis-backed shared cache/rate-limiting/Socket.IO pub-sub for multi-worker scaling, and structured feedback-driven prompt refinement. |

### 23.2 Current Technical & Hosting Limitations

1. **Free-Tier Hosting Constraints:** Render Free web services spin down after ~15 minutes of inactivity (~30–60s cold-start delay on first request).
2. **In-Memory Cache & Rate Limits:** `ResponseCache` and `Flask-Limiter` (`memory://`) reset on instance restarts and require `-w 1`.
3. **Unpersisted Response Latency:** Per-message AI latency is not stored in MongoDB and is reported honestly as `Not tracked`.
4. **Admin Account Promotion:** Viewing populated KPI charts on production requires promoting an authorized user document to `role: "admin"` directly in MongoDB Atlas (`techbot_db.users`).

---

## 24. Conclusion

TechBot successfully fulfills the MCA Project 4 roadmap by delivering a secure, responsive, real-time multi-assistant AI chatbot platform deployed on free cloud infrastructure (Vercel, Render, and MongoDB Atlas) and powered by **OpenRouter** (`https://openrouter.ai/api/v1`, `openrouter/free`). All core engineering pillars — authentication with independent password visibility controls, dual-persona architecture, rich Markdown rendering, Socket.IO real-time messaging with safe HTTP fallback, persistent MongoDB history, personalization, ratings, caching, rate limiting, and database-backed Admin RBAC — are implemented and verified across automated test suites and live production deployment.

---

## 25. Future Scope

- Editing sent messages in place and regenerating assistant responses cleanly from that turn.
- Streaming token-by-token AI responses over Socket.IO.
- Multilingual input/output translation support.
- Voice input (speech-to-text) and audio pronunciation playback (text-to-speech) for English learners.
- Redis-backed shared cache, rate limiting, and Socket.IO message queue for multi-worker horizontal scaling.
- Structured user-feedback analytics loop to refine assistant prompts and guardrails.

---

## 26. References

1. Next.js Documentation — App Router & Deployment: https://nextjs.org/docs
2. React 19 Documentation: https://react.dev
3. Tailwind CSS v4 Documentation: https://tailwindcss.com/docs
4. Flask 3.1 Documentation: https://flask.palletsprojects.com
5. Flask-SocketIO Documentation: https://flask-socketio.readthedocs.io
6. PyMongo & MongoDB Atlas Documentation: https://www.mongodb.com/docs/drivers/pymongo/
7. OpenRouter OpenAI-Compatible API Documentation: https://openrouter.ai/docs
8. RFC 7519 — JSON Web Token (JWT): https://datatracker.ietf.org/doc/html/rfc7519
9. Mentor Project Specification — `P4-AI Chat Bot.pdf` (14-Day Roadmap).
