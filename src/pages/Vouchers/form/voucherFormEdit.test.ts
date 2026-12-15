import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Voucher } from "../../../interface/voucher.ts";
import { allocationTotal, fromVoucher, toVoucherInput } from "./voucherForm.ts";

const voucher = (patch: Partial<Voucher>): Voucher => ({
  id: "v1",
  number: "DXB-SI-2026-00001",
  type: "SI",
  typeName: "Sales Invoice",
  status: "posted",
  date: "2026-12-14",
  financialYear: "2026",
  party: { id: "p1", code: "C001", name: "Al Noor Trading" },
  cashBankAccount: null,
  reference: "PO-1",
  narration: "December order",
  lines: [],
  entries: [],
  allocations: [],
  totals: {
    amount: "0.00",
    discount: "0.00",
    net: "0.00",
    vat: "0.00",
    roundOff: "0.00",
    total: "0.00",
  },
  currency: "AED",
  exchangeRate: "1",
  baseTotals: {
    amount: "0.00",
    discount: "0.00",
    net: "0.00",
    vat: "0.00",
    roundOff: "0.00",
    total: "0.00",
  },
  exchangeDifference: "0.00",
  settlement: null,
  ledger: { rows: [], totalDebit: "0.00", totalCredit: "0.00" },
  cancellation: null,
  version: 3,
  createdBy: null,
  updatedBy: null,
  postedBy: null,
  postedAt: null,
  createdAt: null,
  updatedAt: null,
  ...patch,
});

describe("fromVoucher: a saved voucher back in the form", () => {
  it("item voucher: lines as typed, no zero discount or round off", () => {
    const values = fromVoucher(
      voucher({
        lines: [
          {
            itemId: "i1",
            itemCode: "ITEM-A",
            itemName: "Item A",
            description: "",
            qty: 10,
            rate: "125.50",
            discountPercent: 5,
            taxId: "t5",
            taxCode: "VAT5",
            taxRate: 5,
            amount: "1255.00",
            discount: "62.75",
            net: "1192.25",
            vat: "59.61",
            total: "1251.86",
            baseNet: "1192.25",
            baseVat: "59.61",
          },
          {
            itemId: "i2",
            itemCode: "ITEM-B",
            itemName: "Item B",
            description: "",
            qty: 2.5,
            rate: "99.99",
            discountPercent: 0,
            taxId: "t5",
            taxCode: "VAT5",
            taxRate: 5,
            amount: "249.98",
            discount: "0.00",
            net: "249.98",
            vat: "12.50",
            total: "262.48",
            baseNet: "249.98",
            baseVat: "12.50",
          },
        ],
        totals: {
          amount: "1504.98",
          discount: "62.75",
          net: "1442.23",
          vat: "72.11",
          roundOff: "0.00",
          total: "1514.34",
        },
      }),
    );
    assert.equal(values.date.format("YYYY-MM-DD"), "2026-12-14");
    assert.equal(values.partyId, "p1");
    assert.equal(values.reference, "PO-1");
    assert.equal(values.narration, "December order");
    assert.equal(values.roundOff, "");
    assert.deepEqual(values.lines, [
      {
        itemId: "i1",
        qty: "10",
        rate: "125.50",
        discountPercent: "5",
        taxId: "t5",
      },
      {
        itemId: "i2",
        qty: "2.5",
        rate: "99.99",
        discountPercent: "",
        taxId: "t5",
      },
    ]);
  });

  it("keeps a round off", () => {
    const values = fromVoucher(
      voucher({
        totals: {
          amount: "0.00",
          discount: "0.00",
          net: "0.00",
          vat: "0.00",
          roundOff: "-0.83",
          total: "0.00",
        },
      }),
    );
    assert.equal(values.roundOff, "-0.83");
  });

  it("receipt: account, amount and the invoices it pays", () => {
    const values = fromVoucher(
      voucher({
        type: "RV",
        cashBankAccount: { id: "bank", code: "1010", name: "Bank" },
        allocations: [
          {
            invoiceId: "si1",
            invoiceNumber: "DXB-SI-2026-00001",
            amount: "600.00",
            exchangeRate: "1",
          },
        ],
        totals: {
          amount: "1000.00",
          discount: "0.00",
          net: "1000.00",
          vat: "0.00",
          roundOff: "0.00",
          total: "1000.00",
        },
      }),
    );
    assert.equal(values.cashBankAccountId, "bank");
    assert.equal(values.amount, "1000.00");
    assert.deepEqual(values.allocations, [
      { invoiceId: "si1", amount: "600.00" },
    ]);
  });

  it("journal: one side per row, parties kept", () => {
    const values = fromVoucher(
      voucher({
        type: "JV",
        party: null,
        entries: [
          {
            account: { id: "bank", code: "1010", name: "Bank" },
            party: null,
            description: "Capital in",
            debit: "5000.00",
            credit: "0.00",
          },
          {
            account: { id: "cust", code: "1100", name: "Customers" },
            party: { id: "p1", code: "C001", name: "Al Noor" },
            description: "",
            debit: "0.00",
            credit: "5000.00",
          },
        ],
      }),
    );
    assert.deepEqual(values.entries, [
      {
        accountId: "bank",
        partyId: null,
        description: "Capital in",
        debit: "5000.00",
        credit: "",
      },
      {
        accountId: "cust",
        partyId: "p1",
        description: "",
        debit: "",
        credit: "5000.00",
      },
    ]);
  });

  it("round-trips: the form gives back the body that made the voucher", () => {
    const values = fromVoucher(
      voucher({
        type: "RV",
        cashBankAccount: { id: "bank", code: "1010", name: "Bank" },
        allocations: [
          {
            invoiceId: "si1",
            invoiceNumber: "DXB-SI-2026-00001",
            amount: "600.00",
            exchangeRate: "1",
          },
        ],
        totals: {
          amount: "1000.00",
          discount: "0.00",
          net: "1000.00",
          vat: "0.00",
          roundOff: "0.00",
          total: "1000.00",
        },
      }),
    );
    assert.deepEqual(toVoucherInput("RV", values, { version: 3 }), {
      type: "RV",
      date: "2026-12-14",
      reference: "PO-1",
      narration: "December order",
      post: false,
      version: 3,
      partyId: "p1",
      cashBankAccountId: "bank",
      amount: "1000.00",
      allocations: [{ invoiceId: "si1", amount: "600.00" }],
    });
  });
});

