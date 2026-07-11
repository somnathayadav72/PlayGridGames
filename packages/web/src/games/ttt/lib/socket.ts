"use client";

import { io, type Socket } from "socket.io-client";
import type { TttClientToServer, TttServerToClient } from "@game-arena/ttt-shared";

export type TttSocket = Socket<TttServerToClient, TttClientToServer>;

export const TTT_NAMESPACE = "/ttt";

let socket: TttSocket | null = null;

export function getWsUrl(): string {
  return process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";
}

export function getTttSocket(): TttSocket {
  if (socket) return socket;
  socket = io(`${getWsUrl()}${TTT_NAMESPACE}`, {
    autoConnect: true,
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 15,
    reconnectionDelay: 500,
  }) as TttSocket;
  return socket;
}
