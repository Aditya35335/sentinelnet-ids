import { useState, useEffect, useRef, useCallback } from "react";

// ─── Color Palette ───────────────────────────────────────────────────────────
const C = {
  bg: "#050b14",
  panel: "#0a1628",
  border: "#0d2040",
  accent: "#00d4ff",
  green: "#00ff88",
  red: "#ff3366",
  orange: "#ff8c00",
  yellow: "#ffd700",
  muted: "#3a5070",
  text: "#c8daf0",
  dim: "#4a6080",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const ATTACK_TYPES = ["DDoS", "Port Scan", "SQL Injection", "Brute Force", "XSS", "Zero-Day", "MITM", "Ransomware"];
const REGIONS = ["us-east-1", "eu-west-1", "ap-southeast-1", "us-west-2", "sa-east-1", "ap-northeast-1"];
const ML_MODELS = ["Random Forest", "LSTM", "Isolation Forest", "XGBoost", "Autoencoder"];
const SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const SEV_COLOR = { LOW: C.green, MEDIUM: C.yellow, HIGH: C.orange, CRITICAL: C.red };

function genIP() {
  return `${randInt(1,254)}.${randInt(0,255)}.${randInt(0,255)}.${randInt(1,254)}`;
}

function generateAlert() {
  const sev = pick(SEVERITIES);
  return {
    id: Math.random().toString(36).slice(2, 9),
    time: new Date().toISOString().split("T")[1].split(".")[0],
    type: pick(ATTACK_TYPES),
    src: genIP(),
    dst: genIP(),
    region: pick(REGIONS),
    model: pick(ML_MODELS),
    severity: sev,
    confidence: Math.round(rand(72, 99.9) * 10) / 10,
    packets: randInt(100, 100000),
    blocked: Math.random() > 0.3,
  };
}

// ─── Sparkline ────────────────────────────────────────────────────────────────
function Sparkline({ data, color, height = 36, width = 120 }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data, 1);
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * width},${height - (v / max) * height}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ display: "block", width: "100%", height }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      <polyline
        points={`0,${height} ${pts} ${width},${height}`}
        fill={color}
        fillOpacity="0.12"
        stroke="none"
      />
    </svg>
  );
}

