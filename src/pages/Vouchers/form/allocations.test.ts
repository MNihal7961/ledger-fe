import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { allocationLimit, fillOldestFirst } from "./voucherForm.ts";

describe("allocationLimit", () => {
  it("is what the invoice still owes", () => {
    assert.equal(allocationLimit("250.00"), 25000n);
  });

  it("adds back what this voucher already put on the invoice", () => {
    // Editing a receipt: its own 100 is already counted as settled.
    assert.equal(allocationLimit("150.00", "100.00"), 25000n);
    assert.equal(allocationLimit("0.00", "300"), 30000n);
  });

  it("is zero for a missing or unreadable amount", () => {
    assert.equal(allocationLimit(null), 0n);
    assert.equal(allocationLimit("abc", ""), 0n);
  });
});

describe("fillOldestFirst", () => {
  const invoices = [
    { id: "a", limit: 10000n },
    { id: "b", limit: 25050n },
    { id: "c", limit: 5000n },
  ];

  it("pays the oldest invoices in full until the amount runs out", () => {
    assert.deepEqual(fillOldestFirst("200", invoices), [
      { invoiceId: "a", amount: "100.00" },
      { invoiceId: "b", amount: "100.00" },
    ]);
  });

  it("stops at what the invoices owe, leaving the rest on account", () => {
    assert.deepEqual(fillOldestFirst("1000.00", invoices), [
      { invoiceId: "a", amount: "100.00" },
      { invoiceId: "b", amount: "250.50" },
      { invoiceId: "c", amount: "50.00" },
    ]);
  });

  it("skips invoices with nothing left to pay", () => {
    assert.deepEqual(
      fillOldestFirst("30", [
        { id: "paid", limit: 0n },
        { id: "open", limit: 5000n },
      ]),
      [{ invoiceId: "open", amount: "30.00" }],
    );
  });

  it("gives nothing for a blank or invalid amount", () => {
    assert.deepEqual(fillOldestFirst("", invoices), []);
    assert.deepEqual(fillOldestFirst("12.345", invoices), []);
  });
});
