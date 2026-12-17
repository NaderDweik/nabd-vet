// Night mode choice: a saved light or dark setting wins, otherwise the device setting is used. Pure, no DOM.
export type Theme = 'light' | 'dark';

export function isTheme(x: unknown): x is Theme {
  return x === 'light' || x === 'dark';
}

/** The theme to show. Anything that is not a saved light or dark value (missing, junk, a bad type) falls back to the system. */
export function resolve(stored: unknown, systemDark: boolean): Theme {
  if (isTheme(stored)) return stored;
  return systemDark ? 'dark' : 'light';
}

export function toggle(t: Theme): Theme {
  return t === 'dark' ? 'light' : 'dark';
}
