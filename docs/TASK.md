# Task: Mini Accounting & Voucher System

Summary of the Aurify Technology MERN Full-Stack Developer assignment (v1.0).
The original PDF is the source of truth; this file is a working checklist.

- **Deadline:** 48 hours from when the assignment was sent. Late submissions are not accepted.
- **Deliver:** live app, GitHub repo, and a YouTube (Unlisted) video.
- **Levels:** **L1** = must do, **L2** = expected (about 2 years of experience), **L3** = bonus. How far you get matters more than a perfect L1. Anything unfinished goes in the README.
- **AI tools are allowed and assessed.** You must be able to explain every line you submit.

## 1. What to build

A web app where a company with several branches records sales, purchases, receipts, payments and journals. Every voucher posts **double-entry** ledger rows, and the app shows **reports**.

| Layer    | Stack                                                                 |
| -------- | --------------------------------------------------------------------- |
| Database | MongoDB **replica set** (needed for transactions)                     |
| Backend  | Node 18+, Express, Mongoose                                           |
| Frontend | React 18+ with Vite; Redux Toolkit or TanStack Query; Tailwind or any UI library |
| Auth     | JWT access + refresh token, bcrypt passwords                          |

## 2. How you work with AI

| Level | Deliverable |
| ----- | ----------- |
| L1 | `PLAN.md`, written **before any code**: modules, data models, API list, order of work |
| L1 | `PROMPTS.md`: main prompts in order (or exported chats), one line each on why |
| L2 | AI rules file (`CLAUDE.md`, `.cursor/rules` or `AGENTS.md`): stack, folder structure, money rules, branch rules, numbering rules, a "never do" list |
| L2 | `AI-REVIEW.md`: at least **5 AI mistakes you caught**: what it wrote, why it was wrong, how you fixed it, which test now protects it |
| L2 | Tests for the risky parts (numbering, ledger balance, edit/cancel), written **before** the code |
| L3 | Reusable prompts or custom commands (e.g. "add a new voucher type"), one of them used twice |

## 3. Masters, users and roles

**Setup and masters**

| Level | Requirement |
| ----- | ----------- |
| L1 | Company with branches; branch switcher in the top bar |
| L1 | Chart of accounts with groups Asset, Liability, Equity, Income, Expense. Seed: Cash, Bank, Customers, Suppliers, Sales, Sales Returns, Purchases, Purchase Returns, VAT Input, VAT Output, Discount Allowed, Round Off, Capital |
| L1 | Parties (customer / supplier) with a credit limit; items with price and VAT %; tax master (5% and 0%) |
| L2 | Masters are **company-wide**; vouchers and ledgers are **branch-wide**. Company and branch always come from the server, never from the request body |
| L2 | Financial year and a **period lock date** (no posting or editing before it) |
| L3 | Multi-currency party (rate = local currency per 1 foreign unit) |

**Users and roles**

| Level | Requirement |
| ----- | ----------- |
| L1 | JWT login, bcrypt passwords. Roles: Admin, Accountant, Clerk, Viewer |
| L2 | Permission = module + action (`voucher.create`, `voucher.post`, `voucher.edit`, `voucher.cancel`, `voucher.delete`, `report.view`), stored in the DB; Admin edits them from a tick grid |
| L2 | Permissions checked on **every API route**; menu and buttons follow the same permissions; a user can have a **different role in each branch** |
| L3 | Maker–checker: nobody approves their own voucher |

## 4. Voucher numbering and transactions

**Numbering**

| Level | Requirement |
| ----- | ----------- |
| L1 | Types: Sales Invoice `SI`, Purchase Invoice `PI`, Receipt `RV`, Payment `PV`, Journal `JV`, Credit Note `CN`, Debit Note `DN` |
| L1 | The **server** assigns the number, e.g. `DXB-SI-2026-00001`. One counter per company + branch + type + financial year |
| L2 | The preview endpoint uses no number; the number is taken only on save |
| L2 | **20 saves at the same moment** give 20 different numbers with **no gaps** |
| L2 | Cancelling a new form uses no number. Edit keeps the number. The client can never send or change a number |
| L3 | Drafts have no number until posted |

