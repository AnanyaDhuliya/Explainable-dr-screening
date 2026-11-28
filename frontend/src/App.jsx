import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "./i18n/LanguageContext";
import { AppStateProvider } from "./state/AppState";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Screening from "./pages/Screening";
import Results from "./pages/Results";
import History from "./pages/History";
import Report from "./pages/Report";
import About from "./pages/About";

function App() {
  return (
    <LanguageProvider>
      <AppStateProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/screening" element={<Screening />} />
                <Route path="/results" element={<Results />} />
                <Route path="/history" element={<History />} />
                <Route path="/report/:id" element={<Report />} />
                <Route path="/about" element={<About />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AppStateProvider>
    </LanguageProvider>
  );
}

export default App;