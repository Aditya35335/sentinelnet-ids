const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/sentinelnet_ids";

app.use(express.json());
app.use(cors());

let mongoReady = false;
const memoryAlerts = [];

const AlertSchema = new mongoose.Schema({
    id: String,
    time: String,
    type: String,
    src: String,
    dst: String,
    region: String,
    model: String,
    severity: String,
    confidence: Number,
    blocked: Boolean,
    packets: Number
});

const Alert = mongoose.model("Alert", AlertSchema);

mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 2000 })
    .then(() => {
        mongoReady = true;
        console.log("MongoDB connected:", MONGO_URI);
    })
    .catch((err) => {
        mongoReady = false;
        console.warn("MongoDB unavailable (" + err.message + "). Running in Standalone In-Memory Mode.");
    });

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

function broadcast(alert) {
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(alert));
        }
    });
}

app.get("/health", (req, res) => {
    res.json({ status: "ok", service: "SentinelNet IDS Backend", storage: mongoReady ? "mongodb" : "in-memory" });
});

app.get("/alerts", async (req, res) => {
    try {
        if (mongoReady) {
            const list = await Alert.find().sort({ _id: -1 }).limit(50);
            return res.json(list);
        }
        return res.json(memoryAlerts.slice(0, 50));
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

app.post("/alert", async (req, res) => {
    try {
        const payload = {
            id: req.body.id || Math.random().toString(36).slice(2, 9),
            time: req.body.time || new Date().toISOString().split("T")[1].split(".")[0],
            type: req.body.type || "Anomaly",
            src: req.body.src || "0.0.0.0",
            dst: req.body.dst || "0.0.0.0",
            region: req.body.region || "us-east-1",
            model: req.body.model || "Random Forest",
            severity: req.body.severity || "MEDIUM",
            confidence: Number(req.body.confidence) || 95.0,
            blocked: Boolean(req.body.blocked),
            packets: Number(req.body.packets) || 100
        };

        if (mongoReady) {
            const alert = new Alert(payload);
            await alert.save();
            broadcast(alert);
        } else {
            memoryAlerts.unshift(payload);
            if (memoryAlerts.length > 200) memoryAlerts.pop();
            broadcast(payload);
        }
        return res.json({ status: "stored", alert: payload });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

server.listen(PORT, () => {
    console.log(`SentinelNet IDS backend running on http://localhost:${PORT}`);
});
