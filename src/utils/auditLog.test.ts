import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatCalendarDate } from "./calendarDate.ts";
import {
  auditSearch,
  changeLabel,
  formatChangeValue,
  groupChanges,
  readAuditSearch,
  toAuditFilters,
  toAuditParams,
  voucherTypeOfLabel,
} from "./auditLog.ts";

describe("changeLabel", () => {
  it("names header fields", () => {
    assert.equal(changeLabel("reference"), "Reference");
    assert.equal(changeLabel("cashBankAccount"), "Cash / bank account");
    assert.equal(changeLabel("cancelReason"), "Cancellation reason");
  });

  it("names totals", () => {
    assert.equal(changeLabel("totals.roundOff"), "Round off");
    assert.equal(changeLabel("totals.total"), "Total");
  });

  it("names a field inside a line, entry or link", () => {
    assert.equal(changeLabel("lines.0.qty"), "Qty");
    assert.equal(changeLabel("lines.2.discountPercent"), "Discount");
    assert.equal(changeLabel("entries.1.debit"), "Debit");
    assert.equal(changeLabel("allocations.0.invoice"), "Invoice");
  });

  it("falls back to the path", () => {
    assert.equal(changeLabel("something.new"), "something.new");
  });
});

describe("formatChangeValue", () => {
  it("shows nothing as a dash", () => {
    assert.equal(formatChangeValue("reference", null), "—");
    assert.equal(formatChangeValue("reference", ""), "—");
  });

  it("formats amounts", () => {
    assert.equal(formatChangeValue("totals.total", "1566.83"), "1,566.83");
    assert.equal(formatChangeValue("lines.0.rate", "125.5"), "125.50");
    assert.equal(formatChangeValue("entries.1.credit", "0.00"), "0.00");
  });

  it("formats dates, percents and statuses", () => {
    // Spelled out in the reader's locale, as everywhere else.
    assert.equal(
      formatChangeValue("date", "2026-12-14"),
      formatCalendarDate("2026-12-14"),
    );
    assert.notEqual(formatChangeValue("date", "2026-12-14"), "2026-12-14");
    assert.equal(formatChangeValue("lines.0.discountPercent", 5), "5%");
    assert.equal(formatChangeValue("status", "posted"), "Posted");
  });

  it("leaves other values as text", () => {
    assert.equal(formatChangeValue("lines.0.qty", 4), "4");
    assert.equal(formatChangeValue("party", "C001 Al Noor"), "C001 Al Noor");
  });
});

describe("groupChanges", () => {
  it("puts header fields first, then each line, then totals", () => {
    const groups = groupChanges([
      { path: "totals.total", from: "50.00", to: "100.00" },
      { path: "lines.0.qty", from: 1, to: 2 },
      { path: "reference", from: "A", to: "B" },
      { path: "lines.0.total", from: "50.00", to: "100.00" },
    ]);
    assert.deepEqual(
      groups.map((g) => [g.title, g.kind, g.rows.map((r) => r.label)]),
      [
        [null, "changed", ["Reference"]],
        ["Line 1", "changed", ["Qty", "Line total"]],
        ["Totals", "changed", ["Total"]],
      ],
    );
  });

  it("marks lines that were added or removed", () => {
    const groups = groupChanges([
      { path: "lines.1.item", from: null, to: "ITEM-B Item B" },
      { path: "lines.1.qty", from: null, to: 3 },
      { path: "entries.0.account", from: "1000 Cash", to: null },
      { path: "entries.0.debit", from: "10.00", to: null },
    ]);
    assert.deepEqual(
      groups.map((g) => [g.title, g.kind]),
      [
        ["Line 2", "added"],
        ["Entry 1", "removed"],
      ],
    );
  });

  it("orders lines by number, not as text", () => {
    const groups = groupChanges([
      { path: "lines.10.qty", from: 1, to: 2 },
      { path: "lines.2.qty", from: 1, to: 2 },
    ]);
    assert.deepEqual(
      groups.map((g) => g.title),
      ["Line 3", "Line 11"],
    );
  });

  it("formats the values", () => {
    const [group] = groupChanges([
      { path: "totals.total", from: "1566.83", to: null },
    ]);
    assert.deepEqual(group.rows[0], {
      path: "totals.total",
      label: "Total",
      from: "1,566.83",
      to: "—",
    });
  });
});