describe("allocations", () => {
  const base = fromVoucher(
    voucher({
      type: "RV",
      cashBankAccount: { id: "bank", code: "1010", name: "Bank" },
    }),
  );

  it("sends only invoices with an amount, cleaned", () => {
    const input = toVoucherInput("RV", {
      ...base,
      amount: "1,500",
      allocations: [
        { invoiceId: "si1", amount: "1,000" },
        { invoiceId: "si2", amount: "" },
        { invoiceId: "si3", amount: "0" },
      ],
    });
    assert.ok(input && "allocations" in input);
    assert.deepEqual(input.allocations, [{ invoiceId: "si1", amount: "1000" }]);
  });

  it("leaves them out of the preview: they don't change the ledger", () => {
    const input = toVoucherInput(
      "RV",
      {
        ...base,
        amount: "100",
        allocations: [{ invoiceId: "si1", amount: "100" }],
      },
      { preview: true },
    );
    assert.ok(input);
    assert.equal("allocations" in input, false);
  });

  it("adds up exactly, ignoring blanks", () => {
    assert.equal(
      allocationTotal([
        { invoiceId: "a", amount: "0.10" },
        { invoiceId: "b", amount: "0.20" },
        { invoiceId: "c", amount: "" },
        { invoiceId: "d", amount: "1,000" },
      ]),
      100030n,
    );
  });
});

describe("fromVoucher: foreign-currency vouchers", () => {
  it("keeps the rate when the voucher is in another currency than the base", () => {
    const values = fromVoucher(
      voucher({ currency: "USD", exchangeRate: "3.6725" }),
      "AED",
    );
    assert.equal(values.exchangeRate, "3.6725");
  });

  it("leaves the rate empty for a base-currency voucher", () => {
    assert.equal(fromVoucher(voucher({}), "AED").exchangeRate, "");
    assert.equal(
      fromVoucher(voucher({ currency: null, exchangeRate: "1" }), "AED")
        .exchangeRate,
      "",
    );
  });
});
