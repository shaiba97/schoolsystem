import { io, type Socket } from "socket.io-client";

let instance: Socket | null = null;

/**
 * Returns a shared socket.io client, or `null` when no public socket URL is
 * configured. The platform control plane does not yet expose a socket gateway,
 * so this stays inert until `NEXT_PUBLIC_SOCKET_URL` is set and a platform
 * gateway lands on the backend.
 */
export function getSocket(): Socket | null {
  if (typeof window === "undefined") return null;
  const url = process.env.NEXT_PUBLIC_SOCKET_URL;
  if (!url) return null;
  if (instance) return instance;
  instance = io(url, {
    autoConnect: false,
    withCredentials: true,
    transports: ["websocket", "polling"],
  });
  return instance;
}

export function disconnectSocket(): void {
  if (instance) {
    instance.disconnect();
    instance = null;
  }
}