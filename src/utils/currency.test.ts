import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  foreignPrice,
  fromBaseMinor,
  isForeign,
  isValidRate,
  toBaseMinor,
  toMicros,
} from "./currency.ts";

describe("toMicros / isValidRate", () => {
  it("reads up to 6 whole digits and 6 decimals, as millionths", () => {
    assert.equal(toMicros("3.6725"), 3_672_500n);
    assert.equal(toMicros("1"), 1_000_000n);
    assert.equal(toMicros("0.000001"), 1n);
    assert.equal(toMicros(" 3.67 "), 3_670_000n);
  });

  it("refuses zero, negatives, too many digits and text", () => {
    for (const bad of [
      "0",
      "0.000000",
      "-1",
      "1.1234567",
      "1234567",
      "",
      "abc",
      "1,5",
    ]) {
      assert.equal(toMicros(bad), null, bad);
      assert.equal(isValidRate(bad), false, bad);
    }
    assert.equal(isValidRate("3.6725"), true);
  });
});

describe("toBaseMinor: foreign → base, rounded half-up like the server", () => {
  it("converts at the rate", () => {
    // USD 100.00 at 3.6725 = AED 367.25
    assert.equal(toBaseMinor(10_000n, "3.6725"), 36_725n);
  });

  it("rounds half a fil up, and away from zero for negatives", () => {
    // 0.01 × 1.5 = 0.015 → 0.02
    assert.equal(toBaseMinor(1n, "1.5"), 2n);
    assert.equal(toBaseMinor(-1n, "1.5"), -2n);
    // 0.01 × 1.4 = 0.014 → 0.01
    assert.equal(toBaseMinor(1n, "1.4"), 1n);
  });

  it("is null for a rate that isn't valid", () => {
    assert.equal(toBaseMinor(100n, ""), null);
  });
});

describe("fromBaseMinor: base → foreign (item prices)", () => {
  it("divides by the rate, rounded half-up", () => {
    // AED 50.00 at 3.6725 = USD 13.6147… → 13.61
    assert.equal(fromBaseMinor(5_000n, "3.6725"), 1_361n);
    // AED 0.05 at 2 = 0.025 → 0.03
    assert.equal(fromBaseMinor(5n, "2"), 3n);
  });
});

describe("foreignPrice", () => {
  it("turns an item's base price into the party's currency", () => {
    assert.equal(foreignPrice("50.00", "3.6725"), "13.61");
  });

  it("is null until there is a valid rate", () => {
    assert.equal(foreignPrice("50.00", ""), null);
    assert.equal(foreignPrice("50.00", "0"), null);
  });
});

describe("isForeign", () => {
  it("is true only for another currency than the base", () => {
    assert.equal(isForeign("USD", "AED"), true);
    assert.equal(isForeign("AED", "AED"), false);
    assert.equal(isForeign(null, "AED"), false);
    assert.equal(isForeign(undefined, "AED"), false);
  });
});
