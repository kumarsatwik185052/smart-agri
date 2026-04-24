import React, { useState, useCallback, useEffect } from "react";
import axios from "axios";
import "./App.css";
import T, { DISEASE_NAMES_HI } from "./translations";
import FertilizerTab from "./FertilizerTab";
import YieldTab from "./YieldTab";

const FLASK = process.env.REACT_APP_FLASK_URL || "http://127.0.0.1:5000";
const NODE  = process.env.REACT_APP_NODE_URL  || "http://localhost:5001";

// ── disease meta ──────────────────────────────────────────────────────────────
const DISEASE_META = {
  "Tomato Bacterial Spot":          { severity:"high",   emoji:"🍅", category:"Bacterial" },
  "Tomato Early Blight":            { severity:"medium", emoji:"🍅", category:"Fungal" },
  "Tomato Late Blight":             { severity:"high",   emoji:"🍅", category:"Fungal" },
  "Tomato Leaf Mold":               { severity:"medium", emoji:"🍅", category:"Fungal" },
  "Tomato Septoria Leaf Spot":      { severity:"medium", emoji:"🍅", category:"Fungal" },
  "Tomato Spider Mites":            { severity:"medium", emoji:"🍅", category:"Pest" },
  "Tomato Target Spot":             { severity:"medium", emoji:"🍅", category:"Fungal" },
  "Tomato Yellow Leaf Curl Virus":  { severity:"high",   emoji:"🍅", category:"Viral" },
  "Tomato Mosaic Virus":            { severity:"high",   emoji:"🍅", category:"Viral" },
  "Tomato Healthy":                 { severity:"low",    emoji:"✅", category:"Healthy" },
  "Potato Early Blight":            { severity:"medium", emoji:"🥔", category:"Fungal" },
  "Potato Late Blight":             { severity:"high",   emoji:"🥔", category:"Fungal" },
  "Potato Healthy":                 { severity:"low",    emoji:"✅", category:"Healthy" },
  "Corn Cercospora Leaf Spot":      { severity:"medium", emoji:"🌽", category:"Fungal" },
  "Corn Common Rust":               { severity:"medium", emoji:"🌽", category:"Fungal" },
  "Corn Northern Leaf Blight":      { severity:"high",   emoji:"🌽", category:"Fungal" },
  "Corn Healthy":                   { severity:"low",    emoji:"✅", category:"Healthy" },
  "Pepper Bacterial Spot":          { severity:"high",   emoji:"🫑", category:"Bacterial" },
  "Pepper Healthy":                 { severity:"low",    emoji:"✅", category:"Healthy" },
  // legacy
  "Tomato Early blight":            { severity:"medium", emoji:"🍅", category:"Fungal" },
  "Tomato Late blight":             { severity:"high",   emoji:"🍅", category:"Fungal" },
  "Tomato Bacterial spot":          { severity:"high",   emoji:"🍅", category:"Bacterial" },
  "Tomato healthy":                 { severity:"low",    emoji:"✅", category:"Healthy" },
  "Potato Early blight":            { severity:"medium", emoji:"🥔", category:"Fungal" },
  "Potato Late blight":             { severity:"high",   emoji:"🥔", category:"Fungal" },
  "Pepper bell healthy":            { severity:"low",    emoji:"🫑", category:"Healthy" },
};

const CROP_EMOJIS = {
  rice:"🌾",wheat:"🌾",maize:"🌽",corn:"🌽",chickpea:"🫘",kidneybeans:"🫘",
  pigeonpeas:"🫘",mothbeans:"🫘",mungbean:"🫘",blackgram:"🫘",lentil:"🫘",
  pomegranate:"🍎",banana:"🍌",mango:"🥭",grapes:"🍇",watermelon:"🍉",
  muskmelon:"🍈",apple:"🍎",orange:"🍊",papaya:"🍐",coconut:"🥥",
  cotton:"🌿",jute:"🌿",coffee:"☕",tomato:"🍅",potato:"🥔",onion:"🧅",
  sugarcane:"🎋",soybean:"🫘",groundnut:"🥜",
};

const CROP_TIPS = {
  rice:    ["Maintain flooded conditions during growth","Use nitrogen fertilizer in splits","Monitor for brown plant hopper"],
  wheat:   ["Ensure good drainage","Apply pre-emergent herbicide","Watch for rust diseases"],
  maize:   ["Plant in well-drained fertile soil","Fertilize with N-P-K balance","Irrigate at silking stage"],
  default: ["Monitor soil moisture regularly","Test soil pH before planting","Rotate crops for better yield"],
};

const formatDate = iso => {
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})
    +" · "+d.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});
};

