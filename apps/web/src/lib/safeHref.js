// Links shown on public pages come from users: allow only http(s), mailto and tel.
// A bare domain ("linkedin.com/in/x") gets https://. Anything else (javascript:, data:) renders no link.
export function safeHref(value) {
  const v = String(value || "").trim();
  if (!v) return undefined;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(v);
  if (!scheme) return `https://${v}`;
  return ["http", "https", "mailto", "tel"].includes(scheme[1].toLowerCase()) ? v : undefined;
}
