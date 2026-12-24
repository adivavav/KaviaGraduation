"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";
export type LangCode = "id" | "en";

interface PreferencesContextValue {
  theme: ThemeMode;
  lang: LangCode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (lang: LangCode) => void;
  toggleLang: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  theme: "light",
  lang: "id",
  setTheme: () => {},
  toggleTheme: () => {},
  setLang: () => {},
  toggleLang: () => {},
});

const THEME_KEY = "kavia_theme";
const LANG_KEY = "kavia_lang";

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [lang, setLangState] = useState<LangCode>("id");

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === "dark" || savedTheme === "light") {
        setThemeState(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      } else {
        document.documentElement.dataset.theme = "light";
      }

      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === "en" || savedLang === "id") {
        setLangState(savedLang);
        document.documentElement.lang = savedLang;
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Ignore
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  const setLang = (next: LangCode) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // Ignore
    }
  };

  const toggleLang = () => {
    setLang(lang === "id" ? "en" : "id");
  };

  return (
    <PreferencesContext.Provider
      value={{ theme, lang, setTheme, toggleTheme, setLang, toggleLang }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
