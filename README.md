# Ledger: Mini Accounting & Voucher System (web app)

The React app for Ledger: a company with several branches records sales, purchases,
receipts, payments, journals, credit notes and debit notes, and every posted voucher writes
double-entry ledger rows. The API, with the main README, PLAN.md, PROMPTS.md, AI-REVIEW.md,
the AI rules file and the Postman collection, is in
**[ledger-be](https://github.com/MNihal7961/ledger-be)**.

## Live

- App: https://ledger-fe-delta.vercel.app
- API: https://ledger-be-p9dj.onrender.com/api (Swagger at `/api-docs`). It runs on Render's
  free plan: **the first request after a quiet spell can take 30–60 seconds**.
- Test logins for each role: see the [ledger-be README](https://github.com/MNihal7961/ledger-be#test-logins).

## Run it locally

Start the API first (see ledger-be), then:

```bash
git clone https://github.com/MNihal7961/ledger-fe.git && cd ledger-fe
npm install
cp .env.example .env   # VITE_API_BASE_URL=http://localhost:4000/api
npm run dev            # http://localhost:5173
```

## Scripts

| Script            | What it does                                        |
| ----------------- | --------------------------------------------------- |
| `npm run dev`     | Vite dev server                                     |
| `npm run build`   | Type-check, then build to `dist/`                   |
| `npm run lint`    | ESLint                                              |
| `npm test`        | Unit tests (Node's built-in test runner): 156 tests |
| `npm run preview` | Serve the production build                          |

## Stack, and why

| Library          | Why                                                                               | Instead, I could use                     |
| ---------------- | --------------------------------------------------------------------------------- | ---------------------------------------- |
| React 19 + Vite  | Fast dev server and build; the brief's stack                                      | Next.js, if server rendering were needed |
| TypeScript       | The API's shapes are typed end to end                                             | Plain JS with JSDoc                      |
| antd 6           | Forms, tables, drawers, date pickers for a data-heavy accounting UI               | MUI, or Tailwind + headless components   |
| TanStack Query 5 | Server state: caching, refetch after a mutation, loading and error states         | Redux Toolkit Query                      |
| axios            | One client with interceptors: access token, `X-Branch-Id`, silent refresh, toasts | `fetch` with a small wrapper             |
| react-router 8   | Routes, and list filters kept in the URL                                          | TanStack Router                          |
| recharts         | Dashboard charts                                                                  | Chart.js, ECharts                        |
| SCSS             | One stylesheet per component, flat class names                                    | CSS modules, Tailwind                    |
| react-toastify   | Success and error messages from the API                                           | antd `message`                           |

## How it works

- **Auth.** The access token is kept in memory only (`services/api/tokenStore.ts`); the
  refresh token is an httpOnly cookie set by the API. On a 401 the client refreshes once and
  retries. When the session has expired, the user logs in again and returns to the same page.
- **Branch.** The branch switcher sits at the top of the sidebar and shows the company, branch,
  your role there, and a read-only badge for view-only roles. The chosen branch is sent with
  every request as `X-Branch-Id`, and remembered per user.
- **Permissions.** The menu, buttons and routes are built from the permissions the API returns
  for the current branch, the same keys the API checks.
- **Money.** Amounts are strings from the API and are added, multiplied and rounded with
  BigInt helpers (`utils/voucherMath.ts`), never floats. The voucher form's live totals use
  the same maths as the server, and the server recalculates on save.
- **Voucher form.** An editable line grid with live totals, the next-number preview, the ledger
  rows it will post (Dr / Cr, amounts right-aligned), and a "Discard changes?" prompt when you
  close it with unsaved edits. Ctrl/Cmd+K opens the command palette anywhere in the app.
- **Lists.** Server-side pagination, a 300 ms debounced search, filters kept in the URL, and
  loading, empty and error states.

## Project structure

```
src/
├── components/   # shared UI: form modal, list panel, row actions, loaders, tags;
│                 # auth guards (ProtectedRoute, RequirePermission); voucher and report parts
├── config/       # voucher types, permission labels
├── context/      # auth and branch providers
├── hooks/api/    # TanStack Query hooks, one file per API module
├── interface/    # TypeScript types for API requests and responses
├── layouts/      # app shell: sidebar, branch switcher, header, command palette
├── pages/        # one folder per module: Home (dashboard), Vouchers, Masters, Ledgers,
│                 # Reports, Audit, Users, Roles, Companies, FinancialYears, Profile, Login
├── routes/       # route table and paths
├── services/     # API client (axios) and one service class per API module
├── styles/       # SCSS variables, mixins, breakpoints
├── theme/        # antd theme
└── utils/        # money maths, formatting, list and report helpers (with tests)
```

## Tests

`npm test` runs 156 unit tests for the money maths (including the brief's worked example),
the voucher form, allocations, ledger and report helpers, list filters and the audit view.
The money and voucher maths were written test-first. The API's own tests (numbering, ledger
balance, edit / cancel, branch isolation, roles, audit, statements) are in ledger-be.

## Module guides

Plain-language notes on each module, written for the demo video:
[overview](docs/modules/00-overview.md), [dashboard](docs/modules/01-dashboard.md),
[vouchers](docs/modules/02-vouchers.md), [masters](docs/modules/03-masters.md),
[reports](docs/modules/04-reports.md), [audit trail](docs/modules/05-audit-trail.md),
[administration](docs/modules/06-administration.md), [profile](docs/modules/07-profile.md).

## Deployment

Vercel, from this repo, framework preset Vite, with the environment variable
`VITE_API_BASE_URL=https://ledger-be-p9dj.onrender.com/api`. `vercel.json` rewrites every path
to `index.html` so deep links and refreshes work. The full deployment steps are in the
[ledger-be README](https://github.com/MNihal7961/ledger-be#deployment).
