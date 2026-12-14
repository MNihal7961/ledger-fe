# Ledger – Development Plan

## Project Overview

Build a Mini Accounting & Voucher Management System where companies can manage multiple branches, users, sales, purchases, receipts, payments, journals and financial reports.

## Phase 1: Project Setup and Architecture

### Backend

- Set up the Express.js + TypeScript project.
- Configure MongoDB connection using Mongoose.
- Create a modular folder structure.
- Configure environment variables.
- Set up centralized error handling.
- Set up request validation using Zod.
- Create a consistent API response and error format.
- Separate routes, middleware, controllers, services and models.

### Frontend

- Set up React + TypeScript using Vite.
- Configure routing.
- Set up the UI component structure.
- Configure API integration using Axios.
- Set up TanStack Query or Redux Toolkit.
- Create the common application layout.
- Create reusable form, table, modal and input components.

---

## Phase 2: Authentication and User Management

### Backend

- Create the User model.
- Implement password hashing using bcrypt.
- Implement JWT access and refresh token authentication.
- Create login API.
- Create refresh token API.
- Create logout API.
- Create logout from all devices API.
- Create current user profile API.
- Implement authentication middleware.
- Implement change password API.

### Frontend

- Create the login page.
- Integrate login API.
- Store access token securely in application memory.
- Handle refresh token using an HttpOnly cookie.
- Implement protected routes.
- Implement logout.
- Create the user profile section.
- Handle expired sessions.

---

## Phase 3: Company and Branch Management

### Backend

- Create Company model.
- Create Branch model.
- Implement company creation and management APIs.
- Implement branch creation and management APIs.
- Associate branches with companies.
- Implement branch-specific data access.
- Ensure company and branch context comes from the authenticated user's server-side context.

### Frontend

- Create company management page.
- Create branch management page.
- Display available branches.
- Add branch switcher in the top navigation.
- Update the selected branch context when switching branches.

---

## Phase 4: Roles and Permissions

### Backend

- Create Role model.
- Create Permission model.
- Create user-branch-role mapping.
- Define default roles:
  - Admin
  - Accountant
  - Clerk
  - Viewer
- Define module-based permissions:
  - voucher.create
  - voucher.post
  - voucher.edit
  - voucher.cancel
  - voucher.delete
  - report.view
- Implement permission middleware.
- Check permissions on every protected API.
- Support different roles for the same user in different branches.

### Frontend

- Create role management page.
- Display available roles.
- Create permission management interface.
- Allow Admin to configure permissions using a checkbox grid.
- Show or hide menus and buttons based on permissions.

---

## Phase 5: Accounting Masters

Accounting masters are the basic records required before creating vouchers.

### Backend

#### Chart of Accounts

- Create Account model.
- Support account groups:
  - Asset
  - Liability
  - Equity
  - Income
  - Expense
- Seed default accounts:
  - Cash
  - Bank
  - Customers
  - Suppliers
  - Sales
  - Sales Returns
  - Purchases
  - Purchase Returns
  - VAT Input
  - VAT Output
  - Discount Allowed
  - Round Off
  - Capital
- Implement account CRUD APIs.

#### Customers and Suppliers

- Create Party model.
- Support customer and supplier types.
- Store party name and contact details.
- Add credit limit.
- Implement party CRUD APIs.

#### Items

- Create Item model.
- Store item name, price and VAT percentage.
- Implement item CRUD APIs.

#### Tax Master

- Create tax configuration model.
- Support 5% and 0% tax rates.
- Implement tax CRUD APIs.

### Frontend

- Create Chart of Accounts page.
- Create Customer and Supplier management pages.
- Create Item management page.
- Create Tax management page.
- Implement reusable forms and listing tables.

---

## Phase 6: Financial Year and Period Management

### Backend

- Create Financial Year model.
- Configure financial year for each company.
- Implement period lock date.
- Prevent posting or editing vouchers before the lock date.
- Implement financial year selection and validation.

### Frontend

- Create financial year management page.
- Display the active financial year.
- Allow authorized users to configure the period lock date.
- Display appropriate messages when a period is locked.

---

## Phase 7: Voucher Numbering System

### Backend

