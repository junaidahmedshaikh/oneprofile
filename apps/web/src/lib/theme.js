// Colours from the profile's chosen theme, for decorative surfaces on public pages.
// Light themes (e.g. Mono) are mixed with navy so white text on them stays readable.
const DEFAULT = { primary: "#4F8CFF", accent: "#22D3EE" };
const hex = (v, fallback) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v : fallback);

export function themeStyles(theme) {
  const primary = hex(theme?.primary, DEFAULT.primary);
  const accent = hex(theme?.accent, DEFAULT.accent);
  const deep = (c, pct) => `color-mix(in srgb, ${c} ${pct}%, #0f172a)`;
  return {
    cover: { backgroundImage: `linear-gradient(120deg, #0f172a 0%, ${deep(primary, 55)} 55%, ${deep(accent, 45)} 100%)` },
    avatar: { backgroundImage: `linear-gradient(45deg, ${deep(primary, 75)}, ${deep(accent, 75)})` },
    bar: { backgroundImage: `linear-gradient(90deg, ${primary}, ${accent})` },
  };
}
