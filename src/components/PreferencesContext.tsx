"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { STRINGS, type Lang } from "@/lib/i18n/content";

type Theme = "light" | "dark";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  t: (key: string) => string;
};

const PreferencesContext = createContext<Ctx | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    const l = (localStorage.getItem("sm_lang") as Lang) || "en";
    const th = (localStorage.getItem("sm_theme") as Theme) || "light";
    setLangState(l);
    setThemeState(th);
    document.documentElement.classList.toggle("dark", th === "dark");
    document.documentElement.lang = l === "sw" ? "sw" : "en";
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("sm_lang", l);
    document.documentElement.lang = l === "sw" ? "sw" : "en";
  };
  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem("sm_theme", t);
    document.documentElement.classList.toggle("dark", t === "dark");
  };

  const t = (key: string) => {
    const dict = STRINGS[lang] as Record<string, string>;
    return dict?.[key] ?? key;
  };

  return (
    <PreferencesContext.Provider value={{ lang, setLang, theme, setTheme, t }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePrefs() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePrefs must be used within PreferencesProvider");
  return ctx;
}