The README must include a flow diagram: open form → preview → save → number → voucher + ledger saved → what happens if the save fails.

**Postings.** Every posted voucher must balance (total debit = total credit), or nothing is saved.

| Voucher | Debit | Credit |
| ------- | ----- | ------ |
| Sales Invoice | Customer (total) | Sales (net), VAT Output |
| Purchase Invoice | Purchases (net), VAT Input | Supplier (total) |
| Receipt | Cash / Bank | Customer |
| Payment | Supplier | Cash / Bank |
| Journal | User-entered rows, must balance | |
| Credit Note / Debit Note (L2) | Work these out and explain them in the README | |

L3: one receipt allocated across several invoices (Unpaid / Partly paid / Paid).

**Maths**

- Line amount = qty × rate
- Discount = line amount × discount % ÷ 100
- Net = line amount − discount
- VAT = net × VAT % ÷ 100
- Line total = net + VAT
- Round each line to 2 decimals (**half-up**), then add up the rounded lines. Post any difference to **Round Off**.
- **Never add raw JavaScript floats.** Use integer cents or a decimal library.

**Worked example (must match exactly)**

| Line | Qty × Rate | Discount | Net | VAT 5% | Total |
| ---- | ---------- | -------- | --- | ------ | ----- |
| Item A | 10 × 125.50 = 1,255.00 | 5% = 62.75 | 1,192.25 | 59.61 | 1,251.86 |
| Item B | 3 × 99.99 = 299.97 | 0 | 299.97 | 15.00 | 314.97 |
| **Invoice** | | | **1,492.22** | **74.61** | **1,566.83** |

Posting: Dr Customer 1,566.83 / Cr Sales 1,492.22 / Cr VAT Output 74.61.
After a receipt of 1,000.00, the customer balance is **566.83 Dr**.

## 5. Voucher console and audit trail

**Voucher console**

| Level | Requirement |
| ----- | ----------- |
| L1 | One list of all vouchers (number, date, type, party, amount, status, user) with filters, search and **server-side pagination** |
| L1 | View each voucher with its ledger rows. Status flow: **Draft → Posted → Cancelled** |
| L2 | **Edit** a Posted voucher only with permission and only after the lock date. Old ledger rows replaced in one DB transaction; number stays; version + 1 |
| L2 | **Cancel** reverses the ledger rows, keeps the number, needs a reason. **Delete** works on drafts only |
| L2 | An invoice with a linked receipt cannot be cancelled until the receipt is unlinked |
| L3 | Copy as new draft, print / PDF, bulk post |

**Audit trail**

| Level | Requirement |
| ----- | ----------- |
| L1 | Every create / edit / post / cancel / delete is logged: who, when, branch, action, voucher, IP |
| L2 | Log keeps the record **before** and **after**; UI shows old → new per field |
| L2 | Audit rows can never be edited or deleted. Every voucher has a **History** tab |
| L3 | Audit report with filters and export; logins and failed logins also logged |

## 6. Reports and user interface

**Reports.** Totals are calculated on the server (MongoDB aggregation), not from the visible page. Export to Excel or CSV.

| Level | Report |
| ----- | ------ |
| L1 | Account / party statement: opening balance, rows, running balance, closing balance |
| L1 | Trial Balance: total debit = total credit |
| L2 | Day Book, Profit & Loss, Balance Sheet |
| L2 | All-branches view for Admin: each branch plus a combined total |
| L3 | Party ageing (0–30, 31–60, 61–90, 90+ days) and a VAT report |

**User interface**

| Level | Requirement |
| ----- | ----------- |
| L1 | Login, branch switcher, menu built from permissions, voucher form with an editable line grid and live totals |
| L1 | Errors shown under each field. No double save |
| L2 | Thousand separators while typing and on blur (1,234,567.89); raw values stored |
| L2 | Next-number preview on new vouchers. Dr / Cr shown clearly; amounts right-aligned |
| L2 | Lists: 300 ms search debounce, filters kept in the URL, loading / empty / error states |
| L2 | Keyboard: Enter = next field, Insert = new line, Ctrl+S = save, Esc = close; ask "Discard changes?" before closing |
| L3 | Works at 1366 px and 768 px wide. After the session expires, the user logs in and returns to the same page |

