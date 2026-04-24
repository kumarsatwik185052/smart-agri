import React, { useState } from "react";
import axios from "axios";

const SOIL_TYPES = ["loamy","sandy","clay","black","red"];
const SOIL_LABELS = { loamy:"Loamy",sandy:"Sandy",clay:"Clay",black:"Black (Regur)",red:"Red",
  loamy_hi:"दोमट",sandy_hi:"बलुई",clay_hi:"चिकनी",black_hi:"काली",red_hi:"लाल" };

const NUTRIENT_COLORS = {
  "Nitrogen (N)":   { bg:"rgba(99,102,241,0.1)",  border:"rgba(99,102,241,0.3)",  color:"#a78bfa" },
  "Phosphorus (P)": { bg:"rgba(251,191,36,0.1)",   border:"rgba(251,191,36,0.3)",   color:"#fbbf24" },
  "Potassium (K)":  { bg:"rgba(52,211,153,0.1)",   border:"rgba(52,211,153,0.3)",   color:"#34d399" },
};

export default function FertilizerTab({ lang, t }) {
  const [form, setForm]     = useState({ crop:"", N:"", P:"", K:"", area:"1", soilType:"loamy" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");

  const set = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async () => {
    if (!form.crop.trim()) { setError(t.fertilizer.cropLabel + " is required"); return; }
    setLoading(true); setError(""); setResult(null);
    try {
    const FLASK_URL = process.env.REACT_APP_FLASK_URL || "http://127.0.0.1:5000";
      const res = await axios.post(`${FLASK_URL}/fertilizer`, form);
      setResult(res.data);
    } catch(e) { setError(e.response?.data?.error || "Server error — is Flask running?"); }
    setLoading(false);
  };

  return (
    <div className="card" id="fertilizer-panel">
      <div className="section-header">
        <div className="section-icon">🧪</div>
        <div>
          <div className="section-title">{t.fertilizer.title}</div>
          <div className="section-desc">{t.fertilizer.desc}</div>
        </div>
      </div>

      <div className="crop-grid">
        {/* Crop */}
        <div className="form-group" style={{ gridColumn:"span 2" }}>
          <label className="form-label"><span className="form-label-dot"/>
            {t.fertilizer.cropLabel}</label>
          <input className="form-input" name="crop" placeholder={t.fertilizer.cropPlaceholder}
            value={form.crop} onChange={set}/>
        </div>
        {/* N P K */}
        {["N","P","K"].map(k => (
          <div className="form-group" key={k}>
            <label className="form-label"><span className="form-label-dot"/>{t.fields[k]} <span style={{color:"var(--text-muted)",fontSize:"11px"}}>kg/ha</span></label>
            <input className="form-input" name={k} type="number" min="0" step="any"
              placeholder="e.g. 80" value={form[k]} onChange={set}/>
          </div>
        ))}
        {/* Area */}
        <div className="form-group">
          <label className="form-label"><span className="form-label-dot"/>{t.fertilizer.areaLabel} <span style={{color:"var(--text-muted)",fontSize:"11px"}}>{t.fertilizer.areaHint}</span></label>
          <input className="form-input" name="area" type="number" min="0.1" step="0.1"
            placeholder="1.0" value={form.area} onChange={set}/>
        </div>
        {/* Soil type */}
        <div className="form-group">
          <label className="form-label"><span className="form-label-dot"/>{t.fertilizer.soilTypeLabel}</label>
          <select className="form-input" name="soilType" value={form.soilType} onChange={set}
            style={{cursor:"pointer"}}>
            {SOIL_TYPES.map(s => (
              <option key={s} value={s}>
                {lang === "hi" ? SOIL_LABELS[s+"_hi"] : SOIL_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error-box"><span>⚠️</span> {error}</div>}

      <button id="fertilizer-btn" className="btn btn-primary" onClick={submit} disabled={loading}>
        {loading ? <><div className="spinner"/> {t.fertilizer.btnCalc}</>
                 : <><span>🧪</span> {t.fertilizer.btnGet}</>}
      </button>

      {result && (
        <div className="fert-result" id="fertilizer-result">
          <div className="fert-result-header">
            <div>
              <div className="fert-crop-name">
                🌾 {result.crop} &nbsp;·&nbsp;
                <span style={{fontWeight:400,fontSize:"15px",color:"var(--text-muted)"}}>
                  {result.area_ha} ha &nbsp;·&nbsp; {lang==="hi" ? SOIL_LABELS[result.soil_type+"_hi"] : SOIL_LABELS[result.soil_type]} {lang==="hi"?"मिट्टी":"soil"}
                </span>
              </div>
              <div className="fert-cost-badge">
                💰 {t.fertilizer.totalCost}: ₹{result.total_cost_inr?.toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          <div className="fert-cards">
            {result.recommendations?.map((rec, i) => {
              const c = NUTRIENT_COLORS[rec.nutrient] || {};
              const needed = rec.qty_kg_per_ha > 0;
              return (
                <div key={i} className="fert-card"
                  style={{ background: c.bg, border:`1px solid ${c.border}` }}>
                  <div className="fert-card-nutrient" style={{ color: c.color }}>
                    {rec.nutrient}
                    {!needed && (
                      <span className="fert-adequate-badge">{t.fertilizer.adequate} ✓</span>
                    )}
                  </div>
                  <div className="fert-card-name">{rec.fertilizer}</div>
                  {needed && (
                    <>
                      <div className="fert-qty-row">
                        <div className="fert-qty-box">
                          <div className="fert-qty-val">{rec.qty_kg_per_ha} kg</div>
                          <div className="fert-qty-lbl">{t.fertilizer.perHa}</div>
                        </div>
                        <div className="fert-qty-box">
                          <div className="fert-qty-val">{rec.total_qty_kg} kg</div>
                          <div className="fert-qty-lbl">{t.fertilizer.total}</div>
                        </div>
                        <div className="fert-qty-box">
                          <div className="fert-qty-val" style={{color:"#fbbf24"}}>
                            ₹{rec.est_cost_inr?.toLocaleString("en-IN")}
                          </div>
                          <div className="fert-qty-lbl">{lang==="hi"?"अनुमानित लागत":"Est. cost"}</div>
                        </div>
                      </div>
                      <div className="fert-apply">
                        <span className="fert-apply-label">{t.fertilizer.application}:</span> {rec.application}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
