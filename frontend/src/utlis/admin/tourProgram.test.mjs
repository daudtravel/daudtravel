import assert from "node:assert/strict";
import { test } from "node:test";
import { plainDescription, tourProgram } from "./tourProgram.ts";

const rich = JSON.stringify({
  entityMap: {},
  blocks: [
    { type: "header-two", text: "Day 1" },
    { type: "unordered-list-item", text: "Ananuri" },
    { type: "unordered-list-item", text: "Gudauri" },
    { type: "unstyled", text: "" },
    { type: "unstyled", text: "" },
    { type: "unstyled", text: "" },
    { type: "unstyled", text: "Day 2 " },
  ],
});

test("the editor's text becomes plain lines", () => {
  assert.equal(
    plainDescription(rich),
    "Day 1\n• Ananuri\n• Gudauri\n\nDay 2"
  );
});

test("older plain text and odd values survive", () => {
  assert.equal(plainDescription("Just text"), "Just text");
  assert.equal(plainDescription("2027"), "2027");
  assert.equal(plainDescription(null), "");
});

test("places come first, without repeating the starting point", () => {
  assert.equal(
    tourProgram({
      startLocation: "Tbilisi",
      locations: ["Tbilisi", "Kazbegi", " ", "Tbilisi"],
      description: rich,
    }),
    "Tbilisi – Kazbegi – Tbilisi\n\nDay 1\n• Ananuri\n• Gudauri\n\nDay 2"
  );
  assert.equal(tourProgram({ locations: ["Batumi"] }), "Batumi");
  assert.equal(tourProgram(undefined), "");
});
