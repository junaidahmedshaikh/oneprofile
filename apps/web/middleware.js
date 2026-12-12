// Vercel Routing Middleware: link-preview crawlers (WhatsApp, LinkedIn, X, Slack, Google...) don't run
// JavaScript, so for them /p/:slug gets index.html with the profile's title, description and image.
// People and every other path are passed through untouched; any failure also passes through.

export const config = { matcher: "/p/:path*" };

export const BOT_UA =
  /bot|crawler|spider|facebookexternalhit|whatsapp|telegram|slack|discord|linkedin|twitter|embedly|pinterest|skype|vkshare|redditbot|applebot|bingpreview|googlebot|duckduckbot|yandex/i;

const escapeHtml = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function profileMeta(profile, pageUrl) {
  const name = profile.profileType === "professional" ? profile.title || profile.companyName : profile.companyName || profile.title;
  const title = profile.seo?.metaTitle || [name, profile.headline || profile.designation].filter(Boolean).join(" · ") || "OneProfile";
  const description = (profile.seo?.metaDescription || profile.bio || profile.description || `${name || "This profile"} on OneProfile`).slice(0, 300);
  const image = [profile.coverImageUrl, profile.logoUrl, profile.avatarUrl].find((u) => /^https:\/\//.test(u || ""));
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta property="og:type" content="profile" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(pageUrl)}" />`,
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}" />`,
    image ? `<meta property="og:image" content="${escapeHtml(image)}" />` : "",
    profile.visibility === "unlisted" ? `<meta name="robots" content="noindex" />` : "",
  ];
  return tags.filter(Boolean).join("\n    ");
}

// Replace the default <title> and description with the profile's tags.
export function injectMeta(html, metaTags) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>/i, "")
    .replace(/<\/head>/i, `  ${metaTags}\n  </head>`);
}

function apiBase() {
  const raw = process.env.VITE_API_URL || "";
  if (!raw) return "";
  return raw.endsWith("/api/v1") ? raw : `${raw.replace(/\/$/, "")}/api/v1`;
}

export default async function middleware(request) {
  if (!BOT_UA.test(request.headers.get("user-agent") || "")) return;
  const url = new URL(request.url);
  const slug = url.pathname.split("/")[2];
  const base = apiBase();
  if (!slug || !base) return;

  try {
    const [profileRes, pageRes] = await Promise.all([
      fetch(`${base}/profiles/public/${encodeURIComponent(slug)}`, {
        headers: { "user-agent": request.headers.get("user-agent") || "bot" },
        signal: AbortSignal.timeout(4000), // Render may be cold; crawlers wait a few seconds
      }),
      fetch(new URL("/index.html", url)),
    ]);
    if (!profileRes.ok || !pageRes.ok) return;
    const profile = (await profileRes.json())?.data;
    if (!profile) return;
    const html = injectMeta(await pageRes.text(), profileMeta(profile, `${url.origin}${url.pathname}`));
    return new Response(html, {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" },
    });
  } catch {
    return;
  }
}
