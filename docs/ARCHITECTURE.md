# ARCHITECTURE SPECIFICATION – TECHBOT

## 1. System Architecture Overview

TechBot is a full-stack multi-assistant AI chatbot platform deployed across **Vercel** (Frontend), **Render** (Backend), and **MongoDB Atlas** (Database), hosting two specialized assistants (**Technical Assistant** and **English Learning Assistant**) powered by **OpenRouter** over a shared authentication, persistence, and real-time Socket.IO backbone.

```text
                +-----------------------------------------------+
                |       Client (Next.js 16 on Vercel Free)      |
                |  React 19 + TypeScript + Tailwind CSS 4       |
                |  Markdown Renderer (MessageBubble.tsx)        |
                |  REST (api.ts) + Socket.IO (socket.ts)        |
                +-----------------------+-----------------------+
                                        |
                    HTTPS REST (/api/*) & WSS (/socket.io)
                       Authorization: Bearer <JWT>
                       Strict CORS_ORIGINS enforcement
                                        |
                +-----------------------v-----------------------+
                |    Backend (Flask + Gunicorn on Render Free)  |
                |  gthread (-w 1 --threads 100) + simple-ws     |
                |  Flask-CORS | Flask-Limiter | Flask-SocketIO  |
                |  PyJWT + bcrypt | DB-backed @admin_required   |
                +-----------+-----------------------+-----------+
                            |                       |
              +-------------v-------------+   +-----v-------------------+
              |   PyMongo + dnspython     |   |   AIService + Prompts   |
              |  users, conversations,    |   |   ResponseCache (LRU)   |
              |  messages (8 indexes)     |   |   OpenAI-compat SDK     |
              +-------------+-------------+   +-----+-------------------+
                            |                       |
              +-------------v-------------+   +-----v-------------------+
              |  MongoDB Atlas (M0 Free)  |   |   OpenRouter API        |
              |   Database: techbot_db    |   |  openrouter.ai/api/v1   |
              +---------------------------+   +-------------------------+
```

---

## 2. Implemented Technology Stack
- **Frontend:** Next.js `16.4.6` (App Router, Turbopack), React `19.3.0`, TypeScript `5.x`, Tailwind CSS `4.3.3`, `socket.io-client ^4.8.4`, ESLint `9.x`
- **Backend:** Python 3, Flask `3.1.0`, Flask-CORS `5.0.1`, Flask-Limiter `3.12`, Flask-SocketIO `5.5.1`, Gunicorn `23.0.0`, `simple-websocket 1.1.0`
- **Database:** MongoDB / MongoDB Atlas via PyMongo `4.10.1` + `dnspython 2.7.0`
- **Auth & AI:** PyJWT `2.10.1` (`HS256`), `bcrypt 4.2.1`, `openai 1.63.2` configured for **OpenRouter** (`https://openrouter.ai/api/v1`, `openrouter/free`; provider base URL and model ID are environment-configurable via `AI_PROVIDER_BASE_URL` and `AI_MODEL_NAME`)

---

## 3. Specialized Assistant Registry (`backend/app/services/prompts.py`)
1. **`technical_assistant` (Technical Assistant):** Computer science, programming (Python, Java, C/C++, JS, TypeScript, React, SQL/DBMS), DSA, system design, and interview preparation with off-topic domain guardrails.
2. **`english_learning_assistant` (English Learning Assistant):** English grammar rules (with explicit accuracy checks on auxiliary/verb classifications such as `do`/`does`/`did` vs. `to be`), vocabulary, sentence correction, pronunciation guides, and communication practice using clean Markdown formatting.
- **Category Tone Modifiers:** `general`, `casual`, `professional`, `creative`.

---

## 4. MongoDB Schema (`techbot_db`, 8 Auto-Created Indexes)

### `users`
- `_id` (`ObjectId`), `name` (`string`), `email` (`string`, unique index `idx_users_email_unique`), `role` (`"user" | "admin"`, defaults to `"user"`), `password_hash` (`string`, bcrypt), `preferences` (`{ theme, custom_bot_names: { technical_assistant, english_learning_assistant }, default_category }`), `created_at`, `updated_at`.

### `conversations`
- `_id` (`ObjectId`), `user_id` (`ObjectId`), `chatbot_id` (`string`), `category` (`string`, default `"general"`), `title` (`string`), `created_at`, `updated_at`.
- Indexes: `idx_conversations_user_created`, `idx_conversations_chatbot_id`, `idx_conversations_user_chatbot_created`, `idx_conversations_user_category_created`.

### `messages`
- `_id` (`ObjectId`), `conversation_id` (`ObjectId`), `user_id` (`ObjectId`), `sender` (`"user" | "assistant"`), `content` (`string`), `rating` (`"up" | "down" | null`), `feedback` (`string | null`), `rated_at`, `created_at`.
- Indexes: `idx_messages_conversation_created`, `idx_messages_conv_user_created`, `idx_messages_user_rating`.

---

## 5. Implemented Interfaces