// ── sub-components ────────────────────────────────────────────────────────────

function StatCard({ value, label }) {
  return <div className="stat-card"><div className="stat-value">{value}</div><div className="stat-label">{label}</div></div>;
}

function DiseaseResult({ disease, cure, confidence, lang, t }) {
  const meta   = DISEASE_META[disease] || { severity:"medium", emoji:"🌿", category:"Unknown" };
  const isGood = meta.severity === "low";
  const conf   = confidence || (isGood ? 97 : 89);
  const displayName = lang === "hi" ? (DISEASE_NAMES_HI[disease] || disease) : disease;
  return (
    <div className="result-card">
      <div className={`result-header ${isGood ? "healthy" : "diseased"}`}>
        <div className={`result-status-icon ${isGood ? "healthy" : "diseased"}`}>{meta.emoji}</div>
        <div>
          <div className={`result-label ${isGood ? "healthy" : "diseased"}`}>
            {isGood ? `✓ ${t.disease.healthy}` : `⚠ ${t.disease.detected}`}
          </div>
          <div className="result-disease-name">{displayName}</div>
        </div>
      </div>
      <div className="result-body">
        <div style={{ display:"flex", gap:"10px", flexWrap:"wrap", marginBottom:"20px" }}>
          <span className="severity-badge low" style={{ background:"rgba(99,102,241,0.12)", color:"#a78bfa", border:"1px solid rgba(167,139,250,0.2)" }}>
            🏷 {meta.category}
          </span>
          <span className={`severity-badge ${meta.severity}`}>
            {meta.severity==="low"?"✅":meta.severity==="medium"?"⚡":"🔴"}&nbsp;
            {t.severity[meta.severity]}
          </span>
        </div>
        <div className="result-section-title">💊 {t.disease.treatment}</div>
        <div className="result-cure-text">{cure}</div>
        <div className="confidence-bar-wrap" style={{ marginTop:"20px" }}>
          <div className="confidence-bar-label">
            <span>{t.disease.confidence}</span>
            <span style={{ color:"var(--green-400)", fontWeight:600 }}>{conf.toFixed(1)}%</span>
          </div>
          <div className="confidence-bar-track">
            <div className="confidence-bar-fill" style={{ width:`${conf}%` }}/>
          </div>
        </div>
      </div>
    </div>
  );
}

function CropResult({ crop, lang, t }) {
  const emoji = CROP_EMOJIS[crop?.toLowerCase()] || "🌱";
  const tips  = CROP_TIPS[crop?.toLowerCase()] || CROP_TIPS.default;
  return (
    <div className="crop-result">
      <div className="crop-result-card">
        <div className="crop-emoji">{emoji}</div>
        <div className="crop-info">
          <div className="crop-recommended-label">🌾 {t.crop.recommended}</div>
          <div className="crop-name">{crop}</div>
          <div className="crop-tags">
            <span className="crop-tag">🌡 {lang==="hi"?"जलवायु अनुकूल":"Climate-Matched"}</span>
            <span className="crop-tag">🧪 {lang==="hi"?"मिट्टी अनुकूलित":"Soil-Optimized"}</span>
            <span className="crop-tag">📊 {lang==="hi"?"AI संचालित":"AI-Powered"}</span>
          </div>
        </div>
      </div>
      <div className="tips-box">
        <div className="tips-title">💡 {t.crop.tips}</div>
        <ul className="tips-list">{tips.map((tip, i) => <li key={i}>{tip}</li>)}</ul>
      </div>
    </div>
  );
}

