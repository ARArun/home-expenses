# Phase 2 Plan — Supabase Cloud Sync, Google Sign-In & RLS

> Self-contained handoff plan for wiring up **Supabase** (Postgres + Google OAuth + Row Level Security + Realtime) to the completed **Phase 1** app.

---

## 1. Current State (Phase 1 Completed)

- **Stack:** React 18 + Vite 6 + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` + `lucide-react` + `recharts`.
- **Confirmed decisions:**
  - App name: `Home Expenses`
  - Production subdomain: `expenses.inifarm.stream` (Cloudflare Pages, Phase 3)
  - Default currency: INR `₹` (stored per household)
  - Invite delivery (v1): `mailto:` + copyable invite link (zero setup)
  - Category editing: **any household member** can create, edit, and delete categories/subcategories
- **Key files already in repo:**
  - `PLAN.md` — full project plan
  - `src/types.ts` — mirrors the 6-table Supabase schema (`Household`, `HouseholdMember`, `Invite`, `Category`, `Subcategory`, `Expense`)
  - `src/lib/storage.ts` — local storage layer to be replaced/backed by Supabase
  - `src/App.tsx` — main app state, household switcher, and CRUD handlers
  - `src/components/HouseholdSwitcher.tsx` — switch/create household UI
  - `src/components/TransactionsView.tsx` — Daily / Calendar / Monthly views
  - `src/components/StatsView.tsx` — Donut chart, category→subcategory drilldown, member breakdown
  - `src/components/QuickEntryModal.tsx` — Add/Edit/Delete expense sheet
  - `src/components/SettingsView.tsx` — Admin controls, `mailto:` / copy-link invites, category CRUD, CSV export
- **Build status:** `npm run build` (`tsc -b && vite build`) passes cleanly and generates `dist/sw.js` and `dist/manifest.webmanifest`.

---

## 2. User Setup Checklist (Browser Steps)

1. **Create Supabase project (free tier):**
   - Sign in at https://supabase.com → **New project**
   - Pick a region close to India (e.g., **South Asia / Mumbai**)
   - Save the database password somewhere safe
2. **Copy API keys into `.env.local`** (never commit this file — it is already in `.gitignore`):
   - In Supabase Dashboard → **Project Settings → API**:
     ```env
     VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
     VITE_SUPABASE_ANON_KEY=<your-anon-or-publishable-key>
     ```
   - *(Never put the `service_role` key in the frontend or `.env.local`.)*
3. **Create Google Cloud OAuth Client ID (free):**
   - Google Cloud Console → create/pick a project → **APIs & Services → OAuth consent screen** (External, add family emails as test users if staying in testing mode, or publish)
   - **Credentials → Create Credentials → OAuth client ID → Web application**
   - Add **Authorized redirect URI**:
     ```
     https://<your-project-ref>.supabase.co/auth/v1/callback
     ```
   - Copy the **Client ID** and **Client Secret**
4. **Enable Google Provider in Supabase:**
   - Supabase Dashboard → **Authentication → Providers → Google** → Enable → paste Client ID & Client Secret → Save
   - **Authentication → URL Configuration**:
     - Site URL: `http://localhost:5173` (update to `https://expenses.inifarm.stream` in Phase 3)
     - Redirect URLs:
       - `http://localhost:5173`
       - `https://expenses.inifarm.stream`
5. **Run database schema SQL:**
   - Once `supabase/schema.sql` is created, paste its contents into Supabase Dashboard → **SQL Editor → New query → Run**.

---

## 3. Database Schema (6 Tables)

All tables live in `public` schema. `user_id`, `created_by`, and `invited_by` reference `auth.users(id)`.

1. **`households`**
   - `id uuid primary key default gen_random_uuid()`
   - `name text not null`
   - `currency text not null default '₹'`
   - `created_by uuid not null references auth.users(id)`
   - `created_at timestamptz not null default now()`
2. **`household_members`**
   - `id uuid primary key default gen_random_uuid()`
   - `household_id uuid not null references households(id) on delete cascade`
   - `user_id uuid not null references auth.users(id) on delete cascade`
   - `display_name text not null`
   - `email text not null`
   - `color text not null default '#0ea5e9'`
   - `role text not null check (role in ('admin', 'member')) default 'member'`
   - `joined_at timestamptz not null default now()`
   - `unique (household_id, user_id)`
3. **`invites`**
   - `id uuid primary key default gen_random_uuid()`
   - `household_id uuid not null references households(id) on delete cascade`
   - `email text not null` (stored lowercase)
   - `invited_by uuid not null references auth.users(id)`
   - `status text not null check (status in ('pending', 'accepted', 'revoked')) default 'pending'`
   - `created_at timestamptz not null default now()`
4. **`categories`**
   - `id uuid primary key default gen_random_uuid()`
   - `household_id uuid not null references households(id) on delete cascade`
   - `name text not null`
   - `icon text not null default 'receipt'`
   - `color text not null default '#64748b'`
   - `sort_order int not null default 0`
5. **`subcategories`**
   - `id uuid primary key default gen_random_uuid()`
   - `category_id uuid not null references categories(id) on delete cascade`
   - `name text not null`
   - `sort_order int not null default 0`
