import { Server, Socket } from 'socket.io';
import prisma from '../lib/prisma.js';

export function registerChatHandlers(io: Server, socket: Socket, userId: string) {
  // Join a text channel room
  socket.on('channel:join', (channelId: string) => {
    socket.join(`channel:${channelId}`);
  });

  // Leave a text channel room
  socket.on('channel:leave', (channelId: string) => {
    socket.leave(`channel:${channelId}`);
  });

  // Send a message
  socket.on('message:send', async (data: { channelId: string; content: string }) => {
    try {
      const { channelId, content } = data;
      if (!content?.trim()) return;

      const message = await prisma.message.create({
        data: {
          content: content.trim(),
          authorId: userId,
          channelId,
        },
        include: {
          author: {
            select: { id: true, username: true, avatarUrl: true },
          },
        },
      });

      io.to(`channel:${channelId}`).emit('message:new', message);
    } catch (error) {
      console.error('Message send error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Typing indicator
  socket.on('message:typing', (data: { channelId: string; username: string }) => {
    socket.to(`channel:${data.channelId}`).emit('message:typing', {
      userId,
      username: data.username,
      channelId: data.channelId,
    });
  });

  socket.on('message:stop-typing', (data: { channelId: string }) => {
    socket.to(`channel:${data.channelId}`).emit('message:stop-typing', {
      userId,
      channelId: data.channelId,
    });
  });
}
