# Ledger: app overview

## What it is

**Ledger** is a web app for a business's day-to-day accounting.

You record what happens: sales, purchases, money received and money paid. The app keeps the books for you, and at any moment it can tell you who owes what, how much cash you have, and whether you're making a profit.

It's built for a business with **more than one branch**, for example a trading company with shops in Dubai and Abu Dhabi. Each branch keeps its own books, and the owner can see all branches together.

## The problem it solves

Small businesses often track money in spreadsheets. That goes wrong in familiar ways:

- totals that don't add up
- invoices edited after the fact, with no record of who changed them
- nobody sure who still owes money
- anyone able to change anything

Ledger fixes these:

- Every transaction is checked to **balance** before it counts.
- **Every change is recorded**: who, when, and what changed.
- **Each person sees and does only what their role allows.**
- **Reports are always up to date**, because they're built straight from the transactions.

## How it works, in three steps

```
 Vouchers   →   Ledger   →   Reports & dashboard
(what happened)  (the books)    (the answers)
```

1. **You enter a voucher**: a sales invoice, a receipt, a payment, and so on.
2. **Posting it writes ledger entries.** This uses **double entry**: every amount goes in once as a debit and once as a credit, so the two sides are always equal. If they aren't, the app won't post it.
3. **Reports and the dashboard read the ledger.** Profit, cash, what customers owe: all of it comes from those entries, so every screen agrees.

## The modules

| Module | In one line | Details |
| --- | --- | --- |
| Dashboard | The business at a glance: income, expenses, profit, cash, charts and who owes money | [01-dashboard.md](01-dashboard.md) |
| Vouchers | Record every transaction: sales, purchases, receipts, payments, journals, credit and debit notes | [02-vouchers.md](02-vouchers.md) |
| Masters | The basic lists: accounts, customers, suppliers, items and tax rates | [03-masters.md](03-masters.md) |
| Reports | Statements, trial balance, day book, profit & loss, balance sheet, ageing and VAT | [04-reports.md](04-reports.md) |
| Audit trail | A permanent, unchangeable record of who did what and when | [05-audit-trail.md](05-audit-trail.md) |
| Administration | Users, roles and permissions, companies and branches, financial years | [06-administration.md](06-administration.md) |
| Profile | Your own account: your roles, password and sessions | [07-profile.md](07-profile.md) |

## Who uses it

Four roles come built in, and the Admin can adjust what each one may do:

| Role | Typical person | What they do |
| --- | --- | --- |
| Admin | Owner or finance manager | Everything, including users and permissions |
| Accountant | The accountant | Enters, posts, corrects and cancels vouchers; reads reports |
| Clerk | Office staff | Enters draft vouchers for an accountant to post |
| Viewer | Auditor or partner | Looks at everything, changes nothing |

A person can have **different roles in different branches**, for example Accountant in Dubai and Viewer in Abu Dhabi.

## Why you can trust the numbers

- **The server does all the maths.** The screen shows live totals while you type, but the server recalculates everything when you save.
- **No rounding errors.** Money is calculated in whole fils (1/100 of a dirham), never with decimal floating-point numbers, so 0.01 errors can't creep in.
- **All or nothing.** A voucher and its ledger entries are saved together in a single step. If anything fails, nothing is saved.
- **Nothing disappears.** Posted vouchers are cancelled with a reason, never deleted, and customers and items are made inactive, never removed.
- **Locked periods.** Once a month is closed, nobody can change it.
- **Permissions are checked on the server** for every request, not just hidden on screen.

## How it's built (for the technical part of the video)

| Part | Technology |
| --- | --- |
| Frontend (what you see) | React with TypeScript, Ant Design components, Recharts for charts |
| Backend (the server) | Node.js with Express and TypeScript |
| Database | MongoDB |
| Login | Short-lived access keys plus a secure cookie for staying logged in; passwords stored as bcrypt hashes |
| Hosting | Frontend on Vercel, backend on Render |

The accounting and money rules are covered by automated tests.

## A suggested order for the video

1. **Log in** and land on the **Dashboard**: "the business at a glance".
2. **Masters**: the customers and items you need first.
3. **Vouchers**: create a sales invoice, post it, show the ledger entries, then record a receipt.
4. **Reports**: trial balance (it balances), profit & loss, party ageing.
5. **Audit trail**: the history of the invoice you just made.
6. **Administration**: roles and permissions, then log in as a Clerk to show what changes.
7. **Profile**: your roles, and logging out of all devices.
