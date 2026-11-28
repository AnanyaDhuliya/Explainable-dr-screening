import { createContext, useContext, useState } from "react";

const AppStateContext = createContext(null);

// Keeps the chosen file and the latest result alive while you move between pages
export function AppStateProvider({ children }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);

  return (
    <AppStateContext.Provider
      value={{ file, setFile, preview, setPreview, result, setResult }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppState() {
  return useContext(AppStateContext);
}