- Implement voucher number generation.
- Support voucher types:
  - Sales Invoice – SI
  - Purchase Invoice – PI
  - Receipt – RV
  - Payment – PV
  - Journal – JV
  - Credit Note – CN
  - Debit Note – DN
- Maintain separate counters for company, branch, voucher type and financial year.
- Generate voucher numbers on the server.
- Implement a number preview API.
- Ensure concurrent saves generate unique, continuous numbers.
- Ensure the client cannot submit or modify voucher numbers.
- Support drafts without numbers until posting (L3).

### Frontend

- Display the next voucher number preview.
- Show voucher type and financial year.
- Display generated voucher numbers after saving or posting.
- Do not allow users to manually modify voucher numbers.

---

## Phase 8: Voucher Creation and Accounting Logic

### Backend

#### Common Voucher Structure

- Create Voucher model.
- Create Voucher Line model or embedded line structure.
- Create Ledger Entry model.
- Support voucher date, type, party, items, quantity, rate, discount, tax and total.
- Implement common voucher calculation services.
- Implement debit and credit validation.
- Ensure every posted voucher has equal debit and credit.
- Save voucher and ledger entries in a MongoDB transaction.

#### Sales Invoice

- Select customer.
- Add items and quantities.
- Calculate line amount.
- Calculate discount.
- Calculate VAT.
- Calculate invoice total.
- Debit Customer.
- Credit Sales and VAT Output.

#### Purchase Invoice

- Select supplier.
- Add purchased items.
- Calculate discount and VAT.
- Calculate purchase total.
- Debit Purchases and VAT Input.
- Credit Supplier.

#### Receipt Voucher

- Select customer.
- Enter received amount.
- Select Cash or Bank account.
- Debit Cash/Bank.
- Credit Customer.

#### Payment Voucher

- Select supplier.
- Enter payment amount.
- Select Cash or Bank account.
- Debit Supplier.
- Credit Cash/Bank.

#### Journal Voucher

- Allow users to add accounting rows.
- Select debit and credit accounts.
- Enter amounts and descriptions.
- Validate that total debit equals total credit.

#### Credit Note and Debit Note (L2)

- Implement credit note and debit note.
- Define and document their accounting entries.

#### Accounting Calculation Rules

- Line amount = Quantity × Rate.
- Discount = Line Amount × Discount % / 100.
- Net Amount = Line Amount − Discount.
- VAT = Net Amount × VAT % / 100.
- Line Total = Net Amount + VAT.
- Round each line to two decimal places using half-up rounding.
- Handle rounding differences through the Round Off account.
- Never use raw JavaScript floating-point calculations for financial values.

### Frontend

- Create a common voucher form.
- Create an editable item/ledger line grid.
- Implement Sales Invoice form.
- Implement Purchase Invoice form.
- Implement Receipt form.
- Implement Payment form.
- Implement Journal form.
- Implement Credit Note and Debit Note forms (L2).
- Calculate totals dynamically.
- Display debit and credit clearly.
- Display validation errors under fields.
- Prevent duplicate form submissions.

---

## Phase 9: Ledger Management

### Backend

- Create ledger entries automatically when vouchers are posted.
- Link ledger entries to their source vouchers.
- Store account, branch, date, debit and credit amounts.
- Implement account-wise ledger queries.
- Implement party-wise ledger queries.
- Calculate opening balances.
- Calculate running balances.
- Calculate closing balances.
- Ensure ledger entries are updated correctly when posted vouchers are edited.
- Reverse ledger entries when vouchers are cancelled.

### Frontend

- Create account ledger page.
- Create customer ledger page.
- Create supplier ledger page.
- Display transaction history.
- Display debit and credit amounts.
- Display opening, running and closing balances.

---

## Phase 10: Voucher Management Console

### Backend

- Implement a common voucher listing API.
- Support filters by:
  - Voucher number
  - Voucher type
  - Date
  - Party
  - Amount
  - Status
  - User
- Implement search and server-side pagination.
- Implement voucher detail API.
- Support voucher status flow:
  - Draft
  - Posted
  - Cancelled
