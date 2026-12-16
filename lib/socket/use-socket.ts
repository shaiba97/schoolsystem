"use client";

import * as React from "react";
import { getSocket } from "./socket-client";
import type { Socket } from "socket.io-client";

export function useSocket(): { socket: Socket | null; connected: boolean } {
  const [connected, setConnected] = React.useState(false);
  const socket = React.useMemo(() => getSocket(), []);

  React.useEffect(() => {
    if (!socket) return;
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, [socket]);

  return { socket, connected };
}