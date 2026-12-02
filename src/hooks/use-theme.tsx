import { useCallback, useEffect, useState } from "react";

export type AppTheme = "dark";

function applyThemeToDom() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.remove("light");
  root.classList.add("dark");
  root.setAttribute("data-theme", "dark");
}

export function useTheme() {
  const [theme] = useState<AppTheme>("dark");

  useEffect(() => {
    applyThemeToDom();
  }, []);

  const setTheme = useCallback((_next: AppTheme) => {
    applyThemeToDom();
  }, []);

  const toggleTheme = useCallback(() => {
    applyThemeToDom();
  }, []);

  return { theme, setTheme, toggleTheme };
}