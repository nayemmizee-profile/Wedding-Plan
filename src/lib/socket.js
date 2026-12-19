"use client";

import { io } from "socket.io-client";

let socket = null;
let connecting = null;

export async function getSocket() {
  if (socket?.connected) return socket;
  if (connecting) return connecting;

  connecting = (async () => {
    const res = await fetch("/api/messages/socket-ticket");
    if (!res.ok) throw new Error("Could not connect to chat");

    const data = await res.json();

    socket = io(data.url, {
      auth: { ticket: data.ticket },
      transports: ["websocket", "polling"],
      reconnection: true,
    });

    socket.on("connect_error", () => {
      socket = null;
      connecting = null;
    });

    return socket;
  })().catch((error) => {
    connecting = null;
    throw error;
  });

  return connecting;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
  connecting = null;
}