describe("audit report search", () => {
  const ID = "6b1fca146dbd5d3011c31082";

  it("reads filters from the address", () => {
    const search = readAuditSearch(
      new URLSearchParams(
        `q=SI&action=voucher.post,auth.login&user=${ID}&branch=${ID}&from=2026-12-01&to=2026-12-14&page=2`,
      ),
    );
    assert.deepEqual(search, {
      search: "SI",
      actions: ["voucher.post", "auth.login"],
      userId: ID,
      branchId: ID,
      dateFrom: "2026-12-01",
      dateTo: "2026-12-14",
      page: 2,
    });
  });

  it("drops what the server would refuse", () => {
    const search = readAuditSearch(
      new URLSearchParams(
        "action=voucher.post,bogus,voucher.post&user=nope&from=2026-12-10&to=2026-12-01&page=-3",
      ),
    );
    assert.deepEqual(search.actions, ["voucher.post"]);
    assert.equal(search.userId, null);
    assert.equal(search.dateFrom, "2026-12-10");
    assert.equal(search.dateTo, null);
    assert.equal(search.page, 1);
  });

  it("writes only what's set, and round-trips", () => {
    const search = readAuditSearch(
      new URLSearchParams("action=voucher.cancel&from=2026-12-01"),
    );
    const written = auditSearch(search);
    assert.equal(written, "action=voucher.cancel&from=2026-12-01");
    assert.deepEqual(readAuditSearch(new URLSearchParams(written)), search);
    assert.equal(auditSearch({ ...search, actions: [], dateFrom: null }), "");
  });

  it("builds the API query", () => {
    const search = readAuditSearch(
      new URLSearchParams(`q=  DXB  &action=auth.login&user=${ID}&page=3`),
    );
    assert.deepEqual(toAuditParams(search, 25), {
      page: 3,
      limit: 25,
      search: "DXB",
      action: "auth.login",
      userId: ID,
    });
  });
});

describe("voucherTypeOfLabel", () => {
  it("reads the type from a number or a draft label", () => {
    assert.equal(voucherTypeOfLabel("DXB-SI-2026-00001"), "SI");
    assert.equal(voucherTypeOfLabel("AUH-JV-2027-00012"), "JV");
    assert.equal(voucherTypeOfLabel("Draft RV"), "RV");
  });

  it("is null for anything else", () => {
    assert.equal(voucherTypeOfLabel("admin@ledger.com"), null);
    assert.equal(voucherTypeOfLabel("DXB-XX-2026-00001"), null);
  });
});

describe("toAuditFilters", () => {
  it("is the query without paging, for the export", () => {
    const search = readAuditSearch(
      new URLSearchParams("action=voucher.cancel&from=2026-12-01&page=4"),
    );
    assert.deepEqual(toAuditFilters(search), {
      action: "voucher.cancel",
      dateFrom: "2026-12-01",
    });
  });
});

describe("multi-currency fields", () => {
  it("names the currency, rate and base total", () => {
    assert.equal(changeLabel("currency"), "Currency");
    assert.equal(changeLabel("exchangeRate"), "Exchange rate");
    assert.equal(changeLabel("baseTotal"), "Total in base currency");
  });

  it("keeps the rate's decimals, and formats the base total as money", () => {
    assert.equal(formatChangeValue("exchangeRate", "3.6725"), "3.6725");
    assert.equal(formatChangeValue("baseTotal", "1836.25"), "1,836.25");
  });
});
