import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { navTrail } from "./navTrail.ts";

const LINKS = [
  { path: "/", label: "Dashboard" },
  { path: "/vouchers", label: "All vouchers", section: { label: "Vouchers" } },
  {
    path: "/vouchers/sales-invoices",
    label: "Sales invoices",
    section: { label: "Vouchers" },
  },
  {
    path: "/reports/trial-balance",
    label: "Trial balance",
    section: { label: "Reports" },
  },
  { path: "/audit", label: "Audit trail" },
];

describe("navTrail", () => {
  test("a menu page inside a section: section, then page", () => {
    assert.deepEqual(navTrail("/reports/trial-balance", LINKS), [
      "Reports",
      "Trial balance",
    ]);
  });

  test("a page under a menu page uses the longest matching path", () => {
    assert.deepEqual(navTrail("/vouchers/sales-invoices/abc123", LINKS), [
      "Vouchers",
      "Sales invoices",
    ]);
  });

  test("a top-level page is just its label", () => {
    assert.deepEqual(navTrail("/audit", LINKS), ["Audit trail"]);
    assert.deepEqual(navTrail("/", LINKS), ["Dashboard"]);
  });

  test("a path that only starts with the same letters doesn't match", () => {
    assert.deepEqual(navTrail("/auditors", LINKS), []);
  });

  test("an unknown page has no trail", () => {
    assert.deepEqual(navTrail("/profile", LINKS), []);
  });
});
