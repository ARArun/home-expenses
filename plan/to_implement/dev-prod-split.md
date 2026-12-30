# Plan — Separate Dev & Prod Environments

> Keep development and testing completely isolated from production family data by running separate Supabase projects and Cloudflare Pages environments.

---

## 1. Goal

- **Prod app:** `https://expenses.inifarm.stream` (`main` branch → `home-expenses` Supabase project)
- **Dev app:** `https://dev-expenses.inifarm.stream` or Cloudflare preview URL (`dev` branch → `home-expenses-dev` Supabase project)
- **Local dev:** `http://localhost:5173` points to **`home-expenses-dev`** so `npm run dev` never writes test rows to prod.

---

## 2. Step-by-Step Setup

### A. Create a Dev Supabase Project
1. Supabase Dashboard → Organization **`Home Expenses`** → **New project**:
   - Name: `home-expenses-dev`
   - Region: same region (or **South Asia / Mumbai**)
   - Enable **Data API** and **Enable RLS on new tables automatically**
2. Copy the entire contents of `supabase/schema.sql` into **SQL Editor → New query → Run**.
3. Copy the dev **Project URL** and **anon / publishable key**.

### B. Configure Google OAuth for Dev
1. In **Google Cloud Console → Google Auth Platform → Clients → `Home Expenses Web`**:
   - Add the dev Supabase callback URI to **Authorized redirect URIs**:
     ```
     https://<dev-project-ref>.supabase.co/auth/v1/callback
     ```
   - Add `https://dev-expenses.inifarm.stream` (if using a custom dev subdomain) to **Authorized JavaScript origins**.
2. In **`home-expenses-dev` → Authentication → Sign In / Providers → Google**:
   - Toggle **ON**, paste the same **Client ID** and **Client Secret**, and **Save**.
3. In **`home-expenses-dev` → Authentication → URL Configuration**:
   - Site URL: `http://localhost:5173` (or `https://dev-expenses.inifarm.stream`)
   - Redirect URLs:
     - `http://localhost:5173`
     - `https://dev-expenses.inifarm.stream` (optional)

### C. Update Local Environment Files
- Update `.env.local` (never committed) with **`home-expenses-dev`** credentials:
  ```env
  VITE_SUPABASE_URL=https://<dev-project-ref>.supabase.co
  VITE_SUPABASE_ANON_KEY=<dev-anon-key>
  ```
- Optional: keep `.env.production.local` for rare local prod checks (already ignored by `*.local` in `.gitignore`).

### D. Create the `dev` Git Branch & Cloudflare Pages Split
1. Create and push the `dev` branch:
   ```powershell
   git checkout -b dev
   git push -u origin dev
   ```
2. In **Cloudflare Pages → `home-expenses` → Settings → Environment variables**:
   - **Production (`main`):** keep prod `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`.
   - **Preview (`dev` / PR branches):** add dev `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`.
3. *(Optional)* Attach `dev-expenses.inifarm.stream` as a custom domain or use the automatic Cloudflare preview URL (`dev.home-expenses-dq7.pages.dev`).

---

## 3. Day-to-Day Workflow

1. Make changes on `dev` (or a feature branch off `dev`).
2. Test locally against `home-expenses-dev` (`npm run dev`, `npm test`).
3. Push to `dev` → verify on the preview / dev app URL.
4. Open a Pull Request from `dev` → `main` and merge only when ready.
5. Keep schema changes in `supabase/schema.sql`, always run on **dev** first, then apply to **prod** before merging app changes that depend on them.

---

## 4. Verification Checklist

- [ ] Adding an expense on `localhost:5173` or `dev` does **not** appear on `https://expenses.inifarm.stream`
- [ ] Google Sign-In works independently on both `dev` and `prod`
- [ ] `npm test` continues to pass using the in-memory DB (no network calls)
