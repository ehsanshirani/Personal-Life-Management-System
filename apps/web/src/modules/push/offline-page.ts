import messages from "@plms/shared/messages";
import { DARK, LIGHT } from "@/shared/theme-colors";

const t = messages.app.offline;

const tokens = (colors: typeof LIGHT) =>
  `--background: ${colors.background}; --foreground: ${colors.foreground}; --primary: ${colors.primary}; --on-primary: ${colors.onPrimary};`;

/**
 * A complete page in one string. It is shown without a network, so it may not
 * refer to any other file.
 */
export function offlinePage(): string {
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="${LIGHT.background}">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${DARK.background}">
<title>${t.title} | ${messages.app.name}</title>
<style>
:root { color-scheme: light dark; ${tokens(LIGHT)} }
@media (prefers-color-scheme: dark) { :root { ${tokens(DARK)} } }
body { margin: 0; min-height: 100dvh; display: grid; place-content: center; justify-items: center; box-sizing: border-box; padding: 1rem; text-align: center; line-height: 1.7; font-family: Vazirmatn, system-ui, sans-serif; background: var(--background); color: var(--foreground); }
h1 { margin: 0; font-size: 1.25rem; }
p { margin: 0.5rem 0 1.5rem; }
button { min-height: 2.75rem; padding: 0 1.25rem; border: 0; border-radius: 0.5rem; font: inherit; font-weight: 500; cursor: pointer; background: var(--primary); color: var(--on-primary); }
button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
</style>
</head>
<body>
<main>
<h1>${t.title}</h1>
<p>${t.body}</p>
<button type="button" onclick="location.reload()">${messages.common.retry}</button>
</main>
</body>
</html>`;
}
