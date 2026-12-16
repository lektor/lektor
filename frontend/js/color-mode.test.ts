import { before, beforeEach, describe, it } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert";
import { JSDOM } from "jsdom";
import {
  applyColorMode,
  isColorMode,
  loadSavedColorMode,
  resolveColorMode,
} from "./color-mode";
import {
  loadAppSettings,
  saveAppSettings,
  defaultAppSettings,
} from "./context/appsettings-context";

let systemPrefersDark = false;

before(() => {
  const jsdom = new JSDOM(`<!DOCTYPE html>`, { url: "http://localhost/" });
  // @ts-expect-error Assigning jsdom.window to window fails
  global.window = jsdom.window;
  global.document = window.document;
  global.localStorage = window.localStorage;
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes("dark") && systemPrefersDark,
    }) as MediaQueryList;
});

beforeEach(() => {
  localStorage.clear();
  systemPrefersDark = false;
  document.documentElement.removeAttribute("data-bs-theme");
});

describe("color mode", () => {
  it("recognises valid color modes", () => {
    strictEqual(isColorMode("dark"), true);
    strictEqual(isColorMode("system"), true);
    strictEqual(isColorMode("blue"), false);
    strictEqual(isColorMode(undefined), false);
  });

  it("resolves 'system' from the preferred color scheme", () => {
    strictEqual(resolveColorMode("light"), "light");
    strictEqual(resolveColorMode("dark"), "dark");
    strictEqual(resolveColorMode("system"), "light");
    systemPrefersDark = true;
    strictEqual(resolveColorMode("system"), "dark");
    strictEqual(resolveColorMode("light"), "light");
  });

  it("applies the resolved mode to the document", () => {
    applyColorMode("dark");
    strictEqual(document.documentElement.getAttribute("data-bs-theme"), "dark");
    systemPrefersDark = true;
    applyColorMode("system");
    strictEqual(document.documentElement.getAttribute("data-bs-theme"), "dark");
    applyColorMode("light");
    strictEqual(
      document.documentElement.getAttribute("data-bs-theme"),
      "light",
    );
  });

  it("defaults to 'system' when nothing is saved", () => {
    strictEqual(loadSavedColorMode(), "system");
    deepStrictEqual(loadAppSettings(), defaultAppSettings);
  });

  it("loads settings saved by older versions without a color mode", () => {
    localStorage.setItem(
      "com.getlektor--appsettings",
      JSON.stringify({ shortcutKeyMap: {} }),
    );
    strictEqual(loadAppSettings().colorMode, "system");
  });

  it("ignores invalid stored color modes", () => {
    localStorage.setItem(
      "com.getlektor--appsettings",
      JSON.stringify({ shortcutKeyMap: {}, colorMode: "blue" }),
    );
    strictEqual(loadAppSettings().colorMode, "system");
    strictEqual(loadSavedColorMode(), "system");
  });

  it("persists the color mode", () => {
    saveAppSettings({ ...defaultAppSettings, colorMode: "dark" });
    strictEqual(loadAppSettings().colorMode, "dark");
    strictEqual(loadSavedColorMode(), "dark");
  });
});
