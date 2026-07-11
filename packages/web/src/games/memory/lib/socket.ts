import { io, type Socket } from "socket.io-client";
import type { ClientToServer, ServerToClient } from "@game-arena/memory-shared";

type TypedSocket = Socket<ServerToClient, ClientToServer>;

let socket: TypedSocket | null = null;

function wsUrl(): string {
  return process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";
}

export function getMemorySocket(): TypedSocket {
  if (!socket) {
    socket = io(`${wsUrl()}/memory`, {
      autoConnect: false,
      transports: ["websocket", "polling"],
    }) as TypedSocket;
  }
  return socket;
}