6. **`expenses`**
   - `id uuid primary key default gen_random_uuid()`
   - `household_id uuid not null references households(id) on delete cascade`
   - `amount numeric(12, 2) not null check (amount > 0)`
   - `category_id uuid references categories(id) on delete set null`
   - `subcategory_id uuid references subcategories(id) on delete set null`
   - `member_id uuid references household_members(id) on delete set null`
   - `note text not null default ''`
   - `spent_at date not null`
   - `created_at timestamptz not null default now()`

*(Notice `on delete set null` on `category_id`, `subcategory_id`, and `member_id` so historical expenses stay intact if a category or member is deleted.)*

---

## 4. Security, RLS & Helper Functions

Use `SECURITY DEFINER` SQL helper functions to avoid recursive RLS policy errors:

- `is_household_member(hid uuid) -> boolean`: true if `auth.uid()` is in `household_members` for `hid`.
- `is_household_admin(hid uuid) -> boolean`: true if `auth.uid()` is in `household_members` for `hid` with `role = 'admin'`.

### RLS Policy Matrix
| Table | SELECT | INSERT | UPDATE | DELETE |
| :--- | :--- | :--- | :--- | :--- |
| `households` | members | authenticated users | admins | admins |
| `household_members` | members | via RPC / trigger | admins (guard: last admin) | admins OR self-leave (guard: last admin) |
| `invites` | admins (or invited email) | admins | admins | admins |
| `categories` | members | **any member** | **any member** | **any member** |
| `subcategories` | members | **any member** | **any member** | **any member** |
| `expenses` | members | members | members | members |

### Key SQL Functions / Triggers
1. **`create_household_with_defaults(p_name text, p_currency text default '₹')`** (RPC):
   - Inserts into `households`
   - Inserts creator into `household_members` with `role = 'admin'` (reading name/email from `auth.users`)
   - Seeds the 5 default categories (`Food`, `Home`, `Transport`, `Health`, `Shopping`) and their subcategories
2. **`accept_pending_invites()`** (RPC called after login, and/or trigger):
   - Finds all `invites` where `lower(email) = lower(auth.jwt()->>'email')` and `status = 'pending'`
   - Adds the user to `household_members` with `role = 'member'` (using `on conflict do nothing`)
   - Updates `invites.status = 'accepted'`
3. **Last-admin guardrail trigger** on `household_members`:
   - Before `UPDATE` (demoting `admin` → `member`) or `DELETE` on an `admin` row, raise an exception if no other `admin` remains in that household.

---

## 5. App Code Changes (Agent Steps in Next Session)

1. **Install client:** `npm install @supabase/supabase-js`
2. **Create `supabase/schema.sql`** with tables, helper functions, RLS policies, triggers, and Realtime publication setup.
3. **Create `src/lib/supabase.ts`** reading `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. **Create `src/lib/db.ts`** (async CRUD repository mirroring `src/lib/storage.ts`):
   - Fetch user households, members, invites, categories, subcategories, expenses
   - Mutations: `createHousehold`, `renameHousehold`, `inviteEmail`, `revokeInvite`, `setMemberRole`, `removeMember`, `leaveHousehold`, category/subcategory CRUD, expense CRUD
5. **Create `src/components/AuthScreen.tsx`** — clean mobile-first **"Sign in with Google"** screen.
6. **Update `src/App.tsx`**:
   - Listen to `supabase.auth.onAuthStateChange`
   - On login, call `accept_pending_invites()` RPC
   - If the user has 0 households after login, show a simple **"Create your first household"** screen (or explain they haven't been invited yet)
   - Subscribe to Supabase Realtime channels for `expenses`, `categories`, `subcategories`, `household_members`, and `invites` scoped to `active_household_id`
   - Keep `localStorage` only for remembering the last-selected `active_household_id`
7. **Update `SettingsView.tsx`**:
   - Add a **Sign out** button + current Google email display
   - Replace `Reset Demo Data` with clean sign-out / account info
   - Keep `mailto:` + copy-link invites (now backed by real `invites` rows)
8. **Verify:** Run `npm run build` (`tsc -b && vite build`) with zero errors.

---

## 6. Verification Checklist (End of Phase 2)

- [ ] Sign in with Google account A → create a household → verify 5 default categories are seeded
- [ ] Log an expense on phone/tab 1 → confirm it appears live on tab 2
- [ ] Admin invites Google account B by email (`mailto:` / copy link)
- [ ] Account B signs in with Google → confirm auto-join as `member`
- [ ] Account B can add expenses and edit categories, **cannot** see admin invite/remove/promote controls (and RLS blocks API writes)
- [ ] Account A promotes Account B to `admin` → confirm Account B now sees admin controls
- [ ] Confirm last remaining `admin` cannot be removed or demoted
- [ ] Confirm a non-invited Google account C cannot see any of Account A's data

---

## 7. Next After Phase 2: Phase 3 — Deploy

- Push repo to GitHub
- Connect to **Cloudflare Pages** (build command: `npm run build`, output dir: `dist`)
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Cloudflare Pages environment variables
- Attach custom domain **`expenses.inifarm.stream`**
- Add `https://expenses.inifarm.stream` to Supabase Auth Redirect URLs and Google OAuth Authorized JavaScript Origins
- Install as PWA on family members' phones via **"Add to Home Screen"**
