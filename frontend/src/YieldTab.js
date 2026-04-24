import React, { useState } from "react";
import axios from "axios";

const RATING_STYLE = {
  Excellent: { color:"#34d399", bg:"rgba(52,211,153,0.12)", icon:"🌟" },
  Good:      { color:"#22c55e", bg:"rgba(34,197,94,0.12)",  icon:"✅" },
  Average:   { color:"#fbbf24", bg:"rgba(251,191,36,0.12)", icon:"⚡" },
  Poor:      { color:"#f87171", bg:"rgba(248,113,113,0.12)",icon:"⚠️" },
};
const RATING_HI = { Excellent:"उत्कृष्ट", Good:"अच्छा", Average:"औसत", Poor:"कम" };

const FACTOR_ICONS = { nutrient:"🌿", ph:"🧪", temperature:"🌡", rainfall:"🌧", humidity:"💧" };

export default function YieldTab({ lang, t }) {
  const [form, setForm]     = useState({ crop:"", N:"", P:"", K:"", temperature:"", humidity:"", ph:"", rainfall:"", area:"1" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");

  const set = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async () => {
    if (!form.crop.trim()) { setError("Crop name is required"); return; }
    setLoading(true); setError(""); setResult(null);
    try {
    const FLASK_URL = process.env.REACT_APP_FLASK_URL || "http://127.0.0.1:5000";
      const res = await axios.post(`${FLASK_URL}/yield`, form);
      setResult(res.data);
    } catch(e) { setError(e.response?.data?.error || "Server error — is Flask running?"); }
    setLoading(false);
  };

  const FIELDS = [
    { name:"N", hint:"kg/ha" },{ name:"P", hint:"kg/ha" },{ name:"K", hint:"kg/ha" },
    { name:"temperature", hint:"°C" },{ name:"humidity", hint:"%" },
    { name:"ph", hint:"0-14" },{ name:"rainfall", hint:"mm" },
  ];

  const rating = result ? (RATING_STYLE[result.rating] || RATING_STYLE.Average) : null;

  return (
    <div className="card" id="yield-panel">
      <div className="section-header">
        <div className="section-icon">📈</div>
        <div>
          <div className="section-title">{t.yield.title}</div>
          <div className="section-desc">{t.yield.desc}</div>
        </div>
      </div>

      <div className="crop-grid">
        <div className="form-group" style={{ gridColumn:"span 2" }}>
          <label className="form-label"><span className="form-label-dot"/>{t.yield.cropLabel}</label>
          <input className="form-input" name="crop" placeholder={t.yield.cropPlaceholder}
            value={form.crop} onChange={set}/>
        </div>
        {FIELDS.map(({ name, hint }) => (
          <div className="form-group" key={name}>
            <label className="form-label">
              <span className="form-label-dot"/>{t.fields[name]}
              <span style={{ color:"var(--text-muted)", fontSize:"11px" }}>{hint}</span>
            </label>
            <input className="form-input" name={name} type="number" step="any" min="0"
              placeholder="—" value={form[name]} onChange={set}/>
          </div>
        ))}
        <div className="form-group">
          <label className="form-label">
            <span className="form-label-dot"/>{t.yield.areaLabel}
            <span style={{ color:"var(--text-muted)", fontSize:"11px" }}>{t.yield.areaHint}</span>
          </label>
          <input className="form-input" name="area" type="number" min="0.1" step="0.1"
            placeholder="1.0" value={form.area} onChange={set}/>
        </div>
      </div>

      {error && <div className="error-box"><span>⚠️</span> {error}</div>}

      <button id="yield-btn" className="btn btn-primary" onClick={submit} disabled={loading}>
        {loading ? <><div className="spinner"/> {t.yield.btnCalc}</>
                 : <><span>📈</span> {t.yield.btnEstimate}</>}
      </button>

      {result && rating && (
        <div className="yield-result" id="yield-result">
          {/* Rating banner */}
          <div className="yield-rating-banner" style={{ background: rating.bg, border:`1px solid ${rating.color}33` }}>
            <span style={{ fontSize:"32px" }}>{rating.icon}</span>
            <div>
              <div className="yield-rating-label">{t.yield.rating}</div>
              <div className="yield-rating-val" style={{ color: rating.color }}>
                {lang === "hi" ? RATING_HI[result.rating] : result.rating}
                <span style={{ fontWeight:400, fontSize:"14px", marginLeft:"8px", color:"var(--text-muted)" }}>
                  ({Math.round(result.overall_factor * 100)}% {lang==="hi"?"दक्षता":"efficiency"})
                </span>
              </div>
            </div>
          </div>

          {/* Yield cards */}
          <div className="yield-cards-row">
            <div className="yield-card">
              <div className="yield-card-icon">🌾</div>
              <div className="yield-card-val">{result.estimated_yield_ha}</div>
              <div className="yield-card-unit">t/ha</div>
              <div className="yield-card-label">{t.yield.estimatedYield}</div>
            </div>
            <div className="yield-card yield-card-total">
              <div className="yield-card-icon">📦</div>
              <div className="yield-card-val">
                {result.total_min_tonnes} – {result.total_max_tonnes}
              </div>
              <div className="yield-card-unit">{lang==="hi"?"टन":"tonnes"}</div>
              <div className="yield-card-label">{t.yield.totalHarvest}</div>
            </div>
            <div className="yield-card">
              <div className="yield-card-icon">📐</div>
              <div className="yield-card-val">{result.area_ha}</div>
              <div className="yield-card-unit">{lang==="hi"?"हे॰":"ha"}</div>
              <div className="yield-card-label">{lang==="hi"?"भूमि क्षेत्र":"Land area"}</div>
            </div>
          </div>

          {/* Factor bars */}
          <div className="yield-factors">
            <div className="result-section-title" style={{ marginBottom:"12px" }}>
              {t.yield.factors}
            </div>
            {result.factors && Object.entries(result.factors).map(([key, val]) => {
              const pct = Math.round(val * 100);
              const color = pct >= 90 ? "#34d399" : pct >= 75 ? "#22c55e" : pct >= 60 ? "#fbbf24" : "#f87171";
              return (
                <div key={key} className="yield-factor-row">
                  <span className="yield-factor-name">
                    {FACTOR_ICONS[key]} {t.yield[key] || key}
                  </span>
                  <div className="yield-factor-bar-track">
                    <div className="yield-factor-bar-fill" style={{ width:`${pct}%`, background: color }}/>
                  </div>
                  <span className="yield-factor-pct" style={{ color }}>{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
