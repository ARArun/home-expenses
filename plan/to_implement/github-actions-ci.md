# Plan — GitHub Actions CI & Deployment Gating

> Automatically run `npm test` and `npm run build` on GitHub before changes are merged or deployed to Cloudflare Pages.

---

## 1. Current State

- Automated tests are set up with **Vitest + React Testing Library + in-memory fake Supabase DB** (zero prod DB access).
- Scripts available in `package.json`:
  - `npm test` — runs all 7 test files (19 tests) once
  - `npm run build` — runs `tsc -b && vite build`
- Currently, pushing to `main` triggers Cloudflare Pages directly without running tests first.

---

## 2. Option 1 — PR CI Check *(Recommended First Step, Zero Secrets)*

Keep Cloudflare Pages Git integration enabled, and add `.github/workflows/ci.yml` to verify every Pull Request and push:

```yaml
name: CI

on:
  push:
    branches: [main, dev]
  pull_request:
    branches: [main, dev]

jobs:
  test-and-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
```

### How it protects prod
1. Enable **Branch Protection** on `main` in GitHub (**Settings → Branches → Add rule**):
   - Require a Pull Request before merging
   - Require status check `test-and-build` to pass
2. Work on `dev` / feature branches → open PR to `main` → GitHub runs tests and blocks merging if any test or TypeScript check fails.

---

## 3. Option 2 — Strict Deploy Gate *(Tests Block Deployment Directly)*

If you want GitHub Actions to control the deployment itself (even for direct pushes):

1. Disable automatic Git builds in **Cloudflare Pages → `home-expenses` → Settings → Builds & deployments**.
2. Add these **GitHub Repository Secrets** (**Settings → Secrets and variables → Actions**):
   - `CLOUDFLARE_API_TOKEN` (Pages Edit permission)
   - `CLOUDFLARE_ACCOUNT_ID` (`87b1ca52dc7b972398f5e77a283b9c80`)
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Create `.github/workflows/deploy.yml`:
   - Step 1: `npm ci`
   - Step 2: `npm test` (if this fails, workflow stops here)
   - Step 3: `npm run build` (using `VITE_SUPABASE_*` secrets)
   - Step 4: Deploy `dist/` via `cloudflare/wrangler-action@v3` (`pages deploy dist --project-name=home-expenses`)

---

## 4. Verification Checklist

- [ ] CI workflow runs automatically on PRs and pushes
- [ ] Intentionally breaking a test fails the check and blocks merge/deploy
- [ ] Restoring the test turns the check green and deploys cleanly
- [ ] Build + test run completes in under ~1 minute on GitHub free tier
