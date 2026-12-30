# Home Finance App — Project Plan

> A simple, transparent, spending-only family expense tracker inspired by [Realbyte Money Manager](https://www.realbyteapps.com/), built as an installable mobile-first Progressive Web App (PWA) that also works cleanly on desktop via a shareable link.

---

## 1. Core Concept & Scope

- **Audience:** Multi-household family expense tracker — anyone can sign in with Google, create a household group, and invite their family members (scales cleanly from our own family to others).
- **WhatsApp-Group-Style Roles:** The creator of a household is an **Admin** by default. Admins can invite and remove members, and promote joined members to **Admin** (or demote them).
- **Spending-only:** Track expenses only — no IOUs, debt splitting, income tracking, or account transfers in v1.
- **100% Transparent Within a Household:** Every member of a household can see every expense logged in that household. No "Personal vs. Shared" visibility toggles — if someone wants to keep an expense personal, they simply don't log it in the app.
- **Goal:** Logging an expense should take under 5 seconds.

---

## 2. Layout & UX (Inspired by Realbyte Money Manager)

### Responsive Navigation
- **Mobile:** Bottom navigation bar (`Trans.`, `Stats`, `Settings`) + floating **`+`** button.
- **Desktop:** Left sidebar with the same 3 sections + wider dashboard layout.

### Top Bar (Transactions View)
- Household switcher (when a user belongs to multiple households) + option to create a new household.
- Month switcher: `< Dec 2026 >`
- Summary strip showing **Total Spent** for the selected month.

### Screens & Views

1. **Transactions (`Trans.`)** — with 3 Realbyte-style view tabs:
   - **Daily:** Chronological list grouped by date, with a daily subtotal in each date header. Each row shows category/subcategory, optional note, who paid, and amount. Tap to edit or delete.
   - **Calendar:** Classic monthly calendar grid showing the total spent on each day inside the date cell. Tap a date to inspect or add expenses for that day.
   - **Monthly:** Year overview showing month-by-month total spending with visual comparison bars.

2. **Stats**
   - Donut/pie chart of spending by **Category** for the selected month.
   - Ranked category breakdown; tap any category to drill down into **Subcategories**.
   - **By Family Member** spending breakdown.

3. **Add / Edit Expense (Quick Entry Sheet / Modal)**
   - **Date** (defaults to today or the selected calendar date)
   - **Amount** (large numeric input / keypad)
   - **Category → Subcategory** (fast two-step tap grid; subcategory is optional)
   - **Paid by** (family member chips, defaults to current user)
   - **Note** (optional short description)

4. **Settings**
   - **Household & Members:** Create/rename household, view members with role badges (`Admin` / `Member`), and leave household. **Admin-only actions:** invite family members by email, remove members, and promote/demote joined members as Admin.
   - **Categories & Subcategories:** Create, edit, reorder, pick icon/color, and delete both levels (scoped per household). Safe-delete warning if existing expenses reference a category/subcategory.
   - **Export:** Simple CSV export (nice-to-have).

---

## 3. Custom Categories & Subcategories

Strictly two levels (Category → Subcategory), fully editable by users inside Settings.

Example defaults (can be edited or removed):
- **Food:** `Groceries`, `Dining Out`, `Snacks`
- **Home:** `Rent`, `Electricity`, `Water`, `Internet`, `Maintenance`
- **Transport:** `Fuel`, `Cab / Auto`, `Public Transit`
- **Health:** `Medicine`, `Doctor`, `Fitness`
- **Shopping:** `Clothing`, `Household Items`, `Other`

---

## 4. Data Model (6 Tables)

```mermaid
erDiagram
    HOUSEHOLDS ||--o{ HOUSEHOLD_MEMBERS : has
    HOUSEHOLDS ||--o{ INVITES : issues
    HOUSEHOLDS ||--o{ CATEGORIES : defines
    HOUSEHOLDS ||--o{ EXPENSES : tracks
    HOUSEHOLD_MEMBERS ||--o{ EXPENSES : logs
    CATEGORIES ||--o{ SUBCATEGORIES : contains
    CATEGORIES ||--o{ EXPENSES : classifies
    SUBCATEGORIES ||--o{ EXPENSES : details

    HOUSEHOLDS {
        uuid id
        string name
        string currency
        uuid created_by
        timestamp created_at
    }
    HOUSEHOLD_MEMBERS {
        uuid id
        uuid household_id
        uuid user_id
        string display_name
        string email
        string color
        string role
        timestamp joined_at
    }
    INVITES {
        uuid id
        uuid household_id
        string email
        uuid invited_by
        string status
        timestamp created_at
    }
    CATEGORIES {
        uuid id
        uuid household_id
        string name
        string icon
        string color
        int sort_order
    }
    SUBCATEGORIES {
        uuid id
        uuid category_id
        string name
        int sort_order
    }
    EXPENSES {
        uuid id
        uuid household_id
        numeric amount
        uuid category_id
        uuid subcategory_id
        uuid member_id
        string note
        date spent_at
        timestamp created_at
    }
```

*(Note: `user_id`, `created_by`, and `invited_by` reference Supabase's built-in `auth.users` table. Keeping `categories` and `subcategories` as separate tables keeps the hierarchy cleanly limited to 2 levels.)*

### Role & Permission Rules (WhatsApp-Group Style)
- **Creating a household:** The creator is automatically added to `HOUSEHOLD_MEMBERS` with `role = 'admin'`, and default categories/subcategories are seeded for that household.
- **Admin actions (`role = 'admin'`):**
  - Invite new members by email (creates a `pending` row in `INVITES`).
  - Remove members from the household.
  - Promote any joined `member` to `admin`, or demote an `admin` back to `member`.
  - Rename household or manage household settings.
- **Guardrail:** The last remaining `admin` in a household cannot be removed or demoted until another member is promoted.
- **Member actions (`role = 'member'`):** View all household expenses, add/edit/delete expenses, view member list, and leave the household.
- **Accepted invite flow:** When an invited user signs in with Google using the invited email, their `INVITES` row flips to `accepted` and they are added to `HOUSEHOLD_MEMBERS` with `role = 'member'`.
- **Enforcement:** All permissions and household isolation are enforced in Postgres via **Supabase Row Level Security (RLS)** scoped by `household_id`.

---

## 5. Tech Stack & Hosting (\$0/month)

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + TypeScript | Lightweight SPA, fast dev experience |
| **Styling** | Tailwind CSS | Mobile-first responsive design |
| **PWA** | `vite-plugin-pwa` | Web manifest, app icons, standalone home-screen install (Android & iOS) |
| **Database & Sync** | Supabase (free tier) | Postgres DB + real-time sync across phone and desktop |
| **Hosting** | Cloudflare Pages (free tier) | Automatic HTTPS (required for PWA), zero extra domain cost |

### Domain Plan
- Reuse existing Cloudflare domain **`inifarm.stream`** via a subdomain — no extra domain purchase needed.
- Example subdomain options: `home.inifarm.stream`, `money.inifarm.stream`, or `expenses.inifarm.stream`.
- Completely isolated from the existing app on `inifarm.stream` (separate DNS record, separate deployment, separate PWA install).
- With Cloudflare Pages, adding the subdomain under **Custom Domains** auto-creates the DNS record and SSL certificate.

### Authentication, Invites & Security
- **Google Sign-In:** Supabase Auth with Google OAuth (free tier, no passwords to manage). Uses a free Google Cloud OAuth Client ID.
- **Email Invites:** Admins add a family member's email in **Settings → Household & Members**, creating a `pending` record in `INVITES`.
  - **Option A (automated email):** Send invite emails via a **Supabase Edge Function** + **Resend** (free tier: 3,000 emails/month, verified against `inifarm.stream`).
  - **Option B (zero-setup v1):** Store the pending invite and provide a one-tap **Copy invite link** / `mailto:` button; access is still strictly gated by the invited Google email.
- **Data Isolation:** Supabase Row Level Security (RLS) ensures users can only read/write data for households they belong to, and only `admin`s can invite, remove, or change roles.

---

## 6. Phased Roadmap

- **Phase 1 — UI & Installable PWA (Local Storage)**
  - Scaffold React + Vite + TypeScript + Tailwind + `vite-plugin-pwa`.
  - Build `Trans.` (Daily / Calendar / Monthly), `Stats`, `Settings`, Household switcher, and Quick Entry sheet.
  - Use a clean local storage layer with sample households, members (with `admin` / `member` roles), invites, and expenses so the full experience can be tested right away.
- **Phase 2 — Cloud Sync, Google Auth & Invites**
  - Create the 6 Supabase tables and Row Level Security (RLS) policies for household isolation and admin-only actions.
  - Wire up Google Sign-In via Supabase Auth, swap the storage layer from local storage to Supabase, and enable real-time updates.
  - Implement email invites (auto-accept on Google login) and admin promote/demote/remove flows.
- **Phase 3 — Deploy**
  - Deploy to Cloudflare Pages and attach the chosen subdomain under `inifarm.stream`.
  - Install as a PWA on family members' phones via *"Add to Home Screen"*.

### Parked Ideas for Later (v2)
- Monthly budget targets per category
- Receipt photo attachment / OCR
- Shared savings goals
- Recurring bill reminders (rent, Wi-Fi, subscriptions)
- Bank SMS / CSV import

---

## 7. Open Decisions to Confirm Before Building

- [x] **App name** — `Home Expenses` (default, easy to rename anytime)
- [x] **Subdomain** — `expenses.inifarm.stream`
- [x] **Default currency** — INR `₹` (stored per household)
- [x] **Invite email delivery** — copyable invite link / `mailto:` in v1 (zero setup)
- [x] **Category edit permissions** — any household member can create/edit categories
