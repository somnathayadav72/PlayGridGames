"use client";

import { io, type Socket } from "socket.io-client";
import type { PongClientToServer, PongServerToClient } from "@game-arena/pong-shared";

export type PongSocket = Socket<PongServerToClient, PongClientToServer>;

export const PONG_NAMESPACE = "/pong";

let socket: PongSocket | null = null;

export function getWsUrl(): string {
  return process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";
}

export function getPongSocket(): PongSocket {
  if (socket) return socket;
  socket = io(`${getWsUrl()}${PONG_NAMESPACE}`, {
    autoConnect: true,
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 15,
    reconnectionDelay: 500,
  }) as PongSocket;
  return socket;
}
