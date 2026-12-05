# TechBot Frontend

The frontend web application for **TechBot – AI Multi-Assistant Chatbot**, featuring two specialized AI assistants:
- **Technical Assistant** — Supports programming, computer science concepts, DSA, databases, and technical interview preparation.
- **English Learning Assistant** — Supports English grammar, vocabulary, sentence correction, pronunciation explanations, and communication practice.

The application provides real-time messaging via Socket.IO with safe HTTP fallback, JWT authentication with enhanced registration/login password controls, conversation history and management, personalization settings, response ratings/feedback, and a role-protected admin analytics dashboard.

---

## Live Application & Repositories

| Resource | URL |
| :--- | :--- |
| **Live Frontend (Vercel)** | https://tech-bot-frontend.vercel.app |
| **Live Backend (Render)** | https://techbot-backend-d5fd.onrender.com |
| **Frontend GitHub Repository** | https://github.com/ShraddhaThitte28/TechBot-Frontend |
| **Backend GitHub Repository** | https://github.com/ShraddhaThitte28/TechBot-Backend |

---

## Technology Stack

| Technology | Version | Purpose |
| :--- | :--- | :--- |
| Next.js | `16.4.6` | Frontend framework & App Router (Turbopack) |
| React | `19.3.0` | Component-based UI |
| TypeScript | `5.x` | Static type safety |
| Tailwind CSS | `4.3.3` | Responsive styling & dark mode |
| `socket.io-client` | `^4.8.4` | Real-time bidirectional messaging |
| ESLint | `9.x` | Code quality & static linting |

---

## Main Features

- **Enhanced Authentication UI (`/login`, `/register`):**
  - Registration includes a **Confirm Password** field, **independent show/hide password toggles** for Password and Confirm Password, and live + submit-blocking **password-match validation** (`"Passwords do not match."`). `Confirm Password` is validated client-side only and is **never sent to the backend or stored in MongoDB**.
  - Login includes an accessible **show/hide password toggle** with the password **hidden by default**.
  - JWT-based authenticated API communication and session persistence.
- **Dual Specialized Assistants:** Technical Assistant and English Learning Assistant with starter prompts and persona switching.
- **Real-Time Socket.IO Messaging & Safe Fallback:** Single-transport contract (`executeMessageSend`) with room-join acknowledgements and automatic HTTP fallback only before Socket.IO emission.
- **Conversation Management:** Create, list, filter, switch, inline rename, and inline delete with confirmation (Rename/Delete visible on mobile touchscreens and desktop hover/keyboard focus).
- **Personalization & Engagement:** Light, Dark, and System theme modes (hydration-safe), custom assistant display names, chat tone categories (`general`, `casual`, `professional`, `creative`), and assistant response ratings (`up`/`down`) with optional text feedback.
- **Admin Dashboard (`/admin`):** Role-based analytics UI (normal users receive an HTTP `403` access-denied view; `Admin` header link is shown only for database-verified admins).
- **Responsive Design & Performance:** Mobile (`375px`), tablet (`768px`), and desktop (`1280px`) layouts with `h-[100dvh]`, `React.memo` message rendering, `next/dynamic` modal code-splitting, and `display: "swap"` fonts.

---

## Frontend Project Structure

Implemented with Next.js 16 App Router under `src/`:

```text
frontend/
├── public/
├── src/
│   ├── app/
│   │   ├── page.tsx
│   │   ├── login/
│   │   ├── register/
│   │   ├── chat/
│   │   ├── admin/
│   │   ├── layout.tsx
│   │   └── globals.css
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
│   │   ├── transport.ts
│   │   └── theme.ts
│   └── types/
│       └── index.ts
├── tests/
│   ├── transport.test.ts
│   └── ts-resolver.mjs
├── package.json
├── tsconfig.json
├── next.config.ts
├── eslint.config.mjs
└── .gitignore
```

---

## Backend Integration

### REST API Integration (`src/lib/api.ts`)
Communicates with the Flask backend using `Authorization: Bearer <token>` headers for registration, login, session restore (`/api/auth/me`), conversations (create, list, detail, rename, category, delete), chat messages, message ratings/feedback, user preferences, and admin analytics.

### Real-Time Communication (`src/lib/socket.ts`, `src/lib/transport.ts`)
Uses `socket.io-client` for JWT-authenticated connections, joining/leaving conversation rooms (`join_conversation`, `leave_conversation`), emitting `send_message` with acknowledgements, receiving `new_message` / `error` events, and safe HTTP fallback via `executeMessageSend` when Socket.IO is offline or room join fails before emission.

---

## Local Installation & Development

### Prerequisites
- Node.js 20+ (verified on `24.11.0`) and npm
- TechBot Flask backend running locally (`http://localhost:5000`) with MongoDB configured

### Setup Steps
```bash
git clone https://github.com/ShraddhaThitte28/TechBot-Frontend.git
cd TechBot-Frontend
npm install
```

Create `.env.local` in the frontend root:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```
*(If omitted, both `api.ts` and `socket.ts` default to `http://localhost:5000` and automatically trim whitespace and trailing slashes. Never place backend secrets, MongoDB credentials, JWT secrets, or AI keys in `NEXT_PUBLIC_*` variables.)*

Start the development server:
```bash
npm run dev
```
Open `http://localhost:3000`.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Create optimized production build |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run test:transport` | Run Socket.IO / HTTP fallback transport contract tests |

---

## Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_API_URL` | Yes (Production) | Base URL of the deployed Flask backend (e.g. `https://techbot-backend-d5fd.onrender.com`, no trailing slash). Used for both HTTP API and Socket.IO. |

---

## Deployment to Vercel (Hobby Free Plan)

1. Sign in to [Vercel](https://vercel.com) and import **`ShraddhaThitte28/TechBot-Frontend`** (`main` branch).
2. Use the standard Next.js settings:
   - **Framework Preset:** `Next.js`
   - **Root Directory:** `./`
   - **Install Command:** `npm install`
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`
3. Add environment variable `NEXT_PUBLIC_API_URL=https://techbot-backend-d5fd.onrender.com` (Production, Preview, Development).
4. Click **Deploy** and verify the backend's `CORS_ORIGINS` includes `https://tech-bot-frontend.vercel.app`.

---

## Testing & Production Verification

### Automated & Local Browser QA
| Check | Result |
| :--- | :--- |
| Transport contract tests (`npm run test:transport`) | **4/4 passed** |
| ESLint (`npm run lint`) | **0 errors, 0 warnings** |
| TypeScript (`tsc --noEmit`) | **0 errors** |
| Next.js production build (`npm run build`) | **Succeeded** (`8/8` static pages) |
| Local Playwright Chrome & Edge QA (`1280px`, `768px`, `375px`) | **64/64 passed** (`pageErrors=0`) |
| Auth UI live browser QA (Confirm Password & independent show/hide) | **9/9 passed** |

### Live Production Verification (`https://tech-bot-frontend.vercel.app`)
- **18/18 checks passed**, **0 CORS errors**, **0 browser page/hydration errors**.
- Verified landing page, invalid login, registration, JWT reload persistence, Socket.IO connection to Render, conversation create/rename/delete/history, assistant switching, theme & settings persistence in Atlas, admin `403` RBAC for normal users, `375px` mobile responsiveness, and logout/re-login.

### Current AI Integration Limitation
Production `AI_API_KEY` (Groq) is pending configuration on Render due to Groq Console OAuth sign-in issues. Real AI-generated responses have therefore not yet been verified in production; graceful HTTP `503` error handling, message preservation, and retry UX have been verified.
