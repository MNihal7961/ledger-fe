# Vouchers

## In one line

A voucher is the record of one business transaction, like a sale, a purchase or a payment. Vouchers are how money moves in this app.

## The seven kinds of voucher

| Code | Name | When you use it |
| --- | --- | --- |
| SI | Sales invoice | You sell to a customer and bill them |
| PI | Purchase invoice | A supplier bills you |
| RV | Receipt | A customer pays you |
| PV | Payment | You pay a supplier |
| JV | Journal | Adjustments that don't fit the others, like adding capital |
| CN | Credit note | A customer returns goods or gets a discount, so they owe less |
| DN | Debit note | You return goods to a supplier, so you owe less |

## The big idea: double entry

Every posted voucher writes **ledger entries**: one side is a debit, the other a credit, and the two **always add up to the same amount**. The app refuses to post anything that doesn't balance.

What each voucher writes:

| Voucher | Debit (goes up) | Credit |
| --- | --- | --- |
| Sales invoice | Customer | Sales + VAT Output |
| Purchase invoice | Purchases + VAT Input | Supplier |
| Receipt | Cash or Bank | Customer |
| Payment | Supplier | Cash or Bank |
| Credit note | Sales Returns + VAT Output | Customer |
| Debit note | Supplier | Purchase Returns + VAT Input |
| Journal | Whatever you choose, as long as debits = credits | |

## A voucher's life

1. **Draft**: saved but not counted anywhere yet. It has no number. It can be edited or deleted.
2. **Posted**: written to the ledger. It gets its number now, from the server. It shows up in every report.
3. **Cancelled**: a posted voucher is never deleted. Cancelling needs a reason, and it writes reversing entries, so the books stay complete and honest.

**Voucher numbers** look like `DXB-SI-2026-00001`: branch, type, financial year, then a running count. Only the server gives out numbers, so there are no gaps and no duplicates, even when two people save at the same moment. The form shows a preview of the next number.

## Filling in a voucher

- Pick the party (customer or supplier) and the date.
- Add lines: item, quantity, rate, discount % and VAT.
- **Totals update as you type**: amount, discount, net, VAT and total.
- The maths follows fixed rules: each line is rounded to 2 decimals (half up), and any leftover difference goes to the **Round off** account. Money is never calculated with floating-point numbers, so there are no 0.01 errors.
- Mistakes appear right under the field that's wrong.
- **Esc** closes the form. If you close it with unsaved changes, the app asks first.

## Working with vouchers

- **All vouchers** list: search by number, party or reference, and filter by type, status, date, amount, payment status or who created it. Filters stay in the URL, so a filtered list can be shared or bookmarked.
- **Detail page**: the voucher, its totals and the exact ledger entries it wrote.
- **Edit a posted voucher**: only with permission. It keeps its number, gets a new version, and its old ledger entries are replaced in one safe step.
- **Copy as new draft**: start a new voucher from an old one.
- **Bulk post**: select several drafts and post them together. If one fails, the rest still go through.
- **PDF and print**: a clean A4 voucher, with DRAFT or CANCELLED stamped when it applies.
- **History tab**: who did what to this voucher, and when (see Audit trail).

## Extra features

- **Receipts settle invoices**: when a customer pays, you choose which invoices the money is for, even several at once. Each invoice then shows **Unpaid**, **Partly paid** or **Paid**.
- **Foreign currency**: a customer or supplier can deal in another currency, like USD. You enter the exchange rate, and the books are kept in the company's own currency (AED).
- **Maker–checker approval**: when a company turns this on, the person who creates or edits a voucher **can't post it themselves**. Someone else has to approve it. It's a common control against mistakes and fraud.
- **Lock date**: once a period is closed, nobody can post or edit vouchers dated in it.

## Who can do what

Each action needs its own permission: view, create, edit, post, cancel and delete. For example, a Clerk can only create drafts, and an Accountant can post them.

## Demo script for the video

1. Open Sales invoices and click **New sales invoice**.
2. Pick a customer, add two items with a discount, and watch the totals update live.
3. Save as a draft, then post it, and point out the number it gets.
4. Open the detail page and show the ledger entries: debits equal credits.
5. Download the PDF.
6. Create a receipt for part of the invoice and show it turn **Partly paid**.
7. Cancel a voucher with a reason and show the reversing entries.
