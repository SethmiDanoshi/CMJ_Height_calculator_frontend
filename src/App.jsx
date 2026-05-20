import { useState, useRef } from "react";
import axios from "axios";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Cell, CartesianGrid
} from "recharts";

// ── Colors ────────────────────────────────────────────────────────────────────
const TEAL   = "#1D9E75";
const CORAL  = "#D85A30";
const PURPLE = "#7F77DD";
const AMBER  = "#BA7517";

// ── Benchmark helpers ─────────────────────────────────────────────────────────
function jhBenchmark(cm) {
  if (cm >= 45) return { label: "Elite",          color: "#3B6D11", bg: "#EAF3DE" };
  if (cm >= 35) return { label: "Above average",  color: "#3B6D11", bg: "#EAF3DE" };
  if (cm >= 25) return { label: "Average",        color: "#854F0B", bg: "#FAEEDA" };
  return             { label: "Below average",  color: "#A32D2D", bg: "#FCEBEB" };
}

function pvfBenchmark(n, bwN) {
  const r = n / bwN;
  if (r >= 3.5) return { label: "Excellent", color: "#3B6D11", bg: "#EAF3DE" };
  if (r >= 2.5) return { label: "Good",      color: "#3B6D11", bg: "#EAF3DE" };
  if (r >= 1.8) return { label: "Average",   color: "#854F0B", bg: "#FAEEDA" };
  return             { label: "Low",        color: "#A32D2D", bg: "#FCEBEB" };
}

// ── Sub-components ────────────────────────────────────────────────────────────
function Badge({ label, color, bg }) {
  return (
    <span style={{
      background: bg, color,
      fontSize: 11, fontWeight: 500,
      padding: "2px 10px", borderRadius: 20,
      display: "inline-block", marginTop: 6
    }}>{label}</span>
  );
}

function MetricCard({ label, value, unit, accent, badge }) {
  return (
    <div style={{
      background: "#fff",
      border: "1px solid #e8e6df",
      borderRadius: 14,
      padding: "1.25rem 1.4rem",
      position: "relative",
      overflow: "hidden",
      flex: 1,
      minWidth: 0
    }}>
      <div style={{
        position: "absolute", top: 0, left: 0,
        width: 5, height: "100%", background: accent,
        borderRadius: "14px 0 0 14px"
      }} />
      <div style={{ paddingLeft: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 500, color: "#888", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>
          {label}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontSize: 34, fontWeight: 600, color: "#1a1a1a", lineHeight: 1 }}>{value}</span>
          <span style={{ fontSize: 14, color: "#888" }}>{unit}</span>
        </div>
        {badge && <Badge {...badge} />}
      </div>
    </div>
  );
}

