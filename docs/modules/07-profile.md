# Profile

## In one line

The profile page is about **you**: your account details, what you're allowed to do, and how to keep your account safe.

Open it from your name in the top-right corner.

## What's on it

**Account details**

- Your name and email.
- When you joined and when you last logged in.

**Roles & access**

- Your roles in every branch, and which ones apply across all branches. It answers "why can't I see that button?".

**Change password**

- Enter your current password, then the new one twice.
- The new password must be different from the old one.
- After changing it, you log in again with the new password.

**Sessions**

- **Log out of all devices.** If you used the app on a shared computer, or think someone else has your password, this signs you out everywhere at once.

## How signing in stays safe (simple version)

- **Short-lived access key.** When you log in, the app gets a key that lasts only about 15 minutes. It's kept in memory, not saved in the browser, so other scripts on the page can't steal it.
- **Silent renewal.** A second, longer-lasting key sits in a secure cookie that page code can't read, and the app uses it to get new short keys in the background. You stay logged in without noticing.
- **Session expiry.** If your session ends, you're asked to log in again, and afterwards you go **back to the page you were on**.
- **Passwords are never stored as plain text.** The server keeps only a scrambled version (a bcrypt hash).

## Demo script for the video

1. Click your name, then **Profile**.
2. Show your roles in each branch.
3. Change your password and log back in.
4. Click **Log out of all devices** and explain when you'd use it.