// ─── Gauge ────────────────────────────────────────────────────────────────────
function Gauge({ value, max = 100, color, label, unit = "%" }) {
  const pct = Math.min(value / max, 1);
  const r = 34, cx = 42, cy = 42;
  const circ = 2 * Math.PI * r;
  const dash = pct * circ * 0.75;
  const gap = circ - dash;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.border} strokeWidth="7"
          strokeDasharray={`${circ * 0.75} ${circ * 0.25}`}
          strokeDashoffset={circ * 0.125}
          style={{ transform: "rotate(-135deg)", transformOrigin: "42px 42px" }} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${gap + circ * 0.25}`}
          strokeDashoffset={circ * 0.125}
          style={{ transform: "rotate(-135deg)", transformOrigin: "42px 42px", transition: "stroke-dasharray 0.5s" }} />
        <text x={cx} y={cy + 5} textAnchor="middle" fill={color} fontSize="13" fontWeight="700" fontFamily="monospace">
          {Math.round(value)}{unit}
        </text>
      </svg>
      <span style={{ color: C.dim, fontSize: 10, fontFamily: "monospace", letterSpacing: 1 }}>{label}</span>
    </div>
  );
}

// ─── Node Map ─────────────────────────────────────────────────────────────────
const NODE_POSITIONS = [
  { id: "us-east-1", x: 180, y: 110, label: "US East" },
  { id: "eu-west-1", x: 390, y: 80, label: "EU West" },
  { id: "ap-southeast-1", x: 580, y: 170, label: "AP SE" },
  { id: "us-west-2", x: 100, y: 200, label: "US West" },
  { id: "sa-east-1", x: 230, y: 260, label: "SA East" },
  { id: "ap-northeast-1", x: 540, y: 80, label: "AP NE" },
  { id: "central", x: 330, y: 175, label: "CENTRAL\nNEXUS", isHub: true },
];

function NodeMap({ alerts }) {
  const activeRegions = new Set(alerts.slice(0, 8).map((a) => a.region));
  return (
    <svg viewBox="0 0 650 310" style={{ width: "100%", height: "100%" }}>
      {/* Grid lines */}
      {[...Array(7)].map((_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 50} x2="650" y2={i * 50} stroke={C.border} strokeWidth="0.5" />
      ))}
      {[...Array(14)].map((_, i) => (
        <line key={`v${i}`} x1={i * 50} y1="0" x2={i * 50} y2="310" stroke={C.border} strokeWidth="0.5" />
      ))}

      {/* Connections to hub */}
      {NODE_POSITIONS.filter((n) => !n.isHub).map((node) => {
        const hub = NODE_POSITIONS.find((n) => n.isHub);
        const active = activeRegions.has(node.id);
        return (
          <line
            key={`link-${node.id}`}
            x1={node.x} y1={node.y} x2={hub.x} y2={hub.y}
            stroke={active ? C.red : C.muted}
            strokeWidth={active ? 1.5 : 0.8}
            strokeOpacity={active ? 0.8 : 0.35}
            strokeDasharray={active ? "4 2" : "none"}
          />
        );
      })}

      {/* Nodes */}
      {NODE_POSITIONS.map((node) => {
        const active = activeRegions.has(node.id);
        const isHub = node.isHub;
        const color = isHub ? C.accent : active ? C.red : C.green;
        const r = isHub ? 22 : 14;
        return (
          <g key={node.id}>
            {/* Pulse ring */}
            {(active || isHub) && (
              <circle cx={node.x} cy={node.y} r={r + 8} fill="none" stroke={color}
                strokeWidth="1" strokeOpacity="0.3">
                <animate attributeName="r" values={`${r + 4};${r + 16};${r + 4}`} dur="2s" repeatCount="indefinite" />
                <animate attributeName="stroke-opacity" values="0.4;0;0.4" dur="2s" repeatCount="indefinite" />
              </circle>
            )}
            <circle cx={node.x} cy={node.y} r={r} fill={C.panel} stroke={color} strokeWidth={isHub ? 2 : 1.5} />
            {isHub ? (
              <>
                <text x={node.x} y={node.y - 4} textAnchor="middle" fill={color} fontSize="7" fontWeight="700" fontFamily="monospace">CENTRAL</text>
                <text x={node.x} y={node.y + 6} textAnchor="middle" fill={color} fontSize="7" fontWeight="700" fontFamily="monospace">NEXUS</text>
              </>
            ) : (
              <text x={node.x} y={node.y + 4} textAnchor="middle" fill={color} fontSize="8" fontWeight="600" fontFamily="monospace">{node.label}</text>
            )}
            {active && (
              <text x={node.x} y={node.y + r + 12} textAnchor="middle" fill={C.red} fontSize="8" fontFamily="monospace">ALERT</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ─── Traffic Chart ────────────────────────────────────────────────────────────
function TrafficBar({ history }) {
  const max = Math.max(...history.map((h) => h.total), 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 60 }}>
      {history.slice(-24).map((h, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
          <div style={{ width: "100%", background: C.red, height: `${(h.malicious / max) * 52}px`, minHeight: h.malicious > 0 ? 2 : 0, borderRadius: "1px 1px 0 0" }} />
          <div style={{ width: "100%", background: C.green, height: `${(h.benign / max) * 52}px`, minHeight: h.benign > 0 ? 2 : 0, borderRadius: "1px 1px 0 0" }} />
        </div>
      ))}
    </div>
  );
}

// ─── Panel Wrapper ────────────────────────────────────────────────────────────
function Panel({ title, children, style, badge, badgeColor }) {
  return (
    <div style={{
      background: C.panel, border: `1px solid ${C.border}`, borderRadius: 6,
      padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10, ...style
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ color: C.accent, fontSize: 10, fontWeight: 700, fontFamily: "monospace", letterSpacing: 2, textTransform: "uppercase" }}>
          {title}
        </span>
        {badge !== undefined && (
          <span style={{ background: badgeColor || C.accent, color: C.bg, borderRadius: 10, padding: "1px 8px", fontSize: 10, fontWeight: 700, fontFamily: "monospace" }}>
            {badge}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function CloudIDS() {
  const [alerts, setAlerts] = useState(() => Array.from({ length: 12 }, generateAlert));
  const [stats, setStats] = useState({ total: 0, blocked: 0, threats: 0, packets: 0 });
  const [traffic, setTraffic] = useState(() =>
    Array.from({ length: 24 }, () => ({ benign: randInt(200, 800), malicious: randInt(0, 80), total: 0 })).map(h => ({ ...h, total: h.benign + h.malicious }))
  );
  const [cpuHist, setCpuHist] = useState(() => Array.from({ length: 20 }, () => randInt(20, 60)));
  const [memHist, setMemHist] = useState(() => Array.from({ length: 20 }, () => randInt(40, 70)));
  const [netHist, setNetHist] = useState(() => Array.from({ length: 20 }, () => randInt(10, 90)));
  const [mlMetrics] = useState({
    accuracy: 97.4, precision: 96.8, recall: 98.1, f1: 97.4,
    falsePositive: 2.6, latency: 18,
  });
  const [cpu, setCpu] = useState(42);
  const [mem, setMem] = useState(61);
  const [net, setNet] = useState(55);
  const [status, setStatus] = useState("ACTIVE");
  const [paused, setPaused] = useState(false);
  const [tab, setTab] = useState("dashboard");
  const [filter, setFilter] = useState("ALL");

  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);

  const handleSimulateThreat = useCallback(() => {
    const simulated = {
      ...generateAlert(),
      severity: "CRITICAL",
      type: pick(["DDoS", "Zero-Day", "Ransomware", "SQL Injection"]),
      blocked: true,
    };
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      fetch("http://localhost:5000/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(simulated),
      }).catch(() => {});
    } else {
      setAlerts(prev => [simulated, ...prev.slice(0, 49)]);
      setStats(prev => ({
        total: prev.total + 1,
        blocked: prev.blocked + 1,
        threats: prev.threats + 1,
        packets: prev.packets + simulated.packets,
      }));
    }
  }, []);

  const handleExportCSV = useCallback(() => {
    const header = "time,type,src,dst,region,model,confidence,severity,packets,blocked";
    const rows = alerts.map(a =>
      [a.time, a.type, a.src, a.dst, a.region, a.model, a.confidence, a.severity, a.packets, a.blocked].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sentinelnet_ids_alerts.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, [alerts]);

  // 1️⃣ WebSocket Connection
  useEffect(() => {
    let ws;
    try {
      ws = new WebSocket("ws://localhost:5000");
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
      };

      ws.onmessage = (event) => {
        if (paused) return;
        const newAlert = JSON.parse(event.data);
        setAlerts(prev => (prev.some(a => a.id === newAlert.id) ? prev : [newAlert, ...prev.slice(0, 49)]));
        setStats(prev => ({
          total: prev.total + 1,
          blocked: prev.blocked + (newAlert.blocked ? 1 : 0),
          threats: prev.threats + (newAlert.severity === "CRITICAL" || newAlert.severity === "HIGH" ? 1 : 0),
          packets: prev.packets + (newAlert.packets || 0),
        }));
      };

      ws.onerror = () => {
        setConnected(false);
      };

      ws.onclose = () => {
        setConnected(false);
      };
    } catch {
      // Initial state is already disconnected
    }

    return () => {
      if (ws) ws.close();
    };
  }, [paused]);

  // 2️⃣ Fallback Simulation (Runs if not connected to backend)
  useEffect(() => {
    if (connected || paused) return;

    const interval = setInterval(() => {
      const newAlert = generateAlert();
      setAlerts(prev => [newAlert, ...prev.slice(0, 49)]);

      setStats(prev => ({
        total: prev.total + 1,
        blocked: prev.blocked + (newAlert.blocked ? 1 : 0),
        threats: prev.threats + (newAlert.severity === "CRITICAL" || newAlert.severity === "HIGH" ? 1 : 0),
        packets: prev.packets + newAlert.packets,
      }));

      setTraffic(prev => {
        const last = prev[prev.length - 1];
        const isMalicious = newAlert.blocked;
        const updated = {
          benign: last.benign + (isMalicious ? 0 : 1),
          malicious: last.malicious + (isMalicious ? 1 : 0),
          total: last.total + 1,
        };
        if (last.total > 15) return [...prev.slice(1), { benign: 0, malicious: 0, total: 0 }];
        return [...prev.slice(0, -1), updated];
      });

      const newCpu = Math.max(5, Math.min(98, cpu + rand(-8, 8)));
      const newMem = Math.max(20, Math.min(95, mem + rand(-3, 3)));
      const newNet = Math.max(5, Math.min(99, net + rand(-12, 12)));
      setCpu(newCpu);
      setMem(newMem);
      setNet(newNet);
      setCpuHist(p => [...p.slice(1), newCpu]);
      setMemHist(p => [...p.slice(1), newMem]);
      setNetHist(p => [...p.slice(1), newNet]);
    }, 1500);

    return () => clearInterval(interval);
  }, [connected, paused, cpu, mem, net]);

  const filteredAlerts = filter === "ALL" ? alerts : alerts.filter(a => a.severity === filter);

  const attackDist = ATTACK_TYPES.map(type => ({
    type, count: alerts.filter(a => a.type === type).length
  })).sort((a, b) => b.count - a.count);

  const maxAttack = Math.max(...attackDist.map(a => a.count), 1);

  const BASE_MODEL_ACC = {
    "Random Forest": 98.2,
    "LSTM": 96.9,
    "Isolation Forest": 95.4,
    "XGBoost": 98.7,
    "Autoencoder": 96.1,
  };

  const modelPerf = ML_MODELS.map(m => ({
    model: m,
    detections: alerts.filter(a => a.model === m).length,
    accuracy: BASE_MODEL_ACC[m] || 96.5,
  }));

  return (
    <div style={{
  background: C.bg,
  minHeight: "100vh",
  width: "100%",
  fontFamily: "monospace",
  color: C.text,
  padding: "0",
  margin: 0,
  overflowX: "hidden",
  display: "flex",
  flexDirection: "column",
  fontSize: 12,
}}>
      {/* ── Header ── */}
      <div style={{
        background: C.panel, borderBottom: `2px solid ${C.accent}`,
        padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between",
        flexShrink: 0, flexWrap: "wrap", gap: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* Shield Icon */}
          <svg width="32" height="32" viewBox="0 0 32 32">
            <path d="M16 2 L28 7 L28 18 C28 24 22 29 16 31 C10 29 4 24 4 18 L4 7 Z"
              fill="none" stroke={C.accent} strokeWidth="1.5" />
            <path d="M16 4 L26 8.5 L26 18 C26 23 21 27 16 29 C11 27 6 23 6 18 L6 8.5 Z"
              fill={C.accent} fillOpacity="0.1" stroke="none" />
            <text x="16" y="20" textAnchor="middle" fill={C.accent} fontSize="11" fontWeight="900">✦</text>
          </svg>
          <div>
            <div style={{ color: C.accent, fontSize: 15, fontWeight: 900, letterSpacing: 3 }}>SENTINEL·NET IDS</div>
            <div style={{ color: C.dim, fontSize: 9, letterSpacing: 2 }}>DISTRIBUTED ML CLOUD INTRUSION DETECTION SYSTEM</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          {["dashboard", "alerts", "models", "architecture"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              background: tab === t ? C.accent : "transparent",
              color: tab === t ? C.bg : C.dim,
              border: `1px solid ${tab === t ? C.accent : C.border}`,
              borderRadius: 4, padding: "4px 12px", cursor: "pointer",
              fontSize: 10, fontFamily: "monospace", fontWeight: 700, letterSpacing: 1, textTransform: "uppercase",
            }}>{t}</button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={handleSimulateThreat} style={{
            background: "rgba(255,51,102,0.14)", color: C.red, border: `1px solid ${C.red}`,
            borderRadius: 4, padding: "4px 9px", cursor: "pointer", fontSize: 9, fontFamily: "monospace", fontWeight: 700,
          }}>⚡ SIMULATE ATTACK</button>
          <button onClick={() => { setPaused(p => !p); setStatus(s => s === "ACTIVE" ? "PAUSED" : "ACTIVE"); }} style={{
            background: "transparent", color: paused ? C.yellow : C.accent, border: `1px solid ${paused ? C.yellow : C.border}`,
            borderRadius: 4, padding: "4px 9px", cursor: "pointer", fontSize: 9, fontFamily: "monospace", fontWeight: 700,
          }}>{paused ? "▶ RESUME" : "⏸ PAUSE"}</button>
          <button onClick={handleExportCSV} style={{
            background: "transparent", color: C.green, border: `1px solid ${C.border}`,
            borderRadius: 4, padding: "4px 9px", cursor: "pointer", fontSize: 9, fontFamily: "monospace", fontWeight: 700,
          }}>⬇ CSV</button>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: paused ? C.yellow : C.green, boxShadow: `0 0 8px ${paused ? C.yellow : C.green}` }} />
            <span style={{ color: paused ? C.yellow : C.green, fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>
              {connected ? "LIVE WS" : "DEMO"} · {status}
            </span>
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{ flex: 1, overflow: "auto", padding: 14 }}>

        {/* ═══════════════ DASHBOARD TAB ═══════════════ */}
        {tab === "dashboard" && (
          <div style={{
  display: "grid",
  gap: 12,
  width: "100%",
  gridTemplateColumns: "repeat(6, 1fr)",
  gridTemplateRows: "auto auto auto"
}}>

            {/* KPI Cards */}
            {[
              { label: "TOTAL EVENTS", value: (14892 + stats.total).toLocaleString(), color: C.accent, icon: "◈" },
              { label: "THREATS BLOCKED", value: (8341 + stats.blocked).toLocaleString(), color: C.red, icon: "⊘" },
              { label: "ACTIVE NODES", value: "6 / 6", color: C.green, icon: "◉" },
              { label: "ML MODELS ACTIVE", value: ML_MODELS.length, color: C.yellow, icon: "⬡" },
            ].map((kpi) => (
              <Panel key={kpi.label} title={kpi.label} style={{ gridColumn: "span 1" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ color: kpi.color, fontSize: 28, lineHeight: 1 }}>{kpi.icon}</span>
                  <span style={{ color: kpi.color, fontSize: 26, fontWeight: 900, letterSpacing: -1 }}>{kpi.value}</span>
                </div>
              </Panel>
            ))}

            {/* System Health Gauges */}
            <Panel title="SYSTEM HEALTH" style={{ gridColumn: "span 2", gridRow: "span 2" }}>
              <div style={{ display: "flex", justifyContent: "space-around", flexWrap: "wrap", gap: 8 }}>
                <Gauge value={cpu} color={cpu > 80 ? C.red : cpu > 60 ? C.orange : C.green} label="CPU LOAD" />
                <Gauge value={mem} color={mem > 85 ? C.red : mem > 70 ? C.orange : C.accent} label="MEMORY" />
                <Gauge value={net} color={C.yellow} label="NETWORK" />
                <Gauge value={mlMetrics.accuracy} color={C.green} label="ML ACCURACY" />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ color: C.dim, fontSize: 9, letterSpacing: 1, marginBottom: 3 }}>CPU HISTORY</div>
                  <Sparkline data={cpuHist} color={C.green} width={95} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: C.dim, fontSize: 9, letterSpacing: 1, marginBottom: 3 }}>MEM HISTORY</div>
                  <Sparkline data={memHist} color={C.yellow} width={95} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: C.dim, fontSize: 9, letterSpacing: 1, marginBottom: 3 }}>NET I/O</div>
                  <Sparkline data={netHist} color={C.accent} width={95} />
                </div>
              </div>
            </Panel>

            {/* Node Map */}
            <Panel title="CLOUD NODE TOPOLOGY" style={{ gridColumn: "span 4", gridRow: "span 2" }}>
              <div style={{ height: 240 }}>
                <NodeMap alerts={alerts} />
              </div>
            </Panel>

            {/* Traffic */}
            <Panel title="TRAFFIC ANALYSIS (24 TICKS)" style={{ gridColumn: "span 3" }}>
              <TrafficBar history={traffic} />
              <div style={{ display: "flex", gap: 16 }}>
                <span style={{ color: C.green, fontSize: 10 }}>■ BENIGN</span>
                <span style={{ color: C.red, fontSize: 10 }}>■ MALICIOUS</span>
              </div>
            </Panel>

            {/* Attack Distribution */}
            <Panel title="ATTACK DISTRIBUTION" style={{ gridColumn: "span 3" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {attackDist.map((a) => (
                  <div key={a.type} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ color: C.dim, width: 90, fontSize: 9 }}>{a.type}</span>
                    <div style={{ flex: 1, height: 8, background: C.border, borderRadius: 2 }}>
                      <div style={{ width: `${(a.count / maxAttack) * 100}%`, height: "100%", background: `linear-gradient(90deg, ${C.red}, ${C.orange})`, borderRadius: 2, transition: "width 0.5s" }} />
                    </div>
                    <span style={{ color: C.accent, width: 20, textAlign: "right", fontSize: 10 }}>{a.count}</span>
                  </div>
                ))}
              </div>
            </Panel>

            {/* Recent Alerts */}
            <Panel title="LIVE ALERT FEED" badge={alerts.length} badgeColor={C.red} style={{ gridColumn: "span 6" }}>
              <div style={{ maxHeight: 200, overflow: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10 }}>
                  <thead>
                    <tr style={{ color: C.dim, borderBottom: `1px solid ${C.border}` }}>
                      {["TIME", "TYPE", "SOURCE IP", "REGION", "MODEL", "CONFIDENCE", "SEVERITY", "STATUS"].map(h => (
                        <th key={h} style={{ padding: "3px 8px", textAlign: "left", fontWeight: 700, letterSpacing: 1 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.slice(0, 15).map((a) => (
                      <tr key={a.id} style={{ borderBottom: `1px solid ${C.border}`, opacity: 0.9 }}>
                        <td style={{ padding: "4px 8px", color: C.dim }}>{a.time}</td>
                        <td style={{ padding: "4px 8px", color: C.accent }}>{a.type}</td>
                        <td style={{ padding: "4px 8px", color: C.text }}>{a.src}</td>
                        <td style={{ padding: "4px 8px", color: C.dim }}>{a.region}</td>
                        <td style={{ padding: "4px 8px", color: C.yellow }}>{a.model}</td>
                        <td style={{ padding: "4px 8px", color: C.green }}>{a.confidence}%</td>
                        <td style={{ padding: "4px 8px" }}>
                          <span style={{ background: SEV_COLOR[a.severity] + "22", color: SEV_COLOR[a.severity], border: `1px solid ${SEV_COLOR[a.severity]}44`, borderRadius: 3, padding: "1px 6px", fontSize: 9, fontWeight: 700 }}>
                            {a.severity}
                          </span>
                        </td>
                        <td style={{ padding: "4px 8px" }}>
                          <span style={{ color: a.blocked ? C.green : C.red, fontWeight: 700 }}>
                            {a.blocked ? "✓ BLOCKED" : "⚠ PASSED"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        )}

        {/* ═══════════════ ALERTS TAB ═══════════════ */}
        {tab === "alerts" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ color: C.dim, fontSize: 10 }}>FILTER:</span>
              {["ALL", ...SEVERITIES].map(f => (
                <button key={f} onClick={() => setFilter(f)} style={{
                  background: filter === f ? SEV_COLOR[f] || C.accent : "transparent",
                  color: filter === f ? C.bg : SEV_COLOR[f] || C.dim,
                  border: `1px solid ${SEV_COLOR[f] || C.border}`,
                  borderRadius: 3, padding: "3px 10px", cursor: "pointer",
                  fontSize: 10, fontFamily: "monospace", fontWeight: 700,
                }}>{f}</button>
              ))}
              <span style={{ marginLeft: "auto", color: C.dim, fontSize: 10 }}>{filteredAlerts.length} events</span>
            </div>

            <Panel title="SECURITY EVENTS" style={{}}>
              <div style={{ maxHeight: "calc(100vh - 200px)", overflow: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                  <thead style={{ position: "sticky", top: 0, background: C.panel }}>
                    <tr style={{ color: C.dim, borderBottom: `1px solid ${C.border}` }}>
                      {["#", "TIME", "ATTACK TYPE", "SOURCE IP", "DEST IP", "REGION", "ML MODEL", "CONFIDENCE", "PACKETS", "SEVERITY", "ACTION"].map(h => (
                        <th key={h} style={{ padding: "5px 10px", textAlign: "left", fontWeight: 700, letterSpacing: 1, fontSize: 9 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAlerts.map((a, i) => (
                      <tr key={a.id} style={{
                        borderBottom: `1px solid ${C.border}`,
                        background: a.severity === "CRITICAL" ? "#ff336608" : "transparent",
                      }}>
                        <td style={{ padding: "5px 10px", color: C.muted }}>{i + 1}</td>
                        <td style={{ padding: "5px 10px", color: C.dim }}>{a.time}</td>
                        <td style={{ padding: "5px 10px", color: C.accent, fontWeight: 700 }}>{a.type}</td>
                        <td style={{ padding: "5px 10px", color: C.text }}>{a.src}</td>
                        <td style={{ padding: "5px 10px", color: C.text }}>{a.dst}</td>
                        <td style={{ padding: "5px 10px", color: C.dim }}>{a.region}</td>
                        <td style={{ padding: "5px 10px", color: C.yellow }}>{a.model}</td>
                        <td style={{ padding: "5px 10px", color: C.green }}>{a.confidence}%</td>
                        <td style={{ padding: "5px 10px", color: C.dim }}>{a.packets.toLocaleString()}</td>
                        <td style={{ padding: "5px 10px" }}>
                          <span style={{ background: SEV_COLOR[a.severity] + "22", color: SEV_COLOR[a.severity], border: `1px solid ${SEV_COLOR[a.severity]}44`, borderRadius: 3, padding: "2px 7px", fontSize: 9, fontWeight: 700 }}>
                            {a.severity}
                          </span>
                        </td>
                        <td style={{ padding: "5px 10px" }}>
                          <span style={{ color: a.blocked ? C.green : C.orange, fontSize: 10, fontWeight: 700 }}>
                            {a.blocked ? "BLOCKED" : "MONITOR"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        )}

        {/* ═══════════════ MODELS TAB ═══════════════ */}
        {tab === "models" && (
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "1fr 1fr" }}>
            <Panel title="ML MODEL PERFORMANCE" style={{ gridColumn: "span 2" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10 }}>
                {modelPerf.map((m) => (
                  <div key={m.model} style={{
                    background: C.bg, border: `1px solid ${C.border}`, borderRadius: 6, padding: "12px 10px",
                    display: "flex", flexDirection: "column", gap: 8,
                  }}>
                    <div style={{ color: C.accent, fontSize: 10, fontWeight: 700, letterSpacing: 1 }}>{m.model}</div>
                    <div>
                      <div style={{ color: C.dim, fontSize: 9 }}>ACCURACY</div>
                      <div style={{ color: C.green, fontSize: 20, fontWeight: 900 }}>{m.accuracy}%</div>
                    </div>
                    <div>
                      <div style={{ color: C.dim, fontSize: 9 }}>DETECTIONS</div>
                      <div style={{ color: C.yellow, fontSize: 16, fontWeight: 700 }}>{m.detections}</div>
                    </div>
                    <div style={{ height: 4, background: C.border, borderRadius: 2 }}>
                      <div style={{ width: `${m.accuracy}%`, height: "100%", background: `linear-gradient(90deg, ${C.accent}, ${C.green})`, borderRadius: 2 }} />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="CONFUSION MATRIX (ENSEMBLE)">
              <div style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr", gap: 4, alignItems: "center" }}>
                <div />
                <div style={{ color: C.dim, fontSize: 9, textAlign: "center" }}>PRED: NORMAL</div>
                <div style={{ color: C.dim, fontSize: 9, textAlign: "center" }}>PRED: ATTACK</div>
                <div style={{ color: C.dim, fontSize: 9 }}>ACTUAL: NORMAL</div>
                <div style={{ background: C.green + "22", border: `1px solid ${C.green}44`, borderRadius: 4, padding: 16, textAlign: "center", color: C.green, fontSize: 18, fontWeight: 900 }}>9,841<div style={{ fontSize: 9, color: C.dim, fontWeight: 400 }}>TRUE NEG</div></div>
                <div style={{ background: C.orange + "22", border: `1px solid ${C.orange}44`, borderRadius: 4, padding: 16, textAlign: "center", color: C.orange, fontSize: 18, fontWeight: 900 }}>263<div style={{ fontSize: 9, color: C.dim, fontWeight: 400 }}>FALSE POS</div></div>
                <div style={{ color: C.dim, fontSize: 9 }}>ACTUAL: ATTACK</div>
                <div style={{ background: C.red + "22", border: `1px solid ${C.red}44`, borderRadius: 4, padding: 16, textAlign: "center", color: C.red, fontSize: 18, fontWeight: 900 }}>187<div style={{ fontSize: 9, color: C.dim, fontWeight: 400 }}>FALSE NEG</div></div>
                <div style={{ background: C.green + "22", border: `1px solid ${C.green}44`, borderRadius: 4, padding: 16, textAlign: "center", color: C.green, fontSize: 18, fontWeight: 900 }}>8,109<div style={{ fontSize: 9, color: C.dim, fontWeight: 400 }}>TRUE POS</div></div>
              </div>
            </Panel>

            <Panel title="EVALUATION METRICS">
              {[
                { name: "Accuracy", value: mlMetrics.accuracy, color: C.green },
                { name: "Precision", value: mlMetrics.precision, color: C.accent },
                { name: "Recall", value: mlMetrics.recall, color: C.yellow },
                { name: "F1 Score", value: mlMetrics.f1, color: C.orange },
                { name: "False Positive Rate", value: mlMetrics.falsePositive, color: C.red },
              ].map((m) => (
                <div key={m.name} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <span style={{ color: C.dim, width: 140, fontSize: 10 }}>{m.name}</span>
                  <div style={{ flex: 1, height: 10, background: C.border, borderRadius: 2 }}>
                    <div style={{ width: `${m.value}%`, height: "100%", background: m.color, borderRadius: 2, transition: "width 0.5s" }} />
                  </div>
                  <span style={{ color: m.color, fontWeight: 700, width: 45, textAlign: "right" }}>{m.value}%</span>
                </div>
              ))}
              <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 8, marginTop: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: C.dim, fontSize: 10 }}>
                  <span>Avg Detection Latency</span>
                  <span style={{ color: C.accent }}>{mlMetrics.latency} ms</span>
                </div>
              </div>
            </Panel>

            <Panel title="FEATURE IMPORTANCE" style={{ gridColumn: "span 2" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
                {[
                  { feature: "Packet Rate (pps)", importance: 94 },
                  { feature: "Byte Rate (Bps)", importance: 89 },
                  { feature: "Flow Duration", importance: 82 },
                  { feature: "Protocol Type", importance: 78 },
                  { feature: "Port Number", importance: 75 },
                  { feature: "TCP Flags", importance: 71 },
                  { feature: "Inter-arrival Time", importance: 67 },
                  { feature: "Connection State", importance: 64 },
                ].map((f) => (
                  <div key={f.feature} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ color: C.dim, width: 160, fontSize: 10 }}>{f.feature}</span>
                    <div style={{ flex: 1, height: 8, background: C.border, borderRadius: 2 }}>
                      <div style={{ width: `${f.importance}%`, height: "100%", background: `linear-gradient(90deg, ${C.accent}88, ${C.accent})`, borderRadius: 2 }} />
                    </div>
                    <span style={{ color: C.accent, fontSize: 10, width: 30, textAlign: "right" }}>{f.importance}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        )}

        {/* ═══════════════ ARCHITECTURE TAB ═══════════════ */}
        {tab === "architecture" && (
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "1fr 1fr" }}>
            <Panel title="SYSTEM ARCHITECTURE" style={{ gridColumn: "span 2" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {[
                  { layer: "INTERNET / EXTERNAL TRAFFIC", color: C.red, desc: "Raw inbound traffic from the public internet across all regions", icon: "🌐" },
                  { layer: "EDGE COLLECTORS (6 REGIONS)", color: C.orange, desc: "Distributed packet capture agents deployed at each cloud region entry point", icon: "📡" },
                  { layer: "STREAM PROCESSING (KAFKA + FLINK)", color: C.yellow, desc: "Real-time data streaming pipeline for low-latency feature extraction", icon: "⚡" },
                  { layer: "FEATURE ENGINEERING SERVICE", color: C.accent, desc: "Extracts 80+ network features: flow stats, protocol flags, timing patterns", icon: "⚙️" },
                  { layer: "ML INFERENCE CLUSTER (5 MODELS)", color: C.green, desc: "Ensemble of RF, LSTM, Isolation Forest, XGBoost, Autoencoder running in parallel", icon: "🧠" },
                  { layer: "DECISION ENGINE + VOTING", color: C.green, desc: "Majority voting across models with confidence weighting for final classification", icon: "⚖️" },
                  { layer: "RESPONSE ORCHESTRATOR", color: C.accent, desc: "Automated threat response: block IPs, throttle connections, alert SOC team", icon: "🛡️" },
                  { layer: "CENTRAL NEXUS + DASHBOARD", color: C.text, desc: "Aggregated visibility, analytics, and reporting across all cloud nodes", icon: "📊" },
                ].map((l, i) => (
                  <div key={l.layer} style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 14px", border: `1px solid ${C.border}`, borderRadius: 5, marginBottom: 4, background: C.bg }}>
                    <span style={{ fontSize: 18, width: 24 }}>{l.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ color: l.color, fontWeight: 700, fontSize: 11, letterSpacing: 1 }}>{i + 1}. {l.layer}</div>
                      <div style={{ color: C.dim, fontSize: 10, marginTop: 2 }}>{l.desc}</div>
                    </div>
                    {i < 7 && (
                      <div style={{ color: C.muted, fontSize: 18 }}>↓</div>
                    )}
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="CLOUD STACK">
              {[
                { cat: "COMPUTE", items: ["AWS EC2 / Azure VMs (Auto-scaling)", "Kubernetes (EKS) for ML containers", "AWS Lambda for edge preprocessing"] },
                { cat: "NETWORKING", items: ["VPC with private subnets", "AWS WAF + Shield (DDoS mitigation)", "CloudFront CDN for global distribution"] },
                { cat: "STORAGE & DB", items: ["Amazon S3 (raw packet logs)", "InfluxDB (time-series metrics)", "Redis (real-time feature cache)"] },
                { cat: "ML PIPELINE", items: ["MLflow (model registry + tracking)", "SageMaker (training + deployment)", "Feature Store (Feast / Tecton)"] },
                { cat: "MONITORING", items: ["Prometheus + Grafana", "AWS CloudWatch alarms", "ELK Stack (log aggregation)"] },
              ].map((s) => (
                <div key={s.cat} style={{ marginBottom: 10 }}>
                  <div style={{ color: C.accent, fontSize: 9, fontWeight: 700, letterSpacing: 2, marginBottom: 4 }}>{s.cat}</div>
                  {s.items.map(i => (
                    <div key={i} style={{ color: C.text, fontSize: 10, padding: "2px 0 2px 8px", borderLeft: `2px solid ${C.border}` }}>• {i}</div>
                  ))}
                </div>
              ))}
            </Panel>

            <Panel title="DATASET & TRAINING">
              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 11 }}>
                {[
                  { k: "Dataset", v: "CICIDS-2017 + NSL-KDD + Custom" },
                  { k: "Total Samples", v: "2.8M network flows" },
                  { k: "Train / Val / Test", v: "70% / 15% / 15%" },
                  { k: "Class Imbalance", v: "SMOTE oversampling applied" },
                  { k: "Retraining Frequency", v: "Weekly with new traffic data" },
                  { k: "Model Registry", v: "MLflow + versioned S3 artifacts" },
                  { k: "Inference Mode", v: "Online (streaming) + Batch" },
                  { k: "Avg Inference Latency", v: "< 20 ms per flow" },
                ].map(r => (
                  <div key={r.k} style={{ display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${C.border}`, paddingBottom: 5 }}>
                    <span style={{ color: C.dim }}>{r.k}</span>
                    <span style={{ color: C.accent }}>{r.v}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        )}
      </div>

      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: ${C.bg}; }
        ::-webkit-scrollbar-thumb { background: ${C.muted}; border-radius: 2px; }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </div>
  );
}