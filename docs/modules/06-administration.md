# Administration

## In one line

Administration is where the Admin sets up the business and decides **who can do what**.

## Users

The people who can log in.

- **Add a user** with a name, email and password.
- **Give them roles.** A role can apply to **all branches**, or to **one branch only**. The same person can be an Accountant in Dubai and only a Viewer in Abu Dhabi.
- **Change their status:**
  - **Active**: can log in.
  - **Inactive**: can't log in, for example someone who has left.
  - **Suspended**: blocked, for example while something is checked. If they're already logged in, they're signed out the next time the app talks to the server.
- See when each person last logged in.

## Roles & permissions

A role is a named set of permissions. There are four built-in roles:

| Role | What they can do |
| --- | --- |
| Admin | Everything, including users and permissions |
| Accountant | Create, edit, post, cancel and delete vouchers; manage masters; view reports |
| Clerk | Create draft vouchers only, which someone else posts |
| Viewer | Look at vouchers, masters and reports, without changing anything |

The Admin can change any role with a **checkbox grid**: tick a box to allow something, untick it to take it away.

**The app shows only what you're allowed to use.** Menus and buttons you don't have permission for are hidden. The server also checks every request, so hiding a button is never the only protection.

## Companies & branches

- A **company** is the business. It has its own currency (for example AED) and settings, such as turning on **maker–checker approval**.
- A **branch** is one location of that company, for example Dubai (DXB) and Abu Dhabi (AUH).
- Vouchers belong to a branch. Masters (customers, items, accounts) are shared across the whole company.
- Users switch between their branches with the **branch switcher** in the sidebar.

## Financial years

- A **financial year** is the accounting year, for example "2026", or "2026-27" for one that runs April to March.
- Every voucher must fall inside an open financial year.
- **Closing a year** stops any more posting or editing in it.
- **Lock date**: anything dated on or before this date is frozen. Use it once a month or quarter has been checked and filed, so nobody can change it later.

## Demo script for the video

1. Open **Users** and show one person with different roles in two branches.
2. Open **Roles & permissions** and untick a permission for the Clerk.
3. Log in as the Clerk and show that the button has disappeared.
4. Open **Companies & branches** and show the two branches, then turn on maker–checker.
5. Open **Financial years**, set a lock date, and try to edit an older voucher to show it's blocked.
