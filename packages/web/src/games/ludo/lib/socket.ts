"use client";

import { io, type Socket } from "socket.io-client";
import type { LudoClientToServer, LudoServerToClient } from "@game-arena/ludo-shared";

export type LudoSocket = Socket<LudoServerToClient, LudoClientToServer>;

export const LUDO_NAMESPACE = "/ludo";

let socket: LudoSocket | null = null;

export function getWsUrl(): string {
  return process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";
}

export function getLudoSocket(): LudoSocket {
  if (socket) return socket;
  socket = io(`${getWsUrl()}${LUDO_NAMESPACE}`, {
    autoConnect: true,
    transports: ["websocket", "polling"],
    // Survive brief tab freezes; reconnect with same engine
    reconnection: true,
    reconnectionAttempts: 15,
    reconnectionDelay: 500,
  }) as LudoSocket;
  return socket;
}
