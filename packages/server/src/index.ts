import { createServer } from "node:http";
import { Server } from "socket.io";
import { SERVER_PORT_DEFAULT } from "@snack/shared";
import { registerSnakeNamespace } from "./games/snake/handlers";
import { registerLudoNamespace } from "./games/ludo/handlers";

const PORT = Number(process.env.PORT || SERVER_PORT_DEFAULT);
const ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Game Arena server — namespaces: /snake, /ludo\n");
});

const io = new Server(httpServer, {
  cors: {
    origin: ORIGIN.split(",").map((s) => s.trim()),
    methods: ["GET", "POST"],
  },
});

registerSnakeNamespace(io.of("/snake"));
registerLudoNamespace(io.of("/ludo"));

httpServer.listen(PORT, () => {
  console.log(`[game-arena] listening on :${PORT}`);
  console.log(`[game-arena] CORS origin: ${ORIGIN}`);
  console.log(`[game-arena] namespaces: /snake, /ludo`);
});
