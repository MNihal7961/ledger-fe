import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatAmount } from "./money.ts";

describe("formatAmount", () => {
  it("groups thousands and pads to 2 decimals", () => {
    assert.equal(formatAmount("1250.5"), "1,250.50");
    assert.equal(formatAmount("1566.83"), "1,566.83");
    assert.equal(formatAmount("0"), "0.00");
    assert.equal(formatAmount("1000000"), "1,000,000.00");
  });

  it("keeps a minus sign (round off)", () => {
    assert.equal(formatAmount("-0.83"), "-0.83");
    assert.equal(formatAmount("-1250.5"), "-1,250.50");
  });

  it("leaves text that isn't an amount alone", () => {
    assert.equal(formatAmount("abc"), "abc");
    assert.equal(formatAmount("1.234"), "1.234");
  });
});
