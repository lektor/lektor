/**
 * Light / dark color mode support for the admin UI.
 *
 * The user preference ("light", "dark" or "system") is stored as part of the
 * app settings in localStorage.  The resolved mode is applied by setting
 * Bootstrap's `data-bs-theme` attribute on the <html> element.
 *
 * NOTE: an inline script in lektor/admin/templates/base.html applies the saved
 * mode before the page is painted, to avoid a flash of the wrong theme.  Keep
 * the storage key and the logic there in sync with this module.
 */

export type ColorMode = "light" | "dark" | "system";
export type ResolvedColorMode = "light" | "dark";

export const colorModes: readonly ColorMode[] = ["light", "dark", "system"];

export const defaultColorMode: ColorMode = "system";

// Must match `appSettingsKey` in context/appsettings-context.ts
const appSettingsKey = "com.getlektor--appsettings";

const darkSchemeQuery = "(prefers-color-scheme: dark)";

export function isColorMode(value: unknown): value is ColorMode {
  return colorModes.includes(value as ColorMode);
}

/** Resolve "system" to the color scheme preferred by the browser/OS. */
export function resolveColorMode(mode: ColorMode): ResolvedColorMode {
  if (mode !== "system") {
    return mode;
  }
  return window.matchMedia?.(darkSchemeQuery).matches ? "dark" : "light";
}

/** Apply the given color mode to the document. */
export function applyColorMode(mode: ColorMode): void {
  document.documentElement.setAttribute(
    "data-bs-theme",
    resolveColorMode(mode),
  );
}

/**
 * Read the saved color mode preference from localStorage.
 * Returns the default when nothing (valid) is stored.
 */
export function loadSavedColorMode(): ColorMode {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(appSettingsKey) ?? "null",
    );
    if (
      typeof saved === "object" &&
      saved !== null &&
      "colorMode" in saved &&
      isColorMode(saved.colorMode)
    ) {
      return saved.colorMode;
    }
  } catch {
    // ignore invalid stored settings
  }
  return defaultColorMode;
}

/**
 * Call `callback` whenever the system color scheme preference changes.
 * Returns a function that removes the listener.
 */
export function onSystemColorSchemeChange(callback: () => void): () => void {
  const query = window.matchMedia?.(darkSchemeQuery);
  if (!query) {
    return () => undefined;
  }
  query.addEventListener("change", callback);
  return () => {
    query.removeEventListener("change", callback);
  };
}
