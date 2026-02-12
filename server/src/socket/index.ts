import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';
import { registerChatHandlers } from './chatHandler.js';
import { registerVoiceHandlers } from './voiceHandler.js';

// Track online users: userId -> Set of socketIds
const onlineUsers = new Map<string, Set<string>>();

export function setupSocketIO(httpServer: HttpServer) {
  const isProduction = process.env.NODE_ENV === 'production';

  const io = new Server(httpServer, {
    cors: isProduction
      ? undefined  // Same origin in production, no CORS needed
      : {
          origin: process.env.CLIENT_URL || 'http://localhost:5173',
          methods: ['GET', 'POST'],
          credentials: true,
        },
  });

  // Auth middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, username: true },
      });

      if (!user) return next(new Error('User not found'));

      socket.data.userId = user.id;
      socket.data.username = user.username;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.data.userId as string;
    const username = socket.data.username as string;
    console.log(`User connected: ${username} (${socket.id})`);

    // Track online status
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId)!.add(socket.id);

    // Update user status to ONLINE
    await prisma.user.update({
      where: { id: userId },
      data: { status: 'ONLINE' },
    });

    // Join user's server rooms for presence broadcasts
    const memberships = await prisma.serverMember.findMany({
      where: { userId },
      select: { serverId: true },
    });
    for (const m of memberships) {
      socket.join(`server:${m.serverId}`);
    }

    // Broadcast online status to all servers the user is in
    for (const m of memberships) {
      socket.to(`server:${m.serverId}`).emit('presence:update', {
        userId,
        status: 'ONLINE',
      });
    }

    // Register handlers
    registerChatHandlers(io, socket, userId);
    registerVoiceHandlers(io, socket, userId, username);

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${username} (${socket.id})`);

      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);

          // Update user status to OFFLINE
          await prisma.user.update({
            where: { id: userId },
            data: { status: 'OFFLINE' },
          });

          // Broadcast offline status
          for (const m of memberships) {
            socket.to(`server:${m.serverId}`).emit('presence:update', {
              userId,
              status: 'OFFLINE',
            });
          }
        }
      }
    });
  });

  return io;
}
