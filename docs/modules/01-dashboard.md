# Dashboard

## In one line

The dashboard is the first page you see after logging in. It shows how the business is doing right now, without opening any report.

## Who sees what

- **People who can view reports** (Admin, Accountant, Viewer) see the full dashboard with figures and charts.
- **People who can't** (for example a Clerk) see a simpler workspace page instead: their roles, their recent vouchers and shortcuts to the jobs they do most.

## What's on it

**At the top**

- A greeting with today's date and the branch you're looking at.
- A **This branch / All branches** switch. Only someone with company-wide report access, such as the Admin, sees it. "All branches" adds up every branch of the company.
- A **New sales invoice** button, because that's the most common job.

**Four headline numbers**

| Tile | What it means |
| --- | --- |
| Income | Money earned this financial year so far |
| Expenses | Money spent this financial year so far |
| Net profit | Income minus expenses |
| Cash and bank | How much money is in the cash and bank accounts today |

Each tile has a small trend line and shows how much the figure changed compared with last month.

**Charts**

- **Income and expenses**: the last 12 months side by side, so you can see good and bad months.
- **Cash flow**: money coming in and money going out each month.
- Hover over any bar to see the exact amounts. Every chart can also switch to a plain table view.

**Money owed**

- **Customers owe you** (receivables) and **You owe suppliers** (payables), split by how old the balance is: 0–30, 31–60, 61–90 and 90+ days. Old balances are the ones to chase.
- A link opens the full Party ageing report.

**Top customers**

The five customers who were billed the most this year. Click one to open their ledger.

**Vouchers this year**

How many vouchers are draft, posted or cancelled. Each count is a link to that list. Below them are shortcuts to create each kind of voucher.

**Recent vouchers**

The last few vouchers created in the branch.

## How it works (simple version)

- The dashboard asks the server for everything in **one request**.
- The server works out every figure from the posted ledger entries, so the dashboard always matches the reports.
- Cancelled vouchers cancel themselves out, so they don't inflate the totals.

## Around the app

- **Search or jump to (⌘K / Ctrl K)**: type a page name, like "balance" or "receipts", and press Enter to open it. You can also start a new voucher from here.
- **Breadcrumbs** in the top bar show where you are.
- **Branch switcher** in the sidebar changes which branch you're working in. Every page follows it.

## Demo script for the video

1. Log in as the Admin and land on the dashboard.
2. Point at the four tiles: "income, expenses, profit and cash, for this year so far".
3. Hover a bar in the income chart, then switch it to the table view.
4. Show receivables by age and click through to the ageing report.
5. Flip **This branch** to **All branches** and show the totals change.
6. Press ⌘K, type "trial" and jump to the Trial balance.
7. Log in as the Clerk to show the simpler workspace page.
