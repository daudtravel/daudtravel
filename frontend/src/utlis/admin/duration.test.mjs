import assert from "node:assert/strict";
import test from "node:test";
import { stayLength } from "./duration.ts";

test("1–8 January is 7 nights and 8 days", () => {
  assert.deepEqual(stayLength("2027-01-01", "2027-01-08"), {
    nights: 7,
    days: 8,
  });
});

test("the same day is one day without a night", () => {
  assert.deepEqual(stayLength("2027-01-01", "2027-01-01"), {
    nights: 0,
    days: 1,
  });
});

test("counts across the new year and a clock change", () => {
  assert.equal(stayLength("2026-12-30", "2027-01-02")?.nights, 3);
  assert.equal(stayLength("2027-03-27", "2027-03-29")?.nights, 2);
});

test("nothing to count without two dates in order", () => {
  assert.equal(stayLength("2027-01-01", null), null);
  assert.equal(stayLength("", "2027-01-01"), null);
  assert.equal(stayLength("2026-12-26", "2026-11-28"), null);
});
