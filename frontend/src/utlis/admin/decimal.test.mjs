import assert from "node:assert/strict";
import { test } from "node:test";
import { decimalText, parseDecimal } from "./decimal.ts";

/** Types a text key by key, the way DecimalInput handles it. */
function type(keys, value = null) {
  let draft = null;
  for (const key of keys) {
    const next = decimalText(draft, value) + key;
    const parsed = parseDecimal(next);
    if (parsed === undefined) continue;
    draft = next;
    value = parsed;
  }
  return { value, shown: decimalText(draft, value) };
}

test("typing 12.5 gives 12.5, not 125", () => {
  assert.deepEqual(type("12.5"), { value: 12.5, shown: "12.5" });
  assert.deepEqual(type("7,5"), { value: 7.5, shown: "7,5" });
  assert.deepEqual(type("0.05"), { value: 0.05, shown: "0.05" });
  assert.deepEqual(type(".5"), { value: 0.5, shown: ".5" });
  assert.deepEqual(type("12.50"), { value: 12.5, shown: "12.50" });
});

test("letters, a sign, a second separator and a third decimal are ignored", () => {
  assert.equal(type("1a2").value, 12);
  assert.equal(type("-5").value, 5);
  assert.equal(type("1.2.3").value, 1.23);
  assert.equal(type("9.999").value, 9.99);
});

test("ambiguous pasted text is refused instead of misread", () => {
  assert.equal(parseDecimal("1,200"), undefined);
  assert.equal(parseDecimal("1,200.50"), undefined);
  assert.equal(parseDecimal("1 200"), 1200);
});

test("an empty box is null, not zero", () => {
  assert.equal(parseDecimal(""), null);
  assert.equal(parseDecimal("."), null);
  assert.equal(parseDecimal("0"), 0);
});

test("a value set from outside replaces the typed text", () => {
  assert.equal(decimalText("12.", 80), "80");
  assert.equal(decimalText("12.", null), "");
  assert.equal(decimalText(null, 12.5), "12.5");
});