## 7. Code and tests

**Code standards**

- Flow: routes → middleware → controllers → services → models. Business logic only in services.
- Zod or Joi validation on every input. One error format: `{ error: { code, message, fields } }`, with correct status codes.
- `.lean()` and `.select()` on reads; add indexes and explain them in the README.
- `.env.example`, small git commits, Postman collection or Swagger.
- Bonus: Docker Compose, seed script, ESLint + Prettier.

**Required tests**

1. 20 parallel saves give unique, continuous numbers.
2. Debit = credit for every voucher; the trial balance always balances.
3. The worked example gives the exact numbers.
4. Editing a posted voucher does not double its ledger rows; cancel reverses them.
5. Branch A cannot read Branch B's vouchers; masters are shared.
6. Each role tested on 3 routes, including a different role per branch.
7. An audit row with before and after is written; no API can change it.
8. Statement: opening + rows = closing.

## 8. Deployment and video (both L1)

**Deployment**

| Part | Platform (pick one) |
| ---- | ------------------- |
| Frontend | Vercel or Netlify |
| Backend | Render, Railway or Koyeb |
| Database | MongoDB Atlas, free M0 cluster |

- Live links must work for **at least 14 days** after submission.
- Test login for **each role** (Admin, Accountant, Clerk, Viewer) must work on the live site.
- Secrets go in the platform's environment settings, **never in GitHub**.
- If the free backend sleeps when idle, say so in the README (e.g. "first load may take 30 seconds").
- README needs a **Deployment** section with the steps followed.

**Video:** 15–20 minute screen recording with your voice, uploaded to YouTube as **Unlisted** (not Private).

| # | Topic | What to show |
| - | ----- | ------------ |
| 1 | Demo | On the live link: log in as different roles; create a sales invoice, receipt and journal; edit, cancel and delete a voucher; audit history and reports |
| 2 | Architecture | How frontend, backend and database connect; data flow when a voucher is saved |
| 3 | Code structure | Backend and frontend folders; where the main logic lives |
| 4 | Tools and dependencies | Both `package.json` files: why each library, and what you'd use instead |
| 5 | Key logic | Numbering under parallel saves, debit = credit check, branch isolation, role checks, audit before/after |
| 6 | AI usage | Tools used, 2–3 real prompts, one AI mistake you caught |
| 7 | Deployment | Platforms and why, how env vars were set, problems faced |
| 8 | Tests | Run the tests on screen |
| 9 | Wrap-up | One hard problem solved, what's missing, what you'd do with 2 more days |

## 9. What to submit

Send everything in **one email** within 48 hours:

1. Live frontend URL (working for at least 14 days)
2. Live backend / API URL, or a Swagger link
3. GitHub repository link (public, or access shared)
4. YouTube Unlisted video link (15–20 minutes)
5. Test logins for each role (also in the README)
6. Repository files:
   - `README.md`: how to run in 5 commands or fewer, numbering flow diagram, Credit Note / Debit Note posting, design decisions, what is missing
   - `PLAN.md`, `PROMPTS.md`, AI rules file, `AI-REVIEW.md`, Postman collection

> A submission without a working live URL or a video link is not reviewed.

**Next step if shortlisted:** a 90-minute live call with your own AI tool and screen shared. You explain your code, enter their test vouchers, build one small new feature, and fix a short file that has bugs.

## Decisions still to make

These are left to the candidate; record the answers in the README or PLAN.md.

- **Credit Note / Debit Note posting.** Suggested:
  - Credit Note (sales return): Dr Sales Returns (net), Dr VAT Output / Cr Customer (total)
  - Debit Note (purchase return): Dr Supplier (total) / Cr Purchase Returns (net), Cr VAT Input
- **Where a Round Off difference comes from.** With per-line rounding, the worked example has no difference to post. Define the case that produces one.
- **Repo layout.** One GitHub link is requested and this repo is frontend-only. Choose between one repo with `client/` + `server/` folders and two separate repos.
