import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PermissionKey } from "../../interface/auth.ts";
import { voucherActions } from "./voucherActions.ts";

const ALL: PermissionKey[] = [
  "voucher.view",
  "voucher.create",
  "voucher.edit",
  "voucher.post",
  "voucher.cancel",
  "voucher.delete",
];
const canOnly =
  (...keys: PermissionKey[]) =>
  (key: PermissionKey) =>
    keys.includes(key);

describe("voucherActions", () => {
  it("draft: edit, post, delete and copy; never cancel", () => {
    assert.deepEqual(voucherActions("draft", canOnly(...ALL)), {
      edit: true,
      post: true,
      cancel: false,
      delete: true,
      copy: true,
    });
  });

  it("posted: edit and cancel; never post or delete", () => {
    assert.deepEqual(voucherActions("posted", canOnly(...ALL)), {
      edit: true,
      post: false,
      cancel: true,
      delete: false,
      copy: true,
    });
  });

  it("cancelled: only copy", () => {
    assert.deepEqual(voucherActions("cancelled", canOnly(...ALL)), {
      edit: false,
      post: false,
      cancel: false,
      delete: false,
      copy: true,
    });
  });

  it("edits a draft with create, a posted voucher only with edit", () => {
    const clerk = canOnly("voucher.view", "voucher.create");
    assert.equal(voucherActions("draft", clerk).edit, true);
    assert.equal(voucherActions("posted", clerk).edit, false);
    assert.equal(
      voucherActions("posted", canOnly("voucher.view", "voucher.edit")).edit,
      true,
    );
  });

  it("a viewer gets nothing to do", () => {
    const viewer = canOnly("voucher.view");
    for (const status of ["draft", "posted", "cancelled"] as const) {
      assert.deepEqual(voucherActions(status, viewer), {
        edit: false,
        post: false,
        cancel: false,
        delete: false,
        copy: false,
      });
    }
  });
});
