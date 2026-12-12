import test from "node:test";
import assert from "node:assert/strict";
import { injectMeta, profileMeta, BOT_UA } from "./middleware.js";

const html = `<html><head><meta charset="UTF-8" /><title>OneProfile — Default</title><meta
      name="description"
      content="Default description"
    /></head><body></body></html>`;

test("injects profile title, description and image, escaping user text", () => {
  const meta = profileMeta(
    { companyName: 'Acme "Prints"', headline: "<b>Fast</b>", bio: "We print.", logoUrl: "https://cdn.example.com/l.png" },
    "https://app.example.com/p/acme",
  );
  const out = injectMeta(html, meta);
  assert.ok(!out.includes("Default"), out);
  assert.ok(out.includes("<title>Acme &quot;Prints&quot; · &lt;b&gt;Fast&lt;/b&gt;</title>"), out);
  assert.ok(out.includes('<meta property="og:image" content="https://cdn.example.com/l.png" />'));
  assert.ok(out.includes('<meta property="og:url" content="https://app.example.com/p/acme" />'));
});

test("unlisted profiles get noindex; data: images are skipped", () => {
  const meta = profileMeta({ companyName: "X", visibility: "unlisted", avatarUrl: "data:image/png;base64,AAA" }, "u");
  assert.ok(meta.includes('content="noindex"'));
  assert.ok(!meta.includes("og:image"));
});

test("bot detection covers link-preview crawlers, not browsers", () => {
  assert.ok(BOT_UA.test("WhatsApp/2.23.20 A"));
  assert.ok(BOT_UA.test("facebookexternalhit/1.1"));
  assert.ok(BOT_UA.test("LinkedInBot/1.0"));
  assert.ok(!BOT_UA.test("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 Safari/604.1"));
});
