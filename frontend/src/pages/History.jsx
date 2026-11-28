import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { SEVERITY_STYLES } from "../components/severityStyles";
import { API, apiFetch } from "../api";

const LEVELS = [4, 3, 2, 1, 0]; // most serious first

const FOLLOW_STYLE = {
  green: "bg-green-100 text-green-800",
  yellow: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-800",
};

function PatientTable({ rows, t, formatDate, onView, onReport, onDelete }) {
  return (
    <div className="mt-3 overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-sm">
      <table className="w-full text-sm text-left">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th className="px-4 py-3">{t("hist.name")}</th>
            <th className="px-4 py-3">{t("hist.phone")}</th>
            <th className="px-4 py-3">{t("hist.id")}</th>
            <th className="px-4 py-3">{t("hist.date")}</th>
            <th className="px-4 py-3">{t("hist.confidence")}</th>
            <th className="px-4 py-3">{t("hist.followup")}</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((s) => (
            <tr key={s.id}>
              <td className="px-4 py-3 font-medium text-slate-900">
                {s.patient_name || <span className="text-slate-400">{t("hist.noName")}</span>}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{s.patient_phone}</td>
              <td className="px-4 py-3 font-mono">{s.id}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatDate(s.created_at)}</td>
              <td className="px-4 py-3">{Math.round(s.confidence * 100)}%</td>
              <td className="px-4 py-3">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${FOLLOW_STYLE[s.recommendation_level]}`}>
                  {t(`hist.follow.${s.recommendation_level}`)}
                </span>
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                <button onClick={() => onView(s)} className="text-teal-700 font-semibold hover:underline">
                  {t("hist.view")}
                </button>
                <button onClick={() => onReport(s)} className="text-teal-700 font-semibold hover:underline">
                  {t("hist.report")}
                </button>
                <button onClick={() => onDelete(s)} className="text-red-600 font-semibold hover:underline">
                  {t("hist.delete")}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function History() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ok | error
  const [query, setQuery] = useState("");
  const [filterLevel, setFilterLevel] = useState(null);

  useEffect(() => {
    apiFetch("/api/history")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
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

  function openResult(s) {
    navigate("/results", {
      state: {
        fromHistory: true,
        result: {
          ...s,
          imageUrl: `${API}/api/history/${s.id}/image/original`,
          heatmap: `${API}/api/history/${s.id}/image/heatmap`,
        },
      },
    });
  }

  async function remove(s) {
    if (!window.confirm(t("hist.confirmDelete"))) return;
    const res = await apiFetch(`/api/history/${s.id}`, { method: "DELETE" });
    if (res.ok) setItems((list) => list.filter((x) => x.id !== s.id));
  }

  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (s) =>
      !q ||
      (s.patient_name || "").toLowerCase().includes(q) ||
      (s.patient_phone || "").includes(q) ||
      s.id.toLowerCase().includes(q)
  );
  const count = (level) => shown.filter((s) => s.prediction === level).length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-teal-800">{t("hist.title")}</h1>
      <p className="mt-1 text-sm text-slate-600">{t("hist.subtitle")}</p>

      <div className="mt-4 relative max-w-md">
        <Search size={18} className="absolute left-3 top-2.5 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("hist.search")}
          className="w-full border border-slate-300 rounded-lg pl-10 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      {status === "loading" && <p className="mt-6 text-slate-500">{t("hist.loading")}</p>}
      {status === "error" && (
        <div className="mt-6 p-3 bg-red-100 text-red-700 rounded">{t("hist.error")}</div>
      )}
      {status === "ok" && items.length === 0 && (
        <p className="mt-6 text-slate-500">{t("hist.empty")}</p>
      )}

      {status === "ok" && items.length > 0 && (
        <>
          {/* Summary boxes: one per category */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {LEVELS.map((l) => (
              <button
                key={l}
                onClick={() => setFilterLevel(filterLevel === l ? null : l)}
                className={`text-left bg-white rounded-xl border-2 p-4 transition ${SEVERITY_STYLES[l].border} ${
                  filterLevel === l ? "ring-2 ring-offset-2 ring-teal-600" : "hover:bg-slate-50"
                }`}
              >
                <span className={`inline-block h-3 w-3 rounded-full ${SEVERITY_STYLES[l].dot}`}></span>
                <p className="mt-2 text-2xl font-bold text-slate-900">{count(l)}</p>
                <p className="text-sm text-slate-600">{t(`sev.${l}.name`)}</p>
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
            <span>{t("hist.summary")}</span>
            {filterLevel !== null && (
              <button
                onClick={() => setFilterLevel(null)}
                className="text-teal-700 font-semibold hover:underline"
              >
                {t("hist.all")}
              </button>
            )}
          </div>

          {shown.length === 0 && <p className="mt-6 text-slate-500">{t("hist.noMatch")}</p>}

          {/* One section per category, most serious first */}
          {LEVELS.filter((l) => filterLevel === null || filterLevel === l).map((l) => {
            const rows = shown.filter((s) => s.prediction === l);
            if (rows.length === 0) return null;
            return (
              <section key={l} className="mt-8">
                <div className="flex items-center gap-3">
                  <span className={`h-3 w-3 rounded-full ${SEVERITY_STYLES[l].dot}`}></span>
                  <h2 className="text-lg font-bold text-slate-900">{t(`hist.g.${l}`)}</h2>
                  <span className="text-sm text-slate-500">({rows.length})</span>
                </div>
                <PatientTable
                  rows={rows}
                  t={t}
                  formatDate={formatDate}
                  onView={openResult}
                  onReport={(s) => navigate(`/report/${s.id}`)}
                  onDelete={remove}
                />
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}

export default History;