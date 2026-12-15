import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { searchCommands } from "./commandSearch.ts";

const COMMANDS = [
  { id: "home", label: "Dashboard", group: "Pages" },
  { id: "si", label: "Sales invoices", group: "Vouchers" },
  { id: "pi", label: "Purchase invoices", group: "Vouchers" },
  { id: "tb", label: "Trial balance", group: "Reports", keywords: "tb" },
  { id: "new-si", label: "New sales invoice", group: "Create" },
  { id: "bs", label: "Balance sheet", group: "Reports" },
];

const ids = (query: string) => searchCommands(COMMANDS, query).map((c) => c.id);

describe("searchCommands", () => {
  test("an empty query lists everything in order", () => {
    assert.deepEqual(ids("  "), ["home", "si", "pi", "tb", "new-si", "bs"]);
  });

  test("labels that start with the query come first, then a word that does", () => {
    // "Sales invoices" starts with it; "New sales invoice" has a word that does.
    assert.deepEqual(ids("sales"), ["si", "new-si"]);
  });

  test("matches anywhere in the label after word starts", () => {
    assert.deepEqual(ids("voice"), ["si", "pi", "new-si"]);
  });

  test("every word of the query must match, in any order", () => {
    assert.deepEqual(ids("invoice new"), ["new-si"]);
  });

  test("the group and keywords match too, after label matches", () => {
    assert.deepEqual(ids("tb"), ["tb"]);
    assert.deepEqual(ids("reports"), ["tb", "bs"]);
  });

  test("ignores case and finds nothing for a miss", () => {
    assert.deepEqual(ids("BALANCE"), ["bs", "tb"]);
    assert.deepEqual(ids("payroll"), []);
  });
});
