import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { Eye, Menu, X, Languages, LogOut, LogIn } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { useAuth } from "../state/AuthContext";
import { useAppState } from "../state/AppState";

const links = [
  { to: "/", key: "nav.home" },
  { to: "/screening", key: "nav.screening", auth: true },
  { to: "/results", key: "nav.results", auth: true },
  { to: "/history", key: "nav.history", auth: true },
  { to: "/about", key: "nav.about" },
];

const linkClass = ({ isActive }) =>
  `px-3 py-2 rounded-md text-sm font-medium transition ${
    isActive
      ? "bg-teal-50 text-teal-700"
      : "text-slate-600 hover:text-teal-700 hover:bg-slate-100"
  }`;

function Navbar() {
  const [open, setOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();
  const { user, logout } = useAuth();
  const { setFile, setPreview, setResult } = useAppState();
  const navigate = useNavigate();

  const visible = links.filter((l) => !l.auth || user);

  async function handleLogout() {
    await logout();
    // clear patient data held in memory
    setFile(null);
    setPreview(null);
    setResult(null);
    setOpen(false);
    navigate("/login");
  }

  return (
    <header className="print:hidden sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-slate-900">
          <span className="bg-teal-600 text-white p-1.5 rounded-lg">
            <Eye size={20} />
          </span>
          DR Screen <span className="text-teal-600">AI</span>
        </Link>

        <nav className="hidden md:flex gap-1">
          {visible.map((link) => (
            <NavLink key={link.to} to={link.to} className={linkClass}>
              {t(link.key)}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {user && (
            <span className="hidden lg:block text-sm text-slate-600 max-w-40 truncate">
              {user.name}
            </span>
          )}

          <button
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            className="flex items-center gap-1.5 border border-slate-300 rounded-md px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
            aria-label="Switch language"
          >
            <Languages size={16} />
            {t("lang.switch")}
          </button>

          {user ? (
            <button
              onClick={handleLogout}
              className="hidden sm:flex items-center gap-1.5 border border-slate-300 rounded-md px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
            >
              <LogOut size={16} /> {t("auth.logout")}
            </button>
          ) : (
            <Link
              to="/login"
              className="hidden sm:flex items-center gap-1.5 bg-teal-600 text-white rounded-md px-3 py-1.5 text-sm font-medium hover:bg-teal-700"
            >
              <LogIn size={16} /> {t("auth.loginBtn")}
            </Link>
          )}

          <button
            className="md:hidden p-2 rounded-md hover:bg-slate-100"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="md:hidden border-t border-slate-200 bg-white px-4 py-2 flex flex-col">
          {visible.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={linkClass}
              onClick={() => setOpen(false)}
            >
              {t(link.key)}
            </NavLink>
          ))}
          {user ? (
            <button
              onClick={handleLogout}
              className="text-left px-3 py-2 text-sm font-medium text-red-600"
            >
              {t("auth.logout")}
            </button>
          ) : (
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="px-3 py-2 text-sm font-medium text-teal-700"
            >
              {t("auth.loginBtn")}
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}

export default Navbar;