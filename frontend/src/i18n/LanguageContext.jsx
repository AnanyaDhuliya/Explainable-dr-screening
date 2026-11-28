import { createContext, useContext, useEffect, useState } from "react";
import { translations } from "./translations";
import { extra } from "./extra";
import { resultsText } from "./results";
import { historyText } from "./history";
import { explainText } from "./explain";
import { patientText } from "./patient";
import { authText } from "./auth";

// later files override earlier keys
const dictionary = {
  en: {
    ...translations.en, ...extra.en, ...resultsText.en, ...historyText.en,
    ...explainText.en, ...patientText.en, ...authText.en,
  },
  hi: {
    ...translations.hi, ...extra.hi, ...resultsText.hi, ...historyText.hi,
    ...explainText.hi, ...patientText.hi, ...authText.hi,
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem("lang") || "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("lang", lang);
    } catch {
      // ignore if storage is unavailable
    }
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (key) => dictionary[lang][key] ?? dictionary.en[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  return useContext(LanguageContext);
}