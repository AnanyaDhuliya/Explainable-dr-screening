import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext";
import { useAppState } from "../state/AppState";
import { apiFetch } from "../api";

const MAX_SIZE_MB = 5;
const ALLOWED_TYPES = ["image/jpeg", "image/png"];

function Screening() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { file, setFile, preview, setPreview, setResult } = useAppState();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [consent, setConsent] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  function handleFile(selected) {
    setError("");
    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type)) {
      setError("screen.errType");
      return;
    }
    if (selected.size > MAX_SIZE_MB * 1024 * 1024) {
      setError("screen.errSize");
      return;
    }

    if (preview) URL.revokeObjectURL(preview);
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  async function handleAnalyze() {
    if (!file) return;
    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.append("image", file);
    formData.append("patient_name", name);
    formData.append("patient_phone", phone);
    formData.append("patient_age", age);
    formData.append("consent", consent ? "true" : "false");

    try {
      const response = await apiFetch("/api/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) {
        const key = `err.${data.error_code}`;
        setError(t(key) !== key ? key : data.error || "screen.errGeneric");
      } else {
        setResult({ ...data, imageUrl: preview });
        setName("");
        setPhone("");
        setAge("");
        setConsent(false);
        navigate("/results");
      }
    } catch {
      setError("screen.errServer");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  const inputClass =
    "mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500";

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-teal-800 mb-2">{t("screen.title")}</h1>

      {/* Patient details */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm mb-6">
        <h2 className="font-semibold text-slate-900">{t("pat.title")}</h2>
        <div className="mt-3 grid sm:grid-cols-3 gap-4">
          <label className="text-sm text-slate-700 sm:col-span-2">
            {t("pat.name")}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className={inputClass}
            />
          </label>
          <label className="text-sm text-slate-700">
            {t("pat.age")}
            <input
              type="text"
              inputMode="numeric"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              maxLength={3}
              className={inputClass}
            />
          </label>
          <label className="text-sm text-slate-700 sm:col-span-3">
            {t("pat.phone")}
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={16}
              className={inputClass}
            />
          </label>
        </div>
        <label className="mt-4 flex gap-3 items-start text-sm text-slate-700">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 h-4 w-4"
          />
          {t("pat.consent")}
        </label>
        <p className="mt-3 text-xs text-slate-500">{t("pat.privacy")}</p>
      </section>

      <ul className="list-disc ml-6 text-gray-700 mb-6 space-y-1">
        <li>{t("screen.tip1")}</li>
        <li>{t("screen.tip2")}</li>
        <li>{t("screen.tip3")}</li>
      </ul>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current.click()}
        className={`border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition ${
          dragging ? "border-teal-600 bg-teal-50" : "border-gray-400"
        }`}
      >
        <p className="text-gray-700">{t("screen.drop")}</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          className="hidden"
          onChange={(e) => handleFile(e.target.files[0])}
        />
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-100 text-red-700 rounded">{t(error)}</div>
      )}

      {preview && (
        <div className="mt-6">
          <h2 className="font-semibold mb-2">{t("screen.preview")}</h2>
          <img
            src={preview}
            alt="Retinal preview"
            className="max-h-80 rounded border mx-auto"
          />
          <p className="text-sm text-gray-600 text-center mt-1">
            {file.name} ({(file.size / 1024).toFixed(0)} KB)
          </p>

          <div className="flex gap-3 justify-center mt-4">
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="bg-teal-700 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-800 disabled:opacity-50"
            >
              {loading ? t("screen.analyzing") : t("screen.analyze")}
            </button>
            <button
              onClick={handleReset}
              disabled={loading}
              className="border px-6 py-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
            >
              {t("screen.remove")}
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="mt-6 flex items-center justify-center gap-3 text-teal-700">
          <div className="h-6 w-6 border-4 border-teal-700 border-t-transparent rounded-full animate-spin"></div>
          <span>{t("screen.processing")}</span>
        </div>
      )}
    </div>
  );
}

export default Screening;