import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { useAuth } from "../state/AuthContext";

const ROLES = ["doctor", "nurse", "health_worker"];

function Login() {
  const { t } = useLanguage();
  const { user, login, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const goTo = location.state?.from || "/screening";

  const [mode, setMode] = useState("login"); // login | signup
  const [form, setForm] = useState({
    name: "", hospital: "", role: "doctor", email: "", password: "", code: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={goTo} replace />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res =
      mode === "login" ? await login(form.email, form.password) : await signup(form);
    setBusy(false);
    if (res.ok) navigate(goTo, { replace: true });
    else setError(`err.${res.code}`);
  }

  const input =
    "mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500";
  const label = "block text-sm text-slate-700";

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center gap-2 text-teal-800">
          <ShieldCheck size={24} />
          <h1 className="text-xl font-bold">
            {mode === "login" ? t("auth.login") : t("auth.signup")}
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-600">{t("auth.intro")}</p>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          {mode === "signup" && (
            <>
              <label className={label}>
                {t("auth.name")}
                <input className={input} value={form.name} onChange={set("name")} maxLength={80} autoComplete="name" />
              </label>
              <label className={label}>
                {t("auth.hospital")}
                <input className={input} value={form.hospital} onChange={set("hospital")} maxLength={100} />
              </label>
              <label className={label}>
                {t("auth.role")}
                <select className={input} value={form.role} onChange={set("role")}>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{t(`auth.role.${r}`)}</option>
                  ))}
                </select>
              </label>
            </>
          )}

          <label className={label}>
            {t("auth.email")}
            <input type="email" className={input} value={form.email} onChange={set("email")} autoComplete="email" />
          </label>

          <label className={label}>
            {t("auth.password")}
            <input
              type="password"
              className={input}
              value={form.password}
              onChange={set("password")}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
            {mode === "signup" && <span className="text-xs text-slate-500">{t("auth.pwHint")}</span>}
          </label>

          {mode === "signup" && (
            <label className={label}>
              {t("auth.code")}
              <input type="password" className={input} value={form.code} onChange={set("code")} autoComplete="off" />
              <span className="text-xs text-slate-500">{t("auth.codeHelp")}</span>
            </label>
          )}

          {error && <div className="p-3 bg-red-100 text-red-700 rounded text-sm">{t(error)}</div>}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-teal-700 text-white py-2.5 rounded-lg font-semibold hover:bg-teal-800 disabled:opacity-50"
          >
            {busy ? t("auth.working") : mode === "login" ? t("auth.submitLogin") : t("auth.submitSignup")}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError("");
          }}
          className="mt-4 text-sm text-teal-700 font-semibold hover:underline"
        >
          {mode === "login" ? t("auth.toSignup") : t("auth.toLogin")}
        </button>
      </div>
    </div>
  );
}

export default Login;