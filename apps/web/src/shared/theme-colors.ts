/**
 * The tokens of globals.css for places that cannot read CSS variables:
 * the manifest, the color of the browser bar, and the offline page.
 */
export const LIGHT = {
  background: "#f6f7f7",
  surface: "#ffffff",
  foreground: "#172121",
  primary: "#0f6b66",
  onPrimary: "#ffffff",
};

export const DARK: typeof LIGHT = {
  background: "#101616",
  surface: "#182020",
  foreground: "#e8eeee",
  primary: "#6fd0c8",
  onPrimary: "#06201e",
};
