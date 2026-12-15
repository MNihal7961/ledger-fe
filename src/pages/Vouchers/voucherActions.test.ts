import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PermissionKey } from "../../interface/auth.ts";
import { isOwnDraft, voucherActions } from "./voucherActions.ts";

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
      selfApproval: false,
    });
  });

  it("posted: edit and cancel; never post or delete", () => {
    assert.deepEqual(voucherActions("posted", canOnly(...ALL)), {
      edit: true,
      post: false,
      cancel: true,
      delete: false,
      copy: true,
      selfApproval: false,
    });
  });

  it("cancelled: only copy", () => {
    assert.deepEqual(voucherActions("cancelled", canOnly(...ALL)), {
      edit: false,
      post: false,
      cancel: false,
      delete: false,
      copy: true,
      selfApproval: false,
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
        selfApproval: false,
      });
    }
  });

  it("maker–checker: the maker can't post their own draft", () => {
    const accountant = canOnly(...ALL);
    const own = { makerChecker: true, ownDraft: true };
    assert.equal(voucherActions("draft", accountant, own).post, false);
    assert.equal(voucherActions("draft", accountant, own).selfApproval, true);
    // Still edit, delete and copy it.
    assert.equal(voucherActions("draft", accountant, own).edit, true);
    assert.equal(voucherActions("draft", accountant, own).delete, true);
  });

  it("maker–checker: another user posts it", () => {
    const actions = voucherActions("draft", canOnly(...ALL), {
      makerChecker: true,
      ownDraft: false,
    });
    assert.equal(actions.post, true);
    assert.equal(actions.selfApproval, false);
  });

  it("maker–checker off: your own draft posts as before", () => {
    const actions = voucherActions("draft", canOnly(...ALL), {
      makerChecker: false,
      ownDraft: true,
    });
    assert.equal(actions.post, true);
    assert.equal(actions.selfApproval, false);
  });

  it("selfApproval only matters to someone who could post", () => {
    const clerk = canOnly("voucher.view", "voucher.create");
    assert.equal(
      voucherActions("draft", clerk, { makerChecker: true, ownDraft: true })
        .selfApproval,
      false,
    );
  });
});

describe("isOwnDraft", () => {
  const me = "u1";
  it("is yours if you created it", () => {
    assert.equal(
      isOwnDraft({ createdBy: { id: me, name: "A" }, updatedBy: null }, me),
      true,
    );
  });
  it("is yours if you were the last to edit it", () => {
    assert.equal(
      isOwnDraft(
        {
          createdBy: { id: "u2", name: "B" },
          updatedBy: { id: me, name: "A" },
        },
        me,
      ),
      true,
    );
  });
  it("isn't yours otherwise, or when nobody is signed in", () => {
    const draft = {
      createdBy: { id: "u2", name: "B" },
      updatedBy: { id: "u3", name: "C" },
    };
    assert.equal(isOwnDraft(draft, me), false);
    assert.equal(isOwnDraft(draft, undefined), false);
  });
});
