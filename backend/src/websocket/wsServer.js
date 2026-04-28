const { WebSocketServer } = require("ws");

let wss;

function initWebSocket(server) {
  wss = new WebSocketServer({ server });

  wss.on("connection", (ws) => {
    console.log("WebSocket client connected");
    ws.on("close", () => console.log("WebSocket client disconnected"));
  });

  console.log("WebSocket server initialized");
}

// Broadcast any event to ALL connected clients
function broadcast(eventObj) {
  if (!wss) return;
  const msg = JSON.stringify(eventObj);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(msg);
    }
  });
}

module.exports = { initWebSocket, broadcast };