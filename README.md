# TechBot Frontend

Web client for **TechBot**, an AI multi-assistant chatbot platform featuring specialized **Technical Assistant** and **English Learning Assistant** personas, real-time Socket.IO messaging with safe HTTP fallback, JWT authentication, conversation management, personalization settings, message ratings, and an admin analytics dashboard.

- **Backend Repository:** https://github.com/ShraddhaThitte28/TechBot-Backend

---

## Tech Stack
- **Framework:** Next.js 16 (App Router, Turbopack)
- **UI & Language:** React 19, TypeScript 5, Tailwind CSS 4
- **Real-Time Client:** `socket.io-client`

---

## Local Installation & Development

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Create a `.env.local` file in the frontend root:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000
   ```
   *(If omitted, the client defaults to `http://localhost:5000`. Trailing slashes are automatically trimmed, and both REST API requests and Socket.IO use this same backend URL.)*
3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

### Available Scripts
- `npm run dev` — Start local Next.js dev server
- `npm run build` — Create optimized production build
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm run test:transport` — Run Socket.IO / HTTP fallback transport contract tests

---

## Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_API_URL` | Yes (Production) | Base URL of the deployed TechBot Flask backend (e.g. `https://<your-render-service>.onrender.com`, no trailing slash). Used for both HTTP API and Socket.IO connections. |

---

## Deploying to Vercel

1. Sign in to [Vercel](https://vercel.com) and click **Add New → Project**.
2. Import the **TechBot-Frontend** GitHub repository (`main` branch).
3. Keep the default Next.js build settings:
   - **Framework Preset:** Next.js
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`
4. Under **Environment Variables**, add `NEXT_PUBLIC_API_URL` set to your deployed Render backend URL.
5. Click **Deploy**.
6. Copy the resulting Vercel production URL and add it to `CORS_ORIGINS` in the Render backend service settings so cross-origin REST and Socket.IO requests are allowed.
