import { createServer } from "node:http";
import { Server } from "socket.io";
import { SERVER_PORT_DEFAULT } from "@snack/shared";
import { registerSnakeNamespace } from "./games/snake/handlers";
import { registerLudoNamespace } from "./games/ludo/handlers";
import { registerPongNamespace } from "./games/pong/handlers";
import { registerTttNamespace } from "./games/ttt/handlers";
import { registerMemoryNamespace } from "./games/memory/handlers";
import { registerTankNamespace } from "./games/tank/handlers";

const PORT = Number(process.env.PORT || SERVER_PORT_DEFAULT);
const ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Play Grid Games server — namespaces: /snake, /ludo, /pong, /ttt, /memory, /tank\n");
});

const io = new Server(httpServer, {
  cors: {
    origin: ORIGIN.split(",").map((s) => s.trim()),
    methods: ["GET", "POST"],
  },
});

registerSnakeNamespace(io.of("/snake"));
registerLudoNamespace(io.of("/ludo"));
registerPongNamespace(io.of("/pong"));
registerTttNamespace(io.of("/ttt"));
registerMemoryNamespace(io.of("/memory"));
registerTankNamespace(io.of("/tank"));

httpServer.listen(PORT, () => {
  console.log(`[play-grid-games] listening on :${PORT}`);
  console.log(`[play-grid-games] CORS origin: ${ORIGIN}`);
  console.log(`[play-grid-games] namespaces: /snake, /ludo, /pong, /ttt, /memory, /tank`);
});


