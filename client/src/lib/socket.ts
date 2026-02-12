import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

// In production, connect to the same origin (Express serves everything).
// In dev, connect to the local backend server.
const SOCKET_URL =
  import.meta.env.DEV
    ? 'http://localhost:3001'
    : window.location.origin;

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket(token: string): Socket {
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket?.id);
  });

  socket.on('connect_error', (err) => {
    console.error('Socket connection error:', err.message);
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
