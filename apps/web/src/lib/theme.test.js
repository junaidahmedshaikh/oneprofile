import test from "node:test";
import assert from "node:assert/strict";
import { themeStyles } from "./theme.js";

test("themeStyles uses the profile colours and ignores invalid ones", () => {
  assert.match(themeStyles({ primary: "#F97316", accent: "#FACC15" }).bar.backgroundImage, /#F97316, #FACC15/);
  assert.match(themeStyles({ primary: "red;}</style>", accent: "" }).bar.backgroundImage, /#4F8CFF, #22D3EE/);
  assert.match(themeStyles(undefined).cover.backgroundImage, /#0f172a/);
});