### REST API (15 Endpoints)
- **Health:** `GET /api/health`
- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `GET /me`
- **Conversations (`/api/conversations`):** `POST ""`, `GET ""`, `GET /<conversation_id>`, `PATCH /<conversation_id>/rename`, `PATCH /<conversation_id>/category`, `DELETE /<conversation_id>`
- **Chat (`/api/chat`):** `POST /message`, `PATCH /messages/<message_id>/rating`
- **Preferences (`/api/preferences`):** `GET ""`, `PATCH ""`
- **Admin (`/api/admin`):** `GET /analytics` (DB-backed `@admin_required` RBAC)

### Socket.IO Events (5 Handlers)
- `connect`, `disconnect`, `join_conversation`, `leave_conversation`, `send_message` (room broadcasts: `new_message`, `error`).
- **Single-Transport Contract (`frontend/src/lib/transport.ts`):** `executeMessageSend()` uses Socket.IO when connected and room-joined; HTTP fallback executes **only** when the socket is offline or room joining fails **before** emission — never after Socket.IO emission.

---

## 6. Repository Folder Structures (Verified Against GitHub `main`)

### Workspace Root (`AI_Chat_Bot`)
```text
AI_Chat_Bot/
├── backend/                     # Published to TechBot-Backend (main) -> Render
├── docs/
│   ├── screenshots/             # 15 application screenshots (01–15)
│   └── PROJECT_DOCUMENTATION.md
├── frontend/                    # Published to TechBot-Frontend (main) -> Vercel
├── .gitignore
├── ARCHITECTURE.md
└── README.md
```

### Frontend (`https://github.com/ShraddhaThitte28/TechBot-Frontend`)
```text
TechBot-Frontend/
├── public/
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
├── src/
│   ├── app/
│   │   ├── admin/
│   │   │   └── page.tsx
│   │   ├── chat/
│   │   │   └── page.tsx
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── register/
│   │   │   └── page.tsx
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── AuthModal.tsx
│   │   ├── ChatInput.tsx
│   │   ├── Icons.tsx
│   │   ├── MessageBubble.tsx
│   │   ├── SettingsModal.tsx
│   │   ├── Sidebar.tsx
│   │   └── WelcomeScreen.tsx
│   ├── lib/
│   │   ├── api.ts
│   │   ├── socket.ts
│   │   ├── theme.ts
│   │   └── transport.ts
│   └── types/
│       └── index.ts
├── tests/
│   ├── transport.test.ts
│   └── ts-resolver.mjs
├── .gitignore
├── AGENTS.md
├── README.md
├── eslint.config.mjs
├── next.config.ts
├── package-lock.json
├── package.json
└── tsconfig.json
```

### Backend (`https://github.com/ShraddhaThitte28/TechBot-Backend`)
```text
TechBot-Backend/
├── app/
│   ├── middleware/
│   │   ├── __init__.py
│   │   └── auth_middleware.py
│   ├── models/
│   │   ├── __init__.py
│   │   ├── conversation_model.py
│   │   ├── db_init.py
│   │   ├── message_model.py
│   │   └── user_model.py
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── admin_routes.py
│   │   ├── auth_routes.py
│   │   ├── chat_routes.py
│   │   ├── conversation_routes.py
│   │   ├── health_routes.py
│   │   └── preferences_routes.py
│   ├── services/
│   │   ├── __init__.py
│   │   ├── ai_service.py
│   │   ├── cache_service.py
│   │   └── prompts.py
│   ├── __init__.py
│   ├── config.py
│   ├── extensions.py
│   └── socket_events.py
├── tests/
│   ├── test_day2.py
│   ├── test_day3.py
│   ├── test_day5.py
│   ├── test_day6.py
│   ├── test_day7.py
│   ├── test_day8.py
│   ├── test_day9.py
│   ├── test_day10.py
│   └── test_day11.py
├── .env.example
├── .gitignore
├── README.md
├── requirements.txt
└── run.py
```

### Alignment with Mentor's Proposed Architecture
- **Frontend:** Next.js 16 App Router places routes in `src/app/` (equivalent to `pages/`), static assets in `public/`, UI components in `src/components/`, global styling in `src/app/globals.css` (instead of `styles/`), client API/Socket/transport/theme modules in `src/lib/` (consolidating `services/` and `utils/`), and shared interfaces in `src/types/index.ts`.
- **Backend:** Flask Blueprints in `app/routes/` handle routing and controller logic together (instead of a separate `controllers/` folder), paired with `app/models/`, `app/middleware/`, `app/services/`, and `app/config.py` (instead of a `config/` folder).

---

## 7. Frontend UI & Security Architecture
- **Markdown Rendering (`frontend/src/components/MessageBubble.tsx`):** Zero-dependency React Markdown renderer (no `dangerouslySetInnerHTML`) for assistant messages supporting headings, bold/italic, inline code, fenced code blocks with Copy button, responsive tables, lists, horizontal rules, and unescaped punctuation, while preserving plain-text rendering for user messages.
- **Authentication Controls (`/login`, `/register`, `AuthModal.tsx`):** Independent show/hide password toggles across Sign In Password, Register Password, and Confirm Password, with client-side mismatch validation (`"Passwords do not match."`) that never transmits `confirmPassword` to the backend.
- **Defense in Depth:** Strict `CORS_ORIGINS`, HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Cache-Control: no-store`), 1 MB request payload limit (`HTTP 413`), `Flask-Limiter`, bounded LRU+TTL `ResponseCache`, and compensating MongoDB rollback on partial chat persistence failures.
