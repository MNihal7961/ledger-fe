import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateLine,
  fromMinor,
  sumJournal,
  sumLines,
  toMinor,
  toSignedMinor,
} from "./voucherMath.ts";

// The same rules as the server (ledger-be docs/vouchers.md): each line value is
// rounded half-up to 1 fil, and totals are sums of the rounded lines.

const line = (
  qty: string,
  rate: string,
  discountPercent: string,
  taxRate: string,
) => {
  const result = calculateLine({ qty, rate, discountPercent, taxRate });
  assert.ok(result, `line ${qty} × ${rate} should calculate`);
  return result;
};

describe("toMinor / fromMinor", () => {
  it("parses amounts into fils without floats", () => {
    assert.equal(toMinor("1250.5"), 125050n);
    assert.equal(toMinor("1,250.50"), 125050n);
    assert.equal(toMinor("0.1"), 10n);
    assert.equal(toMinor("7"), 700n);
  });

  it("rejects what the API rejects", () => {
    assert.equal(toMinor(""), null);
    assert.equal(toMinor("abc"), null);
    assert.equal(toMinor("1.234"), null);
    assert.equal(toMinor("-1"), null);
    assert.equal(toMinor("12345678901234"), null);
  });

  it("parses signed round-off amounts", () => {
    assert.equal(toSignedMinor("-0.83"), -83n);
    assert.equal(toSignedMinor("0.5"), 50n);
    assert.equal(toSignedMinor("-"), null);
  });

  it("formats fils back to the API's 2-decimal strings", () => {
    assert.equal(fromMinor(125050n), "1250.50");
    assert.equal(fromMinor(0n), "0.00");
    assert.equal(fromMinor(5n), "0.05");
    assert.equal(fromMinor(-83n), "-0.83");
    assert.equal(fromMinor(-12345n), "-123.45");
  });
});

describe("calculateLine", () => {
  it("matches the worked example: Item A", () => {
    // 10 × 125.50 = 1,255.00; 5% = 62.75; net 1,192.25; VAT 5% = 59.6125 → 59.61
    assert.deepEqual(line("10", "125.50", "5", "5"), {
      amount: 125500n,
      discount: 6275n,
      net: 119225n,
      vat: 5961n,
      total: 125186n,
    });
  });

  it("matches the worked example: Item B", () => {
    // 3 × 99.99 = 299.97; VAT 5% = 14.9985 → 15.00
    assert.deepEqual(line("3", "99.99", "0", "5"), {
      amount: 29997n,
      discount: 0n,
      net: 29997n,
      vat: 1500n,
      total: 31497n,
    });
  });

  it("rounds exactly half a fil up", () => {
    // 0.01 with 50% off: discount 0.005 → 0.01
    assert.equal(line("1", "0.01", "50", "0").discount, 1n);
    // 2.5 × 0.03 = 0.075 → 0.08
    assert.equal(line("2.5", "0.03", "0", "0").amount, 8n);
  });

  it("rounds below half a fil down", () => {
    // 0.001 × 0.01 = 0.00001 → 0.00
    assert.equal(line("0.001", "0.01", "0", "0").amount, 0n);
    // 1.004 × 1.00 = 1.004 → 1.00
    assert.equal(line("1.004", "1", "0", "0").amount, 100n);
  });

  it("has none of float's drift", () => {
    // 0.1 × 3 in floats is 0.30000000000000004
    assert.equal(line("3", "0.10", "0", "0").amount, 30n);
    // 1.15 × 100 in floats is 114.99999999999999
    assert.equal(line("100", "1.15", "0", "0").amount, 11500n);
  });

  it("handles a 100% discount and a zero rate", () => {
    assert.equal(line("4", "25", "100", "5").total, 0n);
    assert.equal(line("4", "0", "0", "5").total, 0n);
  });

  it("stays exact at the largest values", () => {
    const big = line("999999999.999", "9999999999999.99", "0", "0");
    // Checked with Python's Decimal, rounded half-up.
    assert.equal(fromMinor(big.amount), "9999999999989990000000.00");
  });

  it("returns null for input the API would reject", () => {
    for (const bad of [
      { qty: "0", rate: "1", discountPercent: "0", taxRate: "5" },
      { qty: "1.2345", rate: "1", discountPercent: "0", taxRate: "5" },
      { qty: "1", rate: "1.001", discountPercent: "0", taxRate: "5" },
      { qty: "1", rate: "1", discountPercent: "101", taxRate: "5" },
      { qty: "1", rate: "1", discountPercent: "1.234", taxRate: "5" },
      { qty: "", rate: "1", discountPercent: "0", taxRate: "5" },
    ]) {
      assert.equal(calculateLine(bad), null, JSON.stringify(bad));
    }
  });
});

describe("sumLines", () => {
  it("adds the rounded lines: the worked example's invoice", () => {
    const totals = sumLines(
      [line("10", "125.50", "5", "5"), line("3", "99.99", "0", "5")],
      0n,
    );
    assert.deepEqual(totals, {
      amount: 155497n,
      discount: 6275n,
      net: 149222n,
      vat: 7461n,
      roundOff: 0n,
      total: 156683n,
    });
  });

  it("applies the round-off to the total only", () => {
    const totals = sumLines(
      [line("10", "125.50", "5", "5"), line("3", "99.99", "0", "5")],
      -83n,
    );
    assert.equal(totals.total, 156600n);
    assert.equal(totals.net, 149222n);
  });

  it("is all zeros with no lines", () => {
    assert.equal(sumLines([], 0n).total, 0n);
  });
});

describe("sumJournal", () => {
  it("balances equal debits and credits", () => {
    const sums = sumJournal([
      { debit: "5000", credit: "" },
      { debit: "", credit: "3000.25" },
      { debit: "", credit: "1999.75" },
    ]);
    assert.deepEqual(sums, { debit: 500000n, credit: 500000n, difference: 0n });
  });

  it("reports the difference when it doesn't balance", () => {
    const sums = sumJournal([
      { debit: "100", credit: "" },
      { debit: "", credit: "99.99" },
    ]);
    assert.equal(sums.difference, 1n);
  });

  it("ignores rows that aren't amounts yet", () => {
    const sums = sumJournal([
      { debit: "abc", credit: "" },
      { debit: "", credit: "10" },
    ]);
    assert.deepEqual(sums, { debit: 0n, credit: 1000n, difference: -1000n });
  });
});
