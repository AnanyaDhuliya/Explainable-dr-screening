import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { SEVERITY_STYLES } from "../components/severityStyles";

const FOLLOW_STYLE = {
  green: "bg-green-100 text-green-800",
  yellow: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
};

function History() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ok | error

  useEffect(() => {
    fetch("http://127.0.0.1:5000/api/history")
      .then((r) => r.json())
      .then((data) => {
        setItems(data.screenings || []);
        setStatus("ok");
      })
      .catch(() => setStatus("error"));
  }, []);

  function formatDate(iso) {
    return new Date(iso).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-teal-800">{t("hist.title")}</h1>
      <p className="mt-1 text-sm text-slate-600">{t("hist.subtitle")}</p>

      {status === "loading" && <p className="mt-6 text-slate-500">{t("hist.loading")}</p>}
      {status === "error" && (
        <div className="mt-6 p-3 bg-red-100 text-red-700 rounded">{t("hist.error")}</div>
      )}
      {status === "ok" && items.length === 0 && (
        <p className="mt-6 text-slate-500">{t("hist.empty")}</p>
      )}

      {status === "ok" && items.length > 0 && (
        <div className="mt-6 overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">{t("hist.id")}</th>
                <th className="px-4 py-3">{t("hist.date")}</th>
                <th className="px-4 py-3">{t("hist.category")}</th>
                <th className="px-4 py-3">{t("hist.confidence")}</th>
                <th className="px-4 py-3">{t("hist.followup")}</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-mono">{s.id}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(s.created_at)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${SEVERITY_STYLES[s.prediction].badge}`}>
                      {t(`sev.${s.prediction}.name`)}
                    </span>
                  </td>
                  <td className="px-4 py-3">{Math.round(s.confidence * 100)}%</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${FOLLOW_STYLE[s.recommendation_level]}`}>
                      {t(`hist.follow.${s.recommendation_level}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() =>
                        navigate("/results", { state: { result: s, fromHistory: true } })
                      }
                      className="text-teal-700 font-semibold hover:underline"
                    >
                      {t("hist.view")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default History;