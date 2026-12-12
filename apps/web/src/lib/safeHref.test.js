import test from "node:test";
import assert from "node:assert/strict";
import { safeHref } from "./safeHref.js";

test("safeHref allows web, mail and phone links", () => {
  assert.equal(safeHref("https://linkedin.com/in/x"), "https://linkedin.com/in/x");
  assert.equal(safeHref("mailto:a@b.co"), "mailto:a@b.co");
  assert.equal(safeHref("tel:+911234"), "tel:+911234");
  assert.equal(safeHref("  example.com "), "https://example.com");
});

test("safeHref drops script and data links", () => {
  assert.equal(safeHref("javascript:alert(1)"), undefined);
  assert.equal(safeHref(" JavaScript:alert(1)"), undefined);
  assert.equal(safeHref("data:text/html,<b>x</b>"), undefined);
  assert.equal(safeHref(""), undefined);
});
