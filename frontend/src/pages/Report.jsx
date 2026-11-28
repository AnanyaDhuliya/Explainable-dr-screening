import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { SEVERITY_STYLES } from "../components/severityStyles";
import RetinaIllustration from "../components/RetinaIllustration";
import { API, apiFetch } from "../api";

// const API = "http://127.0.0.1:5000";

function Row({ label, value }) {
  return (
    <div className="flex gap-2 py-1 text-sm">
      <span className="w-36 text-slate-500 shrink-0">{label}</span>
      <span className="font-medium text-slate-900">{value || "-"}</span>
    </div>
  );
}

function Explanation({ item }) {
  const { t } = useLanguage();
  const img = (kind) => `${API}/api/history/${item.id}/image/${kind}`;

  const order = item.probabilities.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p);
  const top = order[0];
  const next = order[1];
  const margin = top.p - next.p;
  const region = t(`ex.region.${item.focus_region}`);
  const sureText = (margin >= 0.4 ? t("ex.sureStrong") : t("ex.sureClose"))
    .replace("{a}", t(`sev.${top.i}.name`))
    .replace("{b}", t(`sev.${next.i}.name`));

  const card = "bg-slate-50 rounded p-2 print:border print:border-slate-200";

  return (
    <section className="mt-5 print:break-inside-avoid">
      <h2 className="font-semibold text-teal-800">{t("rep.why")}</h2>

      <div className="mt-2 grid grid-cols-4 gap-2 text-xs">
        <div className={card}>
          <p className="text-slate-500">{t("ex.cardConf")}</p>
          <p className="font-bold text-slate-900">{Math.round(item.confidence * 100)}%</p>
        </div>
        <div className={card}>
          <p className="text-slate-500">{t("ex.cardNext")}</p>
          <p className="font-bold text-slate-900">
            {t(`sev.${next.i}.name`)} ({Math.round(next.p * 100)}%)
          </p>
        </div>
        <div className={card}>
          <p className="text-slate-500">{t("ex.cardArea")}</p>
          <p className="font-bold text-slate-900">{region}</p>
        </div>
        <div className={card}>
          <p className="text-slate-500">{t("ex.cardShare")}</p>
          <p className="font-bold text-slate-900">{Math.round(item.hot_share * 100)}%</p>
        </div>
      </div>

      <p className="mt-3 text-sm text-slate-800 border-l-4 border-teal-600 pl-3">{sureText}</p>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <figure>
          <img src={img("focus_box")} alt="" className="w-full rounded border" />
          <figcaption className="mt-1 text-xs text-slate-600">{t("ex.where")}</figcaption>
        </figure>
        <figure>
          <img src={img("focus_zoom")} alt="" className="w-full rounded border" />
          <figcaption className="mt-1 text-xs text-slate-600">{t("ex.zoom")}</figcaption>
        </figure>
        <figure>
          <img src={img("focus_zoom_heat")} alt="" className="w-full rounded border" />
          <figcaption className="mt-1 text-xs text-slate-600">{t("res.heatmap")}</figcaption>
        </figure>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {t("ex.whereText").replace("{region}", region)}
      </p>

      <div className="mt-4 flex gap-4 items-center">
        <RetinaIllustration severity={item.prediction} className="h-24 w-24 shrink-0" />
        <div className="text-sm text-slate-700">
          <p className="font-semibold">
            {t("ex.look").replace("3. ", "")} ({t("sev.level")} {item.prediction})
          </p>
          <p className="mt-1">{t(`sev.${item.prediction}.signs`)}</p>
        </div>
      </div>

      <div className="mt-4 bg-slate-50 rounded p-3 text-sm text-slate-700 print:border print:border-slate-200">
        <p className="font-semibold text-slate-900">{t("rep.whyPoints")}</p>
        <ul className="mt-1 list-disc ml-5 space-y-0.5">
          <li>{t("ex.check1")}</li>
          <li>{t("ex.check2")}</li>
          <li>{t("ex.check3")}</li>
        </ul>
      </div>

      <p className="mt-2 text-xs text-slate-500">{t("ex.limit")}</p>
    </section>
  );
}

