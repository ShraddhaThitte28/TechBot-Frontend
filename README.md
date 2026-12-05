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

### Project Documentation
- **System Architecture Specification:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Full MCA Academic Project Documentation:** [docs/PROJECT_DOCUMENTATION.md](docs/PROJECT_DOCUMENTATION.md)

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

- **Enhanced Authentication UI (`/login`, `/register`, `AuthModal`):**
  - Registration includes **Full Name**, **Email Address**, **Password**, and **Confirm Password**, with **independent show/hide password toggles** and live + submit-blocking **password-match validation** (`"Passwords do not match."`). `Confirm Password` is validated client-side only and is **never sent to the backend or stored in MongoDB**.
  - Both `/login` and the `AuthModal` Sign In form include an independent accessible **show/hide password toggle** with the password **hidden by default**.
  - JWT-based authenticated API communication and session persistence.
- **Dual Specialized Assistants & Rich Markdown Rendering:** Technical Assistant and English Learning Assistant powered by **OpenRouter** through the Flask backend, with starter prompts, persona switching, and a zero-dependency React Markdown renderer in `MessageBubble.tsx` (headings, bold/italic, inline code, fenced code blocks with Copy button, responsive tables, lists, horizontal rules, and unescaped punctuation).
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
├── docs/
│   ├── ARCHITECTURE.md
│   ├── PROJECT_DOCUMENTATION.md
│   └── screenshots/          # 15 verified application screenshots (01–15)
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
| Markdown rendering tests (`MessageBubble`) | **14/14 passed** |
| ESLint (`npm run lint`) | **0 errors, 0 warnings** |
| TypeScript (`tsc --noEmit`) | **0 errors** |
| Next.js production build (`npm run build`) | **Succeeded** (`8/8` static pages) |
| Local Playwright Chrome & Edge QA (`1280px`, `768px`, `375px`) | **64/64 passed** (`pageErrors=0`) |
| Live Chrome AuthModal QA (Sign In, Register, 3 eye toggles, mobile `375px`) | **7/7 passed** |

### Live Production Verification (`https://tech-bot-frontend.vercel.app`)
- Verified landing page, Sign In & Register flows, JWT reload persistence, Socket.IO connection to Render, live **OpenRouter** AI responses for both Technical Assistant and English Learning Assistant, chat history, inline rename/delete, response ratings & feedback, theme & settings persistence in MongoDB Atlas, admin `403` RBAC for normal users, `375px` mobile responsiveness, and `0` CORS errors.

---

## Application Screenshots

### Authentication (Login, Registration & Password Visibility)
![Login Page](docs/screenshots/01_Login_Page.jpg)
![Registration Page](docs/screenshots/02_Registration_Page.png)
![Registration Password Visible and Mismatch Validation](docs/screenshots/09_Registration_password_Visible.png)

### Landing & Assistant Workspaces
![Assistant Selection](docs/screenshots/05_Assistant_Selection.png)
![Technical Assistant Workspace](docs/screenshots/03_Technical_Assistant.png)
![English Learning Assistant Workspace](docs/screenshots/04_English-Learning-Assistant.png)

### Live AI Responses, Chat History & Feedback Ratings
![Technical Assistant Live Response](docs/screenshots/12_Technical_Assistance_Response.jpg)
![English Learning Assistant Live Response](docs/screenshots/13_English_Learning_Assistance_Response.jpg)
![Chat History](docs/screenshots/14_Chat_History.jpg)
![Response Ratings and Feedback](docs/screenshots/15_Feedback.jpg)

### Conversation Management (Rename & Delete)
![Rename Conversation](docs/screenshots/10_Rename_Conversation.png)
![Delete Conversation](docs/screenshots/08_Delete_Conversation.png)

### Personalization Settings & Themes
![Settings Page](docs/screenshots/11_Settings_Page.png)
![Light Theme](docs/screenshots/07_Light_Theme.png)
![Dark Theme](docs/screenshots/06_Dark_Theme.png)
