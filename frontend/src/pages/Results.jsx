import { Link, useLocation } from "react-router-dom";
import { AlertTriangle, CheckCircle2, CalendarClock, ArrowLeft } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { useAppState } from "../state/AppState";
import { SEVERITY_STYLES } from "../components/severityStyles";

const ADVICE = {
  green: { Icon: CheckCircle2, box: "bg-green-50 border-green-300 text-green-900" },
  yellow: { Icon: CalendarClock, box: "bg-amber-50 border-amber-300 text-amber-900" },
  red: { Icon: AlertTriangle, box: "bg-red-50 border-red-300 text-red-900" },
};

function Results() {
  const { t } = useLanguage();
  const { state } = useLocation();
  const { result: latest } = useAppState();

  // An old screening opened from History, otherwise the latest result
  const fromHistory = Boolean(state?.fromHistory);
  const result = state?.result ?? latest;

  if (!result) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-slate-600">{t("res.none")}</p>
        <Link
          to="/screening"
          className="mt-6 inline-block bg-teal-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-teal-700"
        >
          {t("res.goScreen")}
        </Link>
      </div>
    );
  }

  const style = SEVERITY_STYLES[result.prediction];
  const advice = ADVICE[result.recommendation_level];
  const percent = Math.round(result.confidence * 100);
  const screeningId = result.screening_id ?? result.id;
  const hasImages = Boolean(result.imageUrl && result.heatmap);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-teal-800">{t("res.title")}</h1>
      {screeningId && (
        <p className="mt-1 text-sm text-slate-500">
          {t("hist.id.label")}: {screeningId}
        </p>
      )}

      {hasImages ? (
        <>
          <div className="mt-6 grid md:grid-cols-2 gap-6">
            <figure className="bg-white rounded-xl border border-slate-200 p-4 text-center shadow-sm">
              <img src={result.imageUrl} alt={t("res.original")} className="mx-auto max-h-72 rounded" />
              <figcaption className="mt-2 text-sm font-medium text-slate-700">{t("res.original")}</figcaption>
            </figure>
            <figure className="bg-white rounded-xl border border-slate-200 p-4 text-center shadow-sm">
              <img src={result.heatmap} alt={t("res.heatmap")} className="mx-auto max-h-72 rounded" />
              <figcaption className="mt-2 text-sm font-medium text-slate-700">{t("res.heatmap")}</figcaption>
            </figure>
          </div>
          <p className="mt-2 text-xs text-slate-500">{t("res.heatmapNote")}</p>
        </>
      ) : (
        <p className="mt-4 text-sm text-slate-500 bg-slate-100 rounded-lg p-3">{t("hist.noImage")}</p>
      )}

      <div className={`mt-6 bg-white rounded-xl border-2 ${style.border} p-6`}>
        <p className="text-sm text-slate-500">{t("res.predicted")}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${style.badge}`}>
            {t("sev.level")} {result.prediction}
          </span>
          <h2 className="text-2xl font-bold text-slate-900">{t(`sev.${result.prediction}.name`)}</h2>
        </div>

        <p className="mt-4 text-sm text-slate-500">
          {t("res.confidence")}: {percent}%
        </p>
        <div className="mt-1 h-2 w-full max-w-sm bg-slate-200 rounded-full">
          <div className="h-2 bg-teal-600 rounded-full" style={{ width: `${percent}%` }}></div>
        </div>

        <p className="mt-6 text-sm font-semibold text-slate-700">{t("res.probs")}</p>
        <div className="mt-2 space-y-1.5">
          {result.probabilities.map((p, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <span className="w-36 text-slate-600">{t(`sev.${i}.name`)}</span>
              <div className="flex-1 h-2 bg-slate-100 rounded-full">
                <div
                  className={`h-2 rounded-full ${SEVERITY_STYLES[i].dot}`}
                  style={{ width: `${Math.round(p * 100)}%` }}
                ></div>
              </div>
              <span className="w-10 text-right text-slate-600">{Math.round(p * 100)}%</span>
            </div>
          ))}
        </div>
      </div>

      {result.low_confidence && (
        <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
          {t("res.lowConf")}
        </div>
      )}

      <div className={`mt-4 p-5 rounded-xl border-2 flex gap-3 items-start ${advice.box}`}>
        <advice.Icon size={24} className="shrink-0" />
        <p className="font-medium">{t(`res.advice.${result.recommendation_level}`)}</p>
      </div>

      <p className="mt-4 text-xs text-slate-500">{t("res.disclaimer")}</p>

      <Link
        to={fromHistory ? "/history" : "/screening"}
        className="mt-6 inline-flex items-center gap-2 border border-slate-300 bg-white px-6 py-3 rounded-lg font-semibold hover:bg-slate-100"
      >
        <ArrowLeft size={18} /> {fromHistory ? t("hist.back") : t("res.another")}
      </Link>
    </div>
  );
}

export default Results;