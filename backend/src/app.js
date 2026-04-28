const express = require("express");
const http = require("http");
const cors = require("cors");
const pool = require("./db/pool");
const { initWebSocket } = require("./websocket/wsServer");
const { startAnomalyDetector } = require("./jobs/anomalyDetector");
const { startSimulator } = require("./jobs/simulator");

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/gyms", require("./routes/gyms"));
app.use("/api/anomalies", require("./routes/anomalies"));
app.use("/api/analytics", require("./routes/analytics"));
app.use("/api/simulator", require("./routes/simulator"));

// Health check
app.get("/health", (req, res) => res.json({ status: "ok" }));

// Create HTTP server (needed for WebSocket to share same port)
const server = http.createServer(app);

// Init WebSocket on same server
initWebSocket(server);

// Start background jobs
startAnomalyDetector();

const PORT = process.env.PORT || 3001;

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Backend running on port ${PORT}`);
  });
}

module.exports = { app, server };