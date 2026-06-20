"use client";

import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

// Tema é estado externo (classe `dark` no <html> + localStorage). Lemos via
// useSyncExternalStore para refletir o DOM sem disparar renders em cascata.
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot(): Theme {
  return "dark";
}

export function setTheme(next: Theme) {
  document.documentElement.classList.toggle("dark", next === "dark");

  try {
    localStorage.setItem("theme", next);
  } catch {
    // localStorage indisponível (modo privado): mantém só na sessão atual.
  }

  listeners.forEach((listener) => listener());
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return { theme, setTheme };
}
