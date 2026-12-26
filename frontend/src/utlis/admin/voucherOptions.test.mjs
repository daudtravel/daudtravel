import assert from "node:assert/strict";
import { test } from "node:test";
import { parseVoucherOptions, VOUCHER_OPTIONS } from "./voucherOptions.ts";

const allOff = Object.fromEntries(VOUCHER_OPTIONS.map((o) => [o, false]));

test("everything is off until it is switched on", () => {
  assert.deepEqual(parseVoucherOptions(null), allOff);
  assert.deepEqual(parseVoucherOptions("{}"), allOff);
});

test("a damaged or foreign value never switches anything on", () => {
  for (const stored of ["{", "null", "true", '"notes"', '{"notes":"yes"}']) {
    assert.deepEqual(parseVoucherOptions(stored), allOff);
  }
});

test("a saved choice is kept, unknown keys are dropped", () => {
  assert.deepEqual(parseVoucherOptions('{"fxRate":true,"profit":true}'), {
    ...allOff,
    fxRate: true,
  });
});