- Allow editing posted vouchers only with permission and after the lock date.
- When editing a posted voucher, replace old ledger entries in one database transaction.
- Keep the original voucher number during editing.
- Increase voucher version after editing.
- Implement voucher cancellation with a mandatory reason.
- Reverse ledger entries on cancellation.
- Allow deletion of drafts only.
- Prevent cancellation of invoices with linked receipts until the receipt is unlinked.
- Support copy as a new draft (L3).
- Support bulk posting (L3).

### Frontend

- Create voucher listing page.
- Add search and filters.
- Add pagination.
- Create voucher detail page.
- Display voucher status.
- Display related ledger entries.
- Add Edit, Post, Cancel and Delete actions based on permissions.
- Add cancellation reason dialog.
- Add Copy as New Draft action (L3).
- Add print/PDF action (L3).

---

## Phase 11: Audit Trail and Voucher History

### Backend

- Create Audit Log model.
- Record every voucher create, edit, post, cancel and delete action.
- Store:
  - User
  - Date and time
  - Branch
  - Action
  - Voucher reference
  - IP address
- Store before and after values (L2).
- Prevent audit records from being edited or deleted.
- Create audit history API.
- Log login and failed login activities (L3).

### Frontend

- Create voucher History tab.
- Display voucher activity history.
- Display who performed each action.
- Display date and time.
- Show before and after values for changed fields (L2).
- Create audit report with filters and export (L3).

---

## Phase 12: Financial Reports

### Backend

#### L1 Reports

- Account Statement.
- Party Statement.
- Opening balance calculation.
- Transaction rows.
- Running balance.
- Closing balance.
- Trial Balance.
- Ensure total debit equals total credit.

#### L2 Reports

- Day Book.
- Profit and Loss Statement.
- Balance Sheet.
- Admin all-branches report.
- Branch-wise totals and combined totals.

#### L3 Reports

- Party Ageing:
  - 0–30 days
  - 31–60 days
  - 61–90 days
  - 90+ days
- VAT Report.

#### Common Report Requirements

- Calculate totals on the server using MongoDB aggregation.
- Support date and branch filters.
- Implement Excel and CSV export.

### Frontend

- Create Reports dashboard.
- Create Account Statement page.
- Create Party Statement page.
- Create Trial Balance page.
- Create Day Book page (L2).
- Create Profit and Loss page (L2).
- Create Balance Sheet page (L2).
- Create all-branches report page for Admin (L2).
- Create Party Ageing page (L3).
- Create VAT Report page (L3).
- Add filters and export options.

---

## Phase 13: User Interface Improvements

### L1

- Login page.
- Branch switcher.
- Permission-based navigation.
- Voucher forms with editable line grids.
- Live voucher totals.
- Field-level validation errors.
- Prevent duplicate saves.

### L2

- Thousand separators while typing and on blur.
- Store raw numeric values.
- Next voucher number preview.
- Clear Dr/Cr display.
- Right-aligned amounts.
- Search with 300 ms debounce.
- Keep list filters in the URL.
- Loading, empty and error states.
- Keyboard navigation:
  - Enter = Next field.
  - Insert = Add new line.
  - Ctrl + S = Save.
  - Esc = Close.
- Ask for confirmation before discarding unsaved changes.

### L3

- Responsive layout for 1366 px and 768 px widths.
- After session expiry and login, return the user to the same page.

---

## Phase 14: Advanced Features

### L3

- Multi-currency parties.
- Foreign currency exchange rate (local currency per one foreign currency unit).
- Maker-checker approval workflow.
- Prevent users from approving their own vouchers.
- Receipt allocation across multiple invoices.
- Invoice payment status:
  - Unpaid
  - Partly Paid
  - Paid
- Copy voucher as a new draft.
- Print and PDF generation.
- Bulk voucher posting.
- Audit report with filters and export.

---

## Implementation Priority

| Priority       | Phases                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L1 – Must Have | 1–5, 7–12 (L1 features), 13 (L1 features)                                                                                                               |
| L2 – Expected  | Financial year and period management, advanced permissions, numbering improvements, posted voucher editing, audit before/after, advanced reports and UI |
| L3 – Bonus     | Multi-currency, maker-checker, receipt allocation, advanced audit and UI features                                                                       |

**Important:** Complete each phase by implementing the backend APIs and integrating them with the frontend before moving to the next phase. Keep accounting calculations and business rules in backend services.
