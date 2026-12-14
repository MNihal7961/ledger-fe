import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatCalendarDate } from "./calendarDate.ts";
import { readableMessage } from "./readableMessage.ts";

describe("readableMessage", () => {
  it("formats amounts in a server message", () => {
    assert.equal(
      readableMessage(
        "This invoice takes Al Noor Trading to 66358.51, over the credit limit of 50000.00",
      ),
      "This invoice takes Al Noor Trading to 66,358.51, over the credit limit of 50,000.00",
    );
  });

  it("formats calendar dates the way the app shows them", () => {
    assert.equal(
      readableMessage("The books are locked up to 2026-12-01"),
      `The books are locked up to ${formatCalendarDate("2026-12-01")}`,
    );
  });

  it("keeps negative amounts and small ones", () => {
    assert.equal(
      readableMessage("Round off -0.83 is allowed, 1.50 is not"),
      "Round off -0.83 is allowed, 1.50 is not",
    );
  });

  it("leaves voucher numbers, codes, quantities and percentages alone", () => {
    const text =
      "DXB-SI-2026-00001 for ITEM-A: qty 2.125 at 5.5% (version 1.2.30)";
    assert.equal(readableMessage(text), text);
  });

  it("leaves amounts that are already formatted alone", () => {
    assert.equal(readableMessage("Over by 1,250.00"), "Over by 1,250.00");
  });
});
