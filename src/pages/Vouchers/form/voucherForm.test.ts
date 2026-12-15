import assert from "node:assert/strict";
import { describe, it } from "node:test";
import dayjs from "dayjs";
import {
  emptyEntry,
  emptyLine,
  initialValues,
  toVoucherInput,
  type VoucherFormValues,
} from "./voucherForm.ts";

const base = (patch: Partial<VoucherFormValues> = {}): VoucherFormValues => ({
  ...initialValues("SI"),
  date: dayjs("2026-12-14"),
  ...patch,
});

describe("toVoucherInput: item vouchers", () => {
  it("sends what was typed, cleaned, and nothing the server owns", () => {
    const input = toVoucherInput(
      "SI",
      base({
        partyId: "p1",
        reference: " PO-1 ",
        lines: [
          {
            itemId: "i1",
            qty: "10",
            rate: "1,255.00",
            discountPercent: "5",
            taxId: "t1",
          },
          {
            itemId: "i2",
            qty: "3",
            rate: "",
            discountPercent: "",
            taxId: undefined,
          },
        ],
        roundOff: "-0.83",
      }),
      { post: true },
    );
    assert.deepEqual(input, {
      type: "SI",
      date: "2026-12-14",
      reference: "PO-1",
      narration: "",
      post: true,
      partyId: "p1",
      lines: [
        {
          itemId: "i1",
          qty: "10",
          rate: "1255.00",
          discountPercent: "5",
          taxId: "t1",
        },
        { itemId: "i2", qty: "3" },
      ],
      roundOff: "-0.83",
    });
  });

  it("previews only complete lines, and nothing without a party", () => {
    const values = base({
      lines: [
        {
          itemId: "i1",
          qty: "2",
          rate: "10",
          discountPercent: "",
          taxId: "t1",
        },
        { itemId: undefined, qty: "1", rate: "", discountPercent: "" },
        { itemId: "i3", qty: "abc", rate: "", discountPercent: "" },
      ],
    });
    assert.equal(toVoucherInput("SI", values, { preview: true }), null);

    const input = toVoucherInput(
      "SI",
      { ...values, partyId: "p1" },
      { preview: true },
    );
    assert.ok(input && "lines" in input);
    assert.deepEqual(
      input.lines.map((line) => line.itemId),
      ["i1"],
    );
  });

  it("previews with no round off while it's not valid", () => {
    const input = toVoucherInput(
      "PI",
      base({
        partyId: "s1",
        lines: [{ ...emptyLine(), itemId: "i1" }],
        roundOff: "-1.50",
      }),
      { preview: true },
    );
    assert.ok(input && "roundOff" in input);
    assert.equal(input.roundOff, "0");
  });
});

describe("toVoucherInput: receipts and payments", () => {
  it("needs a party, an account and an amount to preview", () => {
    const values = base({
      partyId: "p1",
      cashBankAccountId: "cash",
      amount: "",
    });
    assert.equal(toVoucherInput("RV", values, { preview: true }), null);
    assert.equal(
      toVoucherInput("RV", { ...values, amount: "0" }, { preview: true }),
      null,
    );
    assert.deepEqual(
      toVoucherInput("RV", { ...values, amount: "1,000" }, { post: false }),
      {
        type: "RV",
        date: "2026-12-14",
        reference: "",
        narration: "",
        post: false,
        partyId: "p1",
        cashBankAccountId: "cash",
        amount: "1000",
      },
    );
  });
});

describe("toVoucherInput: journals", () => {
  const entries = [
    { ...emptyEntry(), accountId: "bank", debit: "5000" },
    { ...emptyEntry(), accountId: "capital", credit: "5,000" },
  ];

  it("sends each row's one side, and a party only where given", () => {
    const input = toVoucherInput(
      "JV",
      base({
        entries: [
          ...entries,
          {
            ...emptyEntry(),
            accountId: "customers",
            partyId: "p1",
            debit: "1",
          },
          { ...emptyEntry(), accountId: "sales", credit: "1" },
        ],
      }),
      { post: true },
    );
    assert.ok(input && "entries" in input);
    assert.deepEqual(input.entries, [
      { accountId: "bank", partyId: null, description: "", debit: "5000" },
      { accountId: "capital", partyId: null, description: "", credit: "5000" },
      { accountId: "customers", partyId: "p1", description: "", debit: "1" },
      { accountId: "sales", partyId: null, description: "", credit: "1" },
    ]);
  });

  it("previews only when balanced", () => {
    assert.ok(toVoucherInput("JV", base({ entries }), { preview: true }));
    const unbalanced = [entries[0], { ...entries[1], credit: "4999" }];
    assert.equal(
      toVoucherInput("JV", base({ entries: unbalanced }), { preview: true }),
      null,
    );
  });
});

describe("toVoucherInput: before the form has values", () => {
  it("previews nothing from the empty values a form gives before it mounts", () => {
    for (const type of ["SI", "RV", "JV"] as const) {
      assert.equal(
        toVoucherInput(type, {} as VoucherFormValues, { preview: true }),
        null,
      );
    }
  });
});

describe("toVoucherInput: foreign-currency parties", () => {
  const invoice = base({
    partyId: "c3",
    lines: [
      { itemId: "i1", qty: "10", rate: "50", discountPercent: "", taxId: "t1" },
    ],
  });

  it("sends the exchange rate only for a foreign party", () => {
    const foreign = toVoucherInput(
      "SI",
      { ...invoice, exchangeRate: " 3.6725 " },
      { foreign: true },
    );
    assert.ok(foreign && "exchangeRate" in foreign);
    assert.equal(foreign.exchangeRate, "3.6725");

    const local = toVoucherInput(
      "SI",
      { ...invoice, exchangeRate: "3.6725" },
      { foreign: false },
    );
    assert.ok(local);
    assert.equal("exchangeRate" in local, false);
  });

  it("doesn't preview a foreign voucher until the rate is valid", () => {
    for (const rate of ["", "0", "abc"]) {
      assert.equal(
        toVoucherInput(
          "SI",
          { ...invoice, exchangeRate: rate },
          { foreign: true, preview: true },
        ),
        null,
        rate,
      );
    }
    assert.ok(
      toVoucherInput(
        "SI",
        { ...invoice, exchangeRate: "3.67" },
        { foreign: true, preview: true },
      ),
    );
  });

  it("previews a foreign receipt with its invoice links: each clears at its own rate", () => {
    const receipt = base({
      partyId: "c3",
      cashBankAccountId: "bank",
      amount: "100",
      exchangeRate: "3.68",
      allocations: [
        { invoiceId: "inv1", amount: "100" },
        { invoiceId: "inv2", amount: "" },
      ],
    });
    const foreign = toVoucherInput("RV", receipt, {
      foreign: true,
      preview: true,
    });
    assert.ok(foreign && "allocations" in foreign);
    assert.deepEqual(foreign.allocations, [
      { invoiceId: "inv1", amount: "100" },
    ]);
    assert.equal(foreign.exchangeRate, "3.68");

    // In the base currency the links don't change the ledger: left out as before.
    const local = toVoucherInput("RV", receipt, { preview: true });
    assert.ok(local);
    assert.equal("allocations" in local, false);
  });
});
