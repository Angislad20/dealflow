import { createSignal } from "solid-js";

export type Theme = "light" | "dark";

const STORAGE_KEY = "dealflow-theme";

function getInitialTheme(): Theme {
  if (typeof window === "undefined") {
    return "light";
  }
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  return "light";
}

function applyThemeToDocument(theme: Theme): void {
  if (typeof document === "undefined") {
    return;
  }
  document.documentElement.classList.toggle("dark", theme === "dark");
}

const initialTheme = getInitialTheme();
const [theme, setThemeSignal] = createSignal<Theme>(initialTheme);

applyThemeToDocument(initialTheme);

export function setTheme(next: Theme): void {
  setThemeSignal(next);
  applyThemeToDocument(next);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, next);
  }
}

export function toggleTheme(): void {
  setTheme(theme() === "light" ? "dark" : "light");
}

export { theme };