function RFDBar({ data }) {
  const colors = [PURPLE, "#534AB7", "#3C3489"];
  return (
    <div style={{ width: "100%", height: 200 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8e6df" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#888" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#888" }} axisLine={false} tickLine={false} width={55} />
          <Tooltip
            formatter={(v) => [`${Math.round(v).toLocaleString()} N/s`, "RFD"]}
            contentStyle={{ background: "#fff", border: "1px solid #e8e6df", borderRadius: 8, fontSize: 13 }}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}
            label={{ position: "top", fontSize: 12, fill: "#555", formatter: (v) => Math.round(v).toLocaleString() }}>
            {data.map((_, i) => <Cell key={i} fill={colors[i]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [results, setResults]   = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [fileName, setFileName] = useState("");
  const [bwKg, setBwKg]         = useState("");
  const fileRef                 = useRef();

  async function handleAnalyze() {
    const file = fileRef.current?.files?.[0];
    if (!file) { setError("Please select a .c3d file."); return; }

    setLoading(true);
    setError(null);
    setResults(null);

    const form = new FormData();
    form.append("file", file);
    if (bwKg) form.append("bw_kg", bwKg);

    try {
      const { data } = await axios.post("/analyze", form, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setResults(data);
    } catch (err) {
      const msg = err?.response?.data?.detail || "Analysis failed. Check the terminal for details.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setResults(null);
    setError(null);
    setFileName("");
    setBwKg("");
    if (fileRef.current) fileRef.current.value = "";
  }

  const rfdData = results ? [
    { label: "0–50 ms",  value: results.rfd_50ms  },
    { label: "0–100 ms", value: results.rfd_100ms },
    { label: "0–200 ms", value: results.rfd_200ms },
  ].filter(d => d.value !== null && d.value !== undefined) : [];

  return (
    <div style={{ minHeight: "100vh", background: "#f5f4f0", padding: "2rem 1rem" }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ marginBottom: "2rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: TEAL }} />
            <span style={{ fontSize: 11, fontWeight: 500, color: "#888", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              AMTI OR6-7 · Plates 3 &amp; 4
            </span>
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 600, color: "#1a1a1a" }}>CMJ Force Plate Analyzer</h1>
          <p style={{ fontSize: 14, color: "#888", marginTop: 4 }}>
            Upload a .c3d file to extract jump height, peak vertical force, and rate of force development.
          </p>
        </div>

        {/* Upload card */}
        <div style={{
          background: "#fff", border: "1px solid #e8e6df",
          borderRadius: 16, padding: "1.5rem", marginBottom: "1.25rem"
        }}>
          {/* File drop zone */}
          <div
            onClick={() => fileRef.current?.click()}
            style={{
              border: "1.5px dashed #d3d1c7", borderRadius: 10,
              padding: "1.5rem", textAlign: "center", cursor: "pointer",
              background: "#faf9f6", marginBottom: "1rem",
              transition: "border-color 0.15s"
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = TEAL}
            onMouseLeave={e => e.currentTarget.style.borderColor = "#d3d1c7"}
          >
            <div style={{ fontSize: 28, marginBottom: 8 }}>📂</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: fileName ? "#1a1a1a" : "#888" }}>
              {fileName || "Click to select .c3d file"}
            </div>
            {!fileName && <div style={{ fontSize: 12, color: "#aaa", marginTop: 4 }}>AMTI force plate data</div>}
            <input
              ref={fileRef} type="file" accept=".c3d"
              style={{ display: "none" }}
              onChange={e => { setFileName(e.target.files?.[0]?.name || ""); setResults(null); setError(null); }}
            />
          </div>

          {/* Body mass input */}
          <div style={{ marginBottom: "1rem" }}>
            <label style={{ fontSize: 12, fontWeight: 500, color: "#555", display: "block", marginBottom: 6 }}>
              Body mass (kg) — leave blank to auto-detect from quiet stand
            </label>
            <input
              type="number" placeholder="e.g. 67.1"
              value={bwKg}
              onChange={e => setBwKg(e.target.value)}
              style={{ maxWidth: 220 }}
            />
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: "#FCEBEB", color: "#A32D2D",
              borderRadius: 8, padding: "10px 14px",
              fontSize: 13, marginBottom: "1rem"
            }}>
              ⚠ {error}
            </div>
          )}

          {/* Analyze button */}
          <button
            onClick={handleAnalyze}
            disabled={loading}
            style={{
              width: "100%", padding: "11px 0",
              background: loading ? "#d3d1c7" : TEAL,
              color: "#fff", border: "none",
              borderRadius: 10, fontSize: 15, fontWeight: 500
            }}>
            {loading ? "Analysing…" : "▶  Run Analysis"}
          </button>
        </div>

        {/* Results */}
        {results && (
          <>
            {/* Info bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ fontSize: 13, color: "#888" }}>
                <strong style={{ color: "#1a1a1a" }}>{fileName}</strong>
                {" · "}{results.body_mass_kg} kg · {results.sample_rate_hz} Hz
              </div>
              <button
                onClick={handleReset}
                style={{
                  fontSize: 12, padding: "5px 14px",
                  background: "transparent", border: "1px solid #d3d1c7",
                  borderRadius: 8, color: "#888"
                }}>
                ↺ New analysis
              </button>
            </div>

            {/* Three metric cards */}
            <div style={{ display: "flex", gap: 12, marginBottom: "1.25rem", flexWrap: "wrap" }}>
              <MetricCard
                label="Jump height"
                value={results.jump_height_cm?.toFixed(1)}
                unit="cm"
                accent={TEAL}
                badge={jhBenchmark(results.jump_height_cm)}
              />
              <MetricCard
                label="Peak vertical force"
                value={Math.round(results.pvf_n).toLocaleString()}
                unit="N"
                accent={CORAL}
                badge={pvfBenchmark(results.pvf_n, results.body_weight_n)}
              />
              <MetricCard
                label="PVF / body weight"
                value={(results.pvf_n / results.body_weight_n).toFixed(2)}
                unit="× BW"
                accent={AMBER}
              />
            </div>

            {/* RFD panel */}
            <div style={{
              background: "#fff", border: "1px solid #e8e6df",
              borderRadius: 16, padding: "1.5rem", marginBottom: "1.25rem"
            }}>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1a1a" }}>Rate of Force Development</div>
                <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>From braking onset (N/s)</div>
              </div>

              {/* RFD three boxes */}
              <div style={{ display: "flex", gap: 10, marginBottom: "1.25rem" }}>
                {[
                  { label: "0–50 ms",  val: results.rfd_50ms  },
                  { label: "0–100 ms", val: results.rfd_100ms },
                  { label: "0–200 ms", val: results.rfd_200ms },
                ].map(({ label, val }) => (
                  <div key={label} style={{
                    flex: 1, background: "#f5f4f0",
                    borderRadius: 10, padding: "12px 14px", textAlign: "center"
                  }}>
                    <div style={{ fontSize: 11, color: "#888", marginBottom: 4 }}>{label}</div>
                    <div style={{ fontSize: 22, fontWeight: 600, color: PURPLE }}>
                      {val !== null && val !== undefined ? Math.round(val).toLocaleString() : "—"}
                    </div>
                    <div style={{ fontSize: 11, color: "#aaa" }}>N/s</div>
                  </div>
                ))}
              </div>

              <RFDBar data={rfdData} />
            </div>

            {/* Footer */}
            <div style={{ fontSize: 11, color: "#aaa", textAlign: "center" }}>
              Jump height via impulse-momentum method · AMTI OR6-7 · Plates 3 &amp; 4 (Left index {2}, Right index {3})
            </div>
          </>
        )}
      </div>
    </div>
  );
}
