import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { DARK, LIGHT } from "./theme-colors";

const css = readFileSync("src/app/globals.css", "utf8");
const [light, dark] = css.split("prefers-color-scheme: dark");

test.each([
  ["light", LIGHT, light],
  ["dark", DARK, dark],
])("matches the %s tokens of globals.css", (_, colors, block) => {
  for (const [name, color] of Object.entries(colors)) {
    const token = name.replace(
      /[A-Z]/g,
      (letter) => `-${letter.toLowerCase()}`,
    );
    expect(block).toContain(`--${token}: ${color};`);
  }
});
