# Audit trail

## In one line

The audit trail is a permanent record of **who did what, and when**. It answers questions like "who changed this invoice?" or "who tried to log in last night?".

## What gets recorded

- Every voucher action: **created, edited, posted, cancelled and deleted**.
- **Logins, failed logins and logouts.**

Each record keeps:

- who did it
- the date and time
- the branch
- the action
- which voucher it was about
- the IP address it came from
- for edits, **the values before and after**: for example "Quantity: 10 → 12"

## It can't be changed

Nobody can edit or delete an audit record, not even the Admin. The server writes the records itself, and the app has no way to change them. That is what makes the trail trustworthy.

## Two ways to see it

1. **The voucher's History tab**: open any voucher and see its own story, step by step, with what changed at each edit.
2. **The Audit trail page**: the whole company's activity in one place, with filters for:
   - action (posted, cancelled, failed login, and so on)
   - user
   - branch
   - date range
   - search by voucher number, email or note

   You can **export** the filtered list as a CSV file.

## Who can see it

Only people with the "view audit" permission, normally the Admin.

## Demo script for the video

1. Edit a posted voucher and change a quantity.
2. Open its **History** tab and show the before and after values.
3. Open the **Audit trail** page and filter by that user.
4. Show a **failed login** entry with its IP address.
5. Point out that there's no edit or delete button anywhere: "the trail can't be changed".
