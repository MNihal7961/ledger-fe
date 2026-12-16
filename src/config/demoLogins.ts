// demo logins shown on the login page, so reviewers of the assessment can sign in
// these users and their passwords come from the backend seed (SEED_ADMIN_PASSWORD, SEED_DEMO_PASSWORD)

export interface DemoLogin {
  role: string;
  note: string;
  email: string;
  password: string;
}

const DEMO_PASSWORD = "Demo@1234";

export const DEMO_LOGINS: DemoLogin[] = [
  {
    role: "Admin",
    note: "Admin in every branch, plus the all-branches view",
    email: "admin@ledger.com",
    password: "Admin@123",
  },
  {
    role: "Accountant",
    note: "Accountant in Dubai, Viewer in Abu Dhabi",
    email: "accountant@ledger.com",
    password: DEMO_PASSWORD,
  },
  {
    role: "Clerk",
    note: "Drafts only, in both branches",
    email: "clerk@ledger.com",
    password: DEMO_PASSWORD,
  },
  {
    role: "Viewer",
    note: "Read-only, in both branches",
    email: "viewer@ledger.com",
    password: DEMO_PASSWORD,
  },
];
