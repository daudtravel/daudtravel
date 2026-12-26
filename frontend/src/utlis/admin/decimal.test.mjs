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
  assert.equal(type("0.999").value, 0.99);
});

test("three digits after a separator are thousands, typed or pasted", () => {
  for (const text of ["1,200.50", "1.200,50", "1 200,50"]) {
    assert.equal(parseDecimal(text), 1200.5);
    assert.equal(type(text).value, 1200.5);
  }
  assert.deepEqual(type("1,200"), { value: 1200, shown: "1,200" });
  assert.equal(parseDecimal("1.234.567"), 1234567);
  assert.equal(type("12,000.").value, 12000);
});

test("text that fits no way of writing a number is refused", () => {
  assert.equal(parseDecimal("1,200,50"), undefined);
  assert.equal(parseDecimal("0,200"), undefined);
  assert.equal(parseDecimal("1,2005"), undefined);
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
  assert.equal(decimalText(null, 0), "0");
  assert.equal(decimalText("", 0), "");
  assert.equal(decimalText("", 80), "80");
});
