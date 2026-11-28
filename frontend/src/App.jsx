import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "./i18n/LanguageContext";
import { AuthProvider } from "./state/AuthContext";
import { AppStateProvider } from "./state/AppState";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Screening from "./pages/Screening";
import Results from "./pages/Results";
import History from "./pages/History";
import Report from "./pages/Report";
import About from "./pages/About";

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppStateProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/screening" element={<ProtectedRoute><Screening /></ProtectedRoute>} />
                  <Route path="/results" element={<ProtectedRoute><Results /></ProtectedRoute>} />
                  <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
                  <Route path="/report/:id" element={<ProtectedRoute><Report /></ProtectedRoute>} />
                </Routes>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </AppStateProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;