function Report() {
  const { id } = useParams();
  const { t, lang } = useLanguage();
  const [item, setItem] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ok | error

  useEffect(() => {
    // fetch(`${API}/api/history/${id}`)


    apiFetch(`/api/history/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setItem(d.screening);
        setStatus("ok");
      })
      .catch(() => setStatus("error"));
  }, [id]);

  if (status === "loading") {
    return <p className="max-w-3xl mx-auto px-4 py-16 text-slate-500">{t("rep.loading")}</p>;
  }
  if (status === "error") {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <p className="p-3 bg-red-100 text-red-700 rounded">{t("rep.notFound")}</p>
        <Link to="/history" className="mt-4 inline-block text-teal-700 font-semibold hover:underline">
          {t("rep.back")}
        </Link>
      </div>
    );
  }

  const style = SEVERITY_STYLES[item.prediction];
  const date = new Date(item.created_at).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", {
    dateStyle: "long",
    timeStyle: "short",
  });
  const hasExplanation = Boolean(item.focus_region);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="print:hidden flex flex-wrap gap-3 mb-6">
        <Link
          to="/history"
          className="inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2 rounded-lg font-semibold hover:bg-slate-100"
        >
          <ArrowLeft size={18} /> {t("rep.back")}
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-teal-700"
        >
          <Printer size={18} /> {t("rep.print")}
        </button>
      </div>

      <article className="bg-white border border-slate-200 rounded-xl p-8 print:border-0 print:p-0 print:rounded-none">
        <header className="border-b border-slate-300 pb-3">
          <h1 className="text-xl font-bold text-slate-900">{t("rep.title")}</h1>
          <p className="text-sm text-slate-500">DR Screen AI</p>
        </header>

        <section className="mt-4 print:break-inside-avoid">
          <h2 className="font-semibold text-teal-800">{t("rep.patient")}</h2>
          <Row label={t("pat.name")} value={item.patient_name} />
          <Row label={t("rep.age")} value={item.patient_age} />
          <Row label={t("rep.phone")} value={item.patient_phone} />
          <Row label={t("rep.id")} value={item.id} />
          <Row label={t("rep.date")} value={date} />
          <Row label={t("rep.by")} value={item.created_by} />
        </section>

        <section className="mt-5 print:break-inside-avoid">
          <h2 className="font-semibold text-teal-800">{t("rep.images")}</h2>
          <div className="mt-2 grid grid-cols-2 gap-4">
            <img src={`${API}/api/history/${item.id}/image/original`} alt={t("res.original")} className="w-full rounded border" />
            <img src={`${API}/api/history/${item.id}/image/heatmap`} alt={t("res.heatmap")} className="w-full rounded border" />
          </div>
          <p className="mt-1 text-xs text-slate-500">{t("res.heatmapNote")}</p>
        </section>

        <section className="mt-5 print:break-inside-avoid">
          <h2 className="font-semibold text-teal-800">{t("rep.result")}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${style.badge}`}>
              {t("sev.level")} {item.prediction}
            </span>
            <span className="text-lg font-bold text-slate-900">{t(`sev.${item.prediction}.name`)}</span>
            <span className="text-sm text-slate-600">
              {t("res.confidence")}: {Math.round(item.confidence * 100)}%
            </span>
          </div>
          <div className="mt-3 space-y-1">
            {item.probabilities.map((p, i) => (
              <div key={i} className="flex items-center gap-3 text-xs">
                <span className="w-28 text-slate-600">{t(`sev.${i}.name`)}</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full">
                  <div className={`h-2 rounded-full ${SEVERITY_STYLES[i].dot}`} style={{ width: `${Math.round(p * 100)}%` }}></div>
                </div>
                <span className="w-9 text-right text-slate-600">{Math.round(p * 100)}%</span>
              </div>
            ))}
          </div>
          {item.low_confidence && (
            <p className="mt-3 text-sm bg-amber-50 text-amber-900 rounded p-2">{t("res.lowConf")}</p>
          )}
        </section>

        <section className="mt-5 print:break-inside-avoid">
          <h2 className="font-semibold text-teal-800">{t("rep.advice")}</h2>
          <p className="mt-1 text-sm font-medium text-slate-900 border-l-4 border-teal-600 pl-3">
            {t(`res.advice.${item.recommendation_level}`)}
          </p>
        </section>

        {hasExplanation ? (
          <Explanation item={item} />
        ) : (
          <p className="mt-5 text-sm text-slate-500 bg-slate-100 rounded p-3">{t("rep.whyOld")}</p>
        )}

        <section className="mt-8 grid grid-cols-2 gap-8 text-sm text-slate-500 print:break-inside-avoid">
          <div className="border-t border-slate-400 pt-1">{t("rep.reviewed")}</div>
          <div className="border-t border-slate-400 pt-1">{t("rep.date")}</div>
        </section>

        <p className="mt-6 text-xs text-slate-500 border-t border-slate-200 pt-3">{t("rep.note")}</p>
      </article>
    </div>
  );
}

export default Report;