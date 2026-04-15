import React, { useState } from "react";
import axios from "axios";

function App() {
  // Disease states
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [disease, setDisease] = useState("");
  const [cure, setCure] = useState("");
  const [loading, setLoading] = useState(false);

  // Crop states
  const [form, setForm] = useState({
    N: "",
    P: "",
    K: "",
    temperature: "",
    humidity: "",
    ph: "",
    rainfall: ""
  });
  const [crop, setCrop] = useState("");

  // Image upload
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setDisease("");
    setCure("");
  };

  // Disease prediction
  const handleSubmit = async () => {
    if (!image) return alert("Please select an image");

    const formData = new FormData();
    formData.append("image", image);

    setLoading(true);

    try {
      const res = await axios.post("http://127.0.0.1:5000/predict", formData);
      setDisease(res.data.disease);
      setCure(res.data.cure);
    } catch (err) {
      alert("Server error");
    }

    setLoading(false);
  };

  // Handle crop form change
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Crop recommendation
  const handleCrop = async () => {
    try {
      const res = await axios.post("http://127.0.0.1:5000/recommend", form);
      setCrop(res.data.crop);
    } catch (err) {
      alert("Crop API error");
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #d4fc79, #96e6a1)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      fontFamily: "Poppins, sans-serif",
      padding: "20px"
    }}>
      <h1>🌿 Smart Agriculture Assistant</h1>

      {/* 🌿 Disease Section */}
      <div style={{
        backdropFilter: "blur(15px)",
        background: "rgba(255,255,255,0.2)",
        padding: "20px",
        borderRadius: "15px",
        width: "350px",
        textAlign: "center",
        boxShadow: "0 8px 25px rgba(0,0,0,0.2)",
        marginBottom: "20px"
      }}>
        <h3>🧠 Disease Detection</h3>

        <input type="file" onChange={handleImageChange} />

        {preview && (
          <img
            src={preview}
            alt="preview"
            style={{ marginTop: "10px", width: "200px", borderRadius: "10px" }}
          />
        )}

        <button onClick={handleSubmit} style={{
          marginTop: "10px",
          padding: "8px 16px",
          background: "#2e7d32",
          color: "white",
          border: "none",
          borderRadius: "5px",
          cursor: "pointer"
        }}>
          Predict
        </button>

        {loading && <p>⏳ Analyzing...</p>}

        {disease && (
          <div>
            <h4>🌱 {disease}</h4>
            <p>💊 {cure}</p>
          </div>
        )}
      </div>

      {/* 🌾 Crop Section */}
      <div style={{
        backdropFilter: "blur(15px)",
        background: "rgba(255,255,255,0.2)",
        padding: "20px",
        borderRadius: "15px",
        width: "350px",
        textAlign: "center",
        boxShadow: "0 8px 25px rgba(0,0,0,0.2)"
      }}>
        <h3>🌾 Crop Recommendation</h3>

        <input name="N" placeholder="Nitrogen" onChange={handleChange} />
        <input name="P" placeholder="Phosphorus" onChange={handleChange} />
        <input name="K" placeholder="Potassium" onChange={handleChange} />
        <input name="temperature" placeholder="Temperature" onChange={handleChange} />
        <input name="humidity" placeholder="Humidity" onChange={handleChange} />
        <input name="ph" placeholder="pH" onChange={handleChange} />
        <input name="rainfall" placeholder="Rainfall" onChange={handleChange} />

        <br /><br />

        <button onClick={handleCrop} style={{
          padding: "8px 16px",
          background: "#1565c0",
          color: "white",
          border: "none",
          borderRadius: "5px",
          cursor: "pointer"
        }}>
          Recommend Crop
        </button>

        {crop && <h4>🌱 {crop}</h4>}
      </div>
    </div>
  );
}

export default App;