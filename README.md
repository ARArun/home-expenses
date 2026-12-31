# Home Expenses

A simple, shared family expense tracker built as a Progressive Web App (PWA) with React, TypeScript, Tailwind CSS, and Supabase.

Track daily household spending together, organize expenses by category and subcategory, view spending breakdowns, and switch between multiple households—all synced in real time with Google Sign-In.

## Features

- **Google Sign-In (via Supabase Auth):** Passwordless authentication using Google OAuth.
- **Multi-household support:** Create households, switch between them, and invite family members by email (auto-joined when they sign in with that Google account).
- **Quick expense entry:** Add and edit expenses with date, amount, category, subcategory, and notes via a mobile-friendly modal.
- **Transactions view:** Browse daily, calendar, and monthly spending records.
- **Stats & breakdowns:** Visual spending summaries and charts powered by Recharts.
- **Custom categories & settings:** Manage household members, pending invites, categories, and subcategories.
- **Installable PWA:** Configured with `vite-plugin-pwa` for standalone mobile/desktop installation and auto-updates.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 4
- **Icons & Charts:** `lucide-react`, `recharts`
- **Backend & Auth:** Supabase (`@supabase/supabase-js` with PostgreSQL Row Level Security)
- **PWA:** `vite-plugin-pwa`
- **Testing:** Vitest, Testing Library, jsdom

## Project Structure

```text
├── public/
│   ├── icon.svg          # App icon (vector)
│   ├── logo-120.png      # 120×120 PNG logo for Google OAuth Branding
│   ├── privacy.html      # Public privacy policy page (/privacy.html)
│   └── terms.html        # Public terms of service page (/terms.html)
├── src/
│   ├── components/       # UI views (AuthScreen, Transactions, Stats, Settings, etc.)
│   ├── lib/              # Supabase client, database helpers, formatting, icons
│   ├── test/             # Test setup, fixtures, and fake Supabase client
│   ├── App.tsx           # Root app state, auth listener, household switching
│   ├── main.tsx          # App entry point
│   └── types.ts          # Shared TypeScript types
├── supabase/
│   └── schema.sql        # Database tables, indexes, RLS policies, and RPC functions
├── vite.config.ts        # Vite + Tailwind + PWA configuration
└── vitest.config.ts      # Vitest configuration
```

## Getting Started

### 1. Prerequisites

- Node.js 18+ and npm
- A [Supabase](https://supabase.com) project
- A Google Cloud project with OAuth 2.0 credentials (for Google Sign-In)

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-or-publishable-key>
```

### 4. Set up Supabase

1. Run [supabase/schema.sql](supabase/schema.sql) in your Supabase **SQL Editor** to create tables, indexes, RLS policies, and helper functions.
2. In **Authentication → Providers → Google**, enable Google and paste your Google OAuth **Client ID** and **Client Secret**.
3. In **Authentication → URL Configuration**, add your local URL (e.g. `http://localhost:5173`) and production domain to **Redirect URLs** (and set your production **Site URL**).

### 5. Set up Google OAuth

1. In Google Cloud Console (**Google Auth Platform → Clients**), add your Supabase callback URL to **Authorized redirect URIs**:
   ```text
   https://<your-project-ref>.supabase.co/auth/v1/callback
   ```
2. To allow any Google account to sign in (beyond manually added test users), complete the **Branding** page (using `public/logo-120.png`, `/privacy.html`, and `/terms.html`) and click **Publish app** under **Audience**.

### 6. Run locally

```bash
npm run dev
```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build for production |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the Vitest test suite once |
| `npm run test:watch` | Run Vitest in watch mode |

## Legal & Branding Pages

Static pages in `public/` are served directly at the root when deployed:

- `/privacy.html` — Privacy Policy
- `/terms.html` — Terms of Service
- `/logo-120.png` — `120×120` PNG icon formatted for Google OAuth Branding

## License

Private project.
