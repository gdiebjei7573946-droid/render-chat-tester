const http = require("http");
const WebSocket = require("ws");
const os = require("os");

const PORT = process.env.PORT || 3000;
const TOKEN = process.env.TEST_TOKEN;

if (!TOKEN) {
  console.error("ERROR: TEST_TOKEN environment variable is missing.");
  process.exit(1);
}

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    if (req.headers.authorization !== `Bearer ${TOKEN}`) {
      res.writeHead(401);
      return res.end("Unauthorized");
    }

    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      status: "online",
      connections: wss.clients.size,
      memoryMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
      uptimeSeconds: Math.round(process.uptime()),
      cpuCount: os.cpus().length
    }));
  }

  res.writeHead(200);
  res.end("WebSocket tester is running.");
});

const wss = new WebSocket.Server({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  if (
    req.url !== "/ws" ||
    req.headers.authorization !== `Bearer ${TOKEN}`
  ) {
    socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
    return socket.destroy();
  }

  wss.handleUpgrade(req, socket, head, ws => {
    wss.emit("connection", ws, req);
  });
});

wss.on("connection", ws => {
  ws.on("message", message => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });

  ws.on("error", () => {});
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