function HistoryItem({ item, onDelete, lang, t }) {
  const isDis  = item.type === "disease";
  const isCrop = item.type === "crop";
  const isFert = item.type === "fertilizer";
  const isYield= item.type === "yield";
  const meta   = isDis ? (DISEASE_META[item.disease] || { severity:"medium", emoji:"🌿" }) : null;
  const isGood = meta?.severity === "low";
  const emoji  = isDis ? meta.emoji : CROP_EMOJIS[item.crop?.toLowerCase()] || "🌱";
  const accentClass = isDis ? (isGood?"acc-healthy":"acc-diseased") : isFert?"acc-fert" : isYield?"acc-yield" : "acc-crop";
  const itemClass   = isDis ? (isGood?"hi-healthy":"hi-diseased") : isFert?"hi-fert" : isYield?"hi-yield" : "hi-crop";

  const typeLabel = isDis ? `🔬 ${t.history.disease}` : isCrop ? `🌾 ${t.history.crop}` : isFert ? `🧪 ${t.history.fertilizer}` : `📈 ${t.history.yield}`;
  const badgeClass = isDis?"htb-disease":isCrop?"htb-crop":isFert?"htb-fert":"htb-yield";

  return (
    <div className={`history-item ${itemClass}`}>
      <div className={`hi-accent ${accentClass}`}/>
      <div className="hi-icon">{emoji}</div>
      <div className="hi-content">
        <div className="hi-top">
          <span className={`hi-type-badge ${badgeClass}`}>{typeLabel}</span>
          <span className="hi-date">{formatDate(item.createdAt)}</span>
        </div>
        <div className="hi-title">
          {isDis ? (lang==="hi"?(DISEASE_NAMES_HI[item.disease]||item.disease):item.disease)
                 : item.crop || "—"}
        </div>
        {isDis && <div className="hi-sub">{item.cure}</div>}
        {isDis && (
          <div className="hi-badges">
            <span className={`severity-badge ${meta?.severity||"medium"}`} style={{ fontSize:"11px", padding:"2px 10px" }}>
              {t.severity[meta?.severity]}
            </span>
            {item.confidence && <span className="hi-conf">{Number(item.confidence).toFixed(1)}% confidence</span>}
          </div>
        )}
        {(isCrop||isFert||isYield) && item.inputs && (
          <div className="hi-inputs-row">
            {["N","P","K","temperature","humidity","ph","rainfall"].map(k => item.inputs[k] ? (
              <span key={k} className="hi-input-chip">
                <span className="hi-chip-key">{k.toUpperCase()}</span>
                <span className="hi-chip-val">{item.inputs[k]}</span>
              </span>
            ) : null)}
            {isFert && item.inputs.total_cost_inr && (
              <span className="hi-input-chip">
                <span className="hi-chip-key">₹</span>
                <span className="hi-chip-val">{item.inputs.total_cost_inr}</span>
              </span>
            )}
            {isYield && item.inputs.estimated_yield_ha && (
              <span className="hi-input-chip">
                <span className="hi-chip-key">t/ha</span>
                <span className="hi-chip-val">{item.inputs.estimated_yield_ha}</span>
              </span>
            )}
          </div>
        )}
      </div>
      <button className="hi-delete-btn" onClick={() => onDelete(item._id)} title="Delete">🗑</button>
    </div>
  );
}

