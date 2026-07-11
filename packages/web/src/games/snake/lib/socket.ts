"use client";

import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@snack/shared";

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** Socket.IO namespace for Snake — server mounts at io.of("/snake") */
export const SNAKE_NAMESPACE = "/snake";

let socket: GameSocket | null = null;

export function getWsUrl(): string {
  return process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";
}

export function getSocket(): GameSocket {
  if (socket) return socket;
  // Namespace is the path after the host (not a separate HTTP route)
  socket = io(`${getWsUrl()}${SNAKE_NAMESPACE}`, {
    autoConnect: true,
    transports: ["websocket", "polling"],
  }) as GameSocket;
  return socket;
}
