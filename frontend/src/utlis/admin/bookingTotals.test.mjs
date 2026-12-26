import assert from "node:assert/strict";
import { test } from "node:test";
import { computeBookingTotals } from "./bookingTotals.ts";

const lines = [
  { type: "HOTEL", title: "Hotel", salePrice: 999, costPrice: 140 },
  { type: "VEHICLE", title: "Car", costPrice: 60, driverId: "d1" },
];

test("without an agreed price the total is the sum of the lines", () => {
  const totals = computeBookingTotals(lines, []);
  assert.equal(totals.totalPrice, 999);
  assert.equal(totals.profit, 799);
});

test("an agreed price is the total, whatever the lines say", () => {
  const totals = computeBookingTotals(
    lines,
    [
      { kind: "CLIENT_REFERRAL", rate: 10 },
      { kind: "DRIVER_REFERRAL", driverId: "d1", rate: 10 },
    ],
    1200
  );
  assert.equal(totals.totalPrice, 1200);
  assert.deepEqual(totals.commissionAmounts, [120, 6]);
  assert.equal(totals.profit, 874);
});

test("an agreed price of 0 is still an agreed price", () => {
  assert.equal(computeBookingTotals(lines, [], 0).totalPrice, 0);
});