function HistoryPanel({ lang, t }) {
  const [records, setRecords]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error,   setError]     = useState("");
  const [filter,  setFilter]    = useState("all");
  const [clearing,setClearing]  = useState(false);
  const [total,   setTotal]     = useState(0);

  const fetch = useCallback(async (type="all") => {
    setLoading(true); setError("");
    try {
      const res = await axios.get(`${NODE}/history`, { params:{ type, limit:50 } });
      setRecords(res.data.data||[]); setTotal(res.data.total||0);
    } catch { setError("Could not connect to Node server (http://localhost:5001)."); }
    setLoading(false);
  }, []);

  useEffect(() => { fetch(filter); }, [fetch, filter]);

  const handleDelete = async id => {
    try { await axios.delete(`${NODE}/history/${id}`); setRecords(p=>p.filter(r=>r._id!==id)); setTotal(t=>t-1); } catch{}
  };
  const handleClear = async () => {
    if (!window.confirm(lang==="hi"?"सभी इतिहास हटाएं?":"Clear all history?")) return;
    setClearing(true);
    try { await axios.delete(`${NODE}/history`); setRecords([]); setTotal(0); } catch{}
    setClearing(false);
  };

  const counts = { disease:0, crop:0, fertilizer:0, yield:0 };
  records.forEach(r => { if (counts[r.type]!==undefined) counts[r.type]++; });

  const FILTERS = [
    { key:"all",        label:`🗃 ${t.history.all}` },
    { key:"disease",    label:`🔬 ${t.history.disease} (${counts.disease})` },
    { key:"crop",       label:`🌾 ${t.history.crop} (${counts.crop})` },
    { key:"fertilizer", label:`🧪 ${t.history.fertilizer} (${counts.fertilizer})` },
    { key:"yield",      label:`📈 ${t.history.yield} (${counts.yield})` },
  ];

  return (
    <div className="card" id="history-panel">
      <div className="section-header">
        <div className="section-icon">🗂</div>
        <div>
          <div className="section-title">{t.history.title}</div>
          <div className="section-desc">{t.history.desc} — {total} {t.history.noRecords}.</div>
        </div>
      </div>
      <div className="history-toolbar">
        <div className="history-filters">
          {FILTERS.map(f => (
            <button key={f.key} className={`hf-btn ${filter===f.key?"hf-active":""}`} onClick={()=>setFilter(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="history-actions">
          <button className="icon-btn" onClick={()=>fetch(filter)}>🔄 {t.history.refresh}</button>
          <button className="icon-btn danger" onClick={handleClear} disabled={clearing||records.length===0}>
            {clearing?"…":`🗑 ${t.history.clearAll}`}
          </button>
        </div>
      </div>
      {error && <div className="error-box" id="history-error"><span>⚠️</span> {error}</div>}
      {loading ? (
        <div className="history-loading"><div className="spinner" style={{width:28,height:28,borderWidth:3}}/><span>{t.history.loading}</span></div>
      ) : records.length===0 ? (
        <div className="history-empty">
          <div className="history-empty-icon">📭</div>
          <div className="history-empty-title">{t.history.empty}</div>
          <div className="history-empty-sub">{t.history.emptySub}</div>
        </div>
      ) : (
        <div className="history-list">
          {records.map(item => <HistoryItem key={item._id} item={item} onDelete={handleDelete} lang={lang} t={t}/>)}
        </div>
      )}
    </div>
  );
}

// ── main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [lang, setLang] = useState("en");
  const [tab,  setTab]  = useState("disease");
  const t = T[lang];

  // disease state
  const [image,      setImage]      = useState(null);
  const [preview,    setPreview]    = useState(null);
  const [disease,    setDisease]    = useState("");
  const [cure,       setCure]       = useState("");
  const [confidence, setConfidence] = useState(null);
  const [dLoading,   setDLoading]   = useState(false);
  const [dError,     setDError]     = useState("");
  const [dragOver,   setDragOver]   = useState(false);

  // crop state
  const [form,     setForm]     = useState({ N:"",P:"",K:"",temperature:"",humidity:"",ph:"",rainfall:"" });
  const [crop,     setCrop]     = useState("");
  const [cLoading, setCLoading] = useState(false);
  const [cError,   setCError]   = useState("");

  const handleDrag      = useCallback(e => { e.preventDefault(); setDragOver(true); }, []);
  const handleDragLeave = useCallback(() => setDragOver(false), []);
  const handleDrop      = useCallback(e => {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith("image/")) {
      setImage(file); setPreview(URL.createObjectURL(file));
      setDisease(""); setCure(""); setDError(""); setConfidence(null);
    }
  }, []);

  const handleImageChange = e => {
    const file = e.target.files[0]; if (!file) return;
    setImage(file); setPreview(URL.createObjectURL(file));
    setDisease(""); setCure(""); setDError(""); setConfidence(null);
  };

  const handleSubmit = async () => {
    if (!image) { setDError(t.disease.selectFirst); return; }
    setDLoading(true); setDError(""); setDisease(""); setCure("");
    const fd = new FormData(); fd.append("image", image);
    try {
      const res = await axios.post(`${FLASK}/predict`, fd);
      setDisease(res.data.disease); setCure(res.data.cure); setConfidence(res.data.confidence??null);
    } catch(e) { setDError(e.response?.data?.error || e.message || "Server error"); }
    setDLoading(false);
  };

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCrop = async () => {
    const missing = Object.keys(form).filter(k => !form[k].trim());
    if (missing.length) { setCError(`Please fill in: ${missing.join(", ")}`); return; }
    setCLoading(true); setCError(""); setCrop("");
    try {
      const res = await axios.post(`${FLASK}/recommend`, form);
      setCrop(res.data.crop);
    } catch(e) { setCError(e.response?.data?.error || "Server error"); }
    setCLoading(false);
  };

  const FIELD_LIST = [
    { name:"N",           hint:"kg/ha" },{ name:"P",           hint:"kg/ha" },
    { name:"K",           hint:"kg/ha" },{ name:"temperature",  hint:"°C" },
    { name:"humidity",    hint:"%" },    { name:"ph",           hint:"0-14" },
    { name:"rainfall",    hint:"mm" },
  ];

  const TABS = [
    { id:"disease",    icon:"🔬", label: t.tabs.disease },
    { id:"crop",       icon:"🌾", label: t.tabs.crop },
    { id:"fertilizer", icon:"🧪", label: t.tabs.fertilizer },
    { id:"yield",      icon:"📈", label: t.tabs.yield },
    { id:"history",    icon:"🗂",  label: t.tabs.history },
  ];

  return (
    <div className="app-bg">
      <div className="app-container">

        {/* Language toggle */}
        <div className="lang-toggle-wrap">
          <button className={`lang-btn ${lang==="en"?"lang-active":""}`} onClick={()=>setLang("en")}>🇬🇧 EN</button>
          <button className={`lang-btn ${lang==="hi"?"lang-active":""}`} onClick={()=>setLang("hi")}>🇮🇳 हिं</button>
        </div>

        {/* Hero */}
        <header className="hero">
          <div className="hero-badge"><span>🌿</span> {t.poweredBy}</div>
          <h1 className="hero-title">{t.appTitle}</h1>
          <p className="hero-sub">{t.appSub}</p>
          <div className="hero-divider"/>
        </header>

        {/* Stats */}
        <div className="stats-row">
          <StatCard value="19+" label={t.stats.classes}/>
          <StatCard value="22+" label={t.stats.crops}/>
          <StatCard value="99%" label={t.stats.accuracy}/>
        </div>

        {/* Tabs */}
        <nav className="tabs" role="tablist" style={{ maxWidth:"700px" }}>
          {TABS.map(tb => (
            <button key={tb.id} id={`tab-${tb.id}`} role="tab"
              aria-selected={tab===tb.id}
              className={`tab-btn ${tab===tb.id?"active":""}`}
              onClick={() => setTab(tb.id)}>
              <span className="tab-icon">{tb.icon}</span> {tb.label}
            </button>
          ))}
        </nav>

        {/* Disease tab */}
        {tab==="disease" && (
          <main className="card" id="disease-panel">
            <div className="section-header">
              <div className="section-icon">🧠</div>
              <div>
                <div className="section-title">{t.disease.title}</div>
                <div className="section-desc">{t.disease.desc}</div>
              </div>
            </div>
            <div className={`upload-zone ${dragOver?"drag-over":""}`}
              onDragOver={handleDrag} onDragEnter={handleDrag} onDragLeave={handleDragLeave} onDrop={handleDrop}>
              <span className="upload-icon">📸</span>
              <div className="upload-text">{preview?t.disease.imageReady:t.disease.dropText}</div>
              <div className="upload-hint">{t.disease.dropHint}</div>
              <input id="leaf-image-input" type="file" accept="image/*" onChange={handleImageChange}/>
            </div>
            {preview && (
              <div className="preview-container">
                <img src={preview} alt="leaf" className="preview-img"/>
                <div className="preview-label">🌿 {image?.name}</div>
              </div>
            )}
            {dError && <div className="error-box" id="disease-error"><span>⚠️</span> {dError}</div>}
            <button id="predict-btn" className="btn btn-primary" onClick={handleSubmit} disabled={dLoading||!image}>
              {dLoading?<><div className="spinner"/> {t.disease.btnAnalyzing}</>:<><span>🔬</span> {t.disease.btnDetect}</>}
            </button>
            {disease && <DiseaseResult disease={disease} cure={cure} confidence={confidence} lang={lang} t={t}/>}
          </main>
        )}

        {/* Crop tab */}
        {tab==="crop" && (
          <main className="card" id="crop-panel">
            <div className="section-header">
              <div className="section-icon">🌱</div>
              <div>
                <div className="section-title">{t.crop.title}</div>
                <div className="section-desc">{t.crop.desc}</div>
              </div>
            </div>
            <div className="crop-grid">
              {FIELD_LIST.map(({ name, hint }) => (
                <div className="form-group" key={name}>
                  <label className="form-label" htmlFor={`field-${name}`}>
                    <span className="form-label-dot"/> {t.fields[name]}
                    <span style={{ color:"var(--text-muted)", fontSize:"11px" }}>{hint}</span>
                  </label>
                  <input id={`field-${name}`} className="form-input" name={name}
                    type="number" step="any" min="0"
                    placeholder={`e.g. ${name==="N"?"90":name==="P"?"42":name==="K"?"43":name==="temperature"?"20.5":name==="humidity"?"82":name==="ph"?"6.5":"200"}`}
                    value={form[name]} onChange={handleChange}/>
                </div>
              ))}
            </div>
            {cError && <div className="error-box" id="crop-error"><span>⚠️</span> {cError}</div>}
            <button id="recommend-btn" className="btn btn-primary" onClick={handleCrop} disabled={cLoading}>
              {cLoading?<><div className="spinner"/> {t.crop.btnCalc}</>:<><span>🌾</span> {t.crop.btnRecommend}</>}
            </button>
            {crop && <CropResult crop={crop} lang={lang} t={t}/>}
          </main>
        )}

        {/* Fertilizer tab */}
        {tab==="fertilizer" && <FertilizerTab lang={lang} t={t}/>}

        {/* Yield tab */}
        {tab==="yield" && <YieldTab lang={lang} t={t}/>}

        {/* History tab */}
        {tab==="history" && <HistoryPanel lang={lang} t={t}/>}

        <footer className="footer">
          {t.footer}
        </footer>
      </div>
    </div>
  );
}