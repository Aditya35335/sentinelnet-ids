# SentinelNet IDS — Distributed ML Cloud Intrusion Detection System

A real-time cybersecurity SOC dashboard and telemetry pipeline built with **React 19 + Vite**, **Node.js + Express + WebSockets**, **MongoDB (with automatic Standalone In-Memory fallback)**, and an optional **Python Scapy** live packet sniffer.

## Key Capabilities
- **Real-Time SOC Command Dashboard:** Live KPI cards (Total Events, Threats Blocked, Active Cloud Nodes, Active ML Models), SVG System Health Gauges (CPU, Memory, Network, ML Accuracy), Sparkline histories, Cloud Node Topology map across 6 AWS/cloud regions, 24-tick Traffic Bar chart, Attack Distribution breakdown, and Live Alert Feed.
- **Interactive Threat Controls:** `SIMULATE ATTACK` trigger, `PAUSE / RESUME` stream toggle, and one-click `CSV` alert log export.
- **Security Events Explorer (`Alerts` tab):** Severity filtering (`ALL`, `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) with source/destination IP, region, ML model, confidence score, packet count, and mitigation status.
- **ML Ensemble Benchmarks (`Models` tab):** Accuracy & detection counts across 5 ML models (`Random Forest`, `LSTM`, `Isolation Forest`, `XGBoost`, `Autoencoder`), Ensemble Confusion Matrix, Evaluation Metrics (`Accuracy`, `Precision`, `Recall`, `F1`, `FPR`), and Top Feature Importance chart.
- **Architecture & Cloud Stack (`Architecture` tab):** End-to-end 8-layer streaming detection architecture, cloud stack inventory, and CICIDS-2017 / NSL-KDD training pipeline summary.
- **WebSocket Backend & Optional Packet Sniffer (`cloud-ids-backend/`):** Streams real-time alerts over `ws://localhost:5000` and `POST /alert` / `GET /alerts`.

## Quickstart
### 1. Frontend (React + Vite)
```bash
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. (Works standalone in Demo Mode even without running the backend!)

### 2. Optional Real-Time WebSocket Backend
```bash
cd cloud-ids-backend
npm install
npm start
```
Runs at `http://localhost:5000` (connects to MongoDB if running, or falls back cleanly to in-memory storage).

### 3. Optional Python Scapy Packet Sniffer (Requires Admin/Npcap)
```bash
pip install scapy requests
python cloud-ids-backend/sniffer.py
```
