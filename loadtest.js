const WebSocket = require("ws");

const TARGET = process.env.TARGET_URL;
const TOKEN = process.env.TEST_TOKEN;

const TOTAL = Math.min(
  Number(process.env.TEST_CONNECTIONS || 50),
  200
);

const RATE = 5;
const HOLD_MS = 15000;

if (!TARGET || !TOKEN) {
  console.error("TARGET_URL and TEST_TOKEN are required.");
  process.exit(1);
}

const wsURL = new URL("/ws", TARGET);
wsURL.protocol = wsURL.protocol === "https:" ? "wss:" : "ws:";

let connected = 0;
let failed = 0;
let closed = 0;
const sockets = [];

function connect() {
  return new Promise(resolve => {
    const ws = new WebSocket(wsURL, {
      headers: {
        Authorization: `Bearer ${TOKEN}`
      },
      handshakeTimeout: 10000
    });

    sockets.push(ws);

    ws.once("open", () => {
      connected++;
      resolve();
    });

    ws.once("error", () => {
      failed++;
      resolve();
    });

    ws.once("close", () => {
      closed++;
    });
  });
}

async function main() {
  console.log(`Starting test: ${TOTAL} connections`);

  for (let i = 0; i < TOTAL; i++) {
    await connect();

    if ((i + 1) % 10 === 0) {
      console.log(`Attempted: ${i + 1}/${TOTAL}`);
    }

    await new Promise(r => setTimeout(r, 1000 / RATE));
  }

  console.log("Connection results:", {
    connected,
    failed,
    target: TOTAL
  });

  console.log(`Holding connections for ${HOLD_MS / 1000}s`);

  await new Promise(r => setTimeout(r, HOLD_MS));

  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) ws.close();
  }

  console.log("Test completed.");
  console.log({ connected, failed, closed });
}

main().catch(console.error);
