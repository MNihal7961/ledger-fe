import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { splitFieldErrors, toNamePath } from "./fieldPaths.ts";

describe("toNamePath", () => {
  it("turns the server's dotted paths into form name paths", () => {
    assert.deepEqual(toNamePath("lines.1.itemId"), ["lines", 1, "itemId"]);
    assert.deepEqual(toNamePath("entries.0.partyId"), [
      "entries",
      0,
      "partyId",
    ]);
    assert.deepEqual(toNamePath("partyId"), ["partyId"]);
  });
});

describe("splitFieldErrors", () => {
  const isField = (path: (string | number)[]) =>
    ["date", "partyId", "roundOff"].includes(String(path[0])) ||
    (path[0] === "lines" && typeof path[1] === "number");

  it("puts field errors on fields and keeps the rest for a summary", () => {
    const { onFields, other } = splitFieldErrors(
      {
        date: "The books are locked up to 2026-03-31",
        "lines.1.itemId": "Item is inactive",
        lines: "The voucher total must be more than 0",
        entries: "Debit and credit must be equal",
      },
      isField,
    );
    assert.deepEqual(onFields, [
      { name: ["date"], errors: ["The books are locked up to 2026-03-31"] },
      { name: ["lines", 1, "itemId"], errors: ["Item is inactive"] },
    ]);
    assert.deepEqual(other, [
      "The voucher total must be more than 0",
      "Debit and credit must be equal",
    ]);
  });

  it("is empty for no errors", () => {
    assert.deepEqual(splitFieldErrors({}, isField), {
      onFields: [],
      other: [],
    });
  });
});

describe("splitFieldErrors: formatting", () => {
  it("passes every message through the formatter, on fields or not", () => {
    const { onFields, other } = splitFieldErrors(
      { partyId: "over 100", lines: "too few" },
      (path) => path[0] === "partyId",
      (message) => message.toUpperCase(),
    );
    assert.deepEqual(onFields, [{ name: ["partyId"], errors: ["OVER 100"] }]);
    assert.deepEqual(other, ["TOO FEW"]);
  });
});
