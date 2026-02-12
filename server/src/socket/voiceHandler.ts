import { Server, Socket } from 'socket.io';

// Track who is in each voice channel: channelId -> Set of { socketId, userId, username }
interface VoiceUser {
  socketId: string;
  userId: string;
  username: string;
}

const voiceChannels = new Map<string, Set<VoiceUser>>();

function getVoiceChannel(channelId: string) {
  if (!voiceChannels.has(channelId)) {
    voiceChannels.set(channelId, new Set());
  }
  return voiceChannels.get(channelId)!;
}

function getUsersInChannel(channelId: string): VoiceUser[] {
  const channel = voiceChannels.get(channelId);
  if (!channel) return [];
  return Array.from(channel);
}

function removeUserFromAllChannels(socketId: string): { channelId: string; userId: string; username: string } | null {
  for (const [channelId, users] of voiceChannels.entries()) {
    for (const user of users) {
      if (user.socketId === socketId) {
        users.delete(user);
        if (users.size === 0) voiceChannels.delete(channelId);
        return { channelId, userId: user.userId, username: user.username };
      }
    }
  }
  return null;
}

export function registerVoiceHandlers(io: Server, socket: Socket, userId: string, username: string) {
  // Join a voice channel
  socket.on('voice:join', (data: { channelId: string }) => {
    const { channelId } = data;

    // Leave any existing voice channel first
    const existing = removeUserFromAllChannels(socket.id);
    if (existing) {
      socket.leave(`voice:${existing.channelId}`);
      io.to(`voice:${existing.channelId}`).emit('voice:user-left', {
        userId: existing.userId,
        username: existing.username,
        channelId: existing.channelId,
        users: getUsersInChannel(existing.channelId),
      });
    }

    // Join new voice channel
    const channel = getVoiceChannel(channelId);
    const userEntry: VoiceUser = { socketId: socket.id, userId, username };
    channel.add(userEntry);
    socket.join(`voice:${channelId}`);

    // Tell the joiner about existing users (so they can create offers)
    const existingUsers = getUsersInChannel(channelId).filter((u) => u.socketId !== socket.id);
    socket.emit('voice:existing-users', { channelId, users: existingUsers });

    // Tell everyone else that a new user joined
    socket.to(`voice:${channelId}`).emit('voice:user-joined', {
      socketId: socket.id,
      userId,
      username,
      channelId,
      users: getUsersInChannel(channelId),
    });
  });

  // Leave a voice channel
  socket.on('voice:leave', (data: { channelId: string }) => {
    const { channelId } = data;
    const removed = removeUserFromAllChannels(socket.id);
    if (removed) {
      socket.leave(`voice:${channelId}`);
      io.to(`voice:${channelId}`).emit('voice:user-left', {
        userId,
        username,
        channelId,
        users: getUsersInChannel(channelId),
      });
    }
  });

  // WebRTC signaling: relay offer (just pass through, no type checking on SDP)
  socket.on('voice:offer', (data: { to: string; offer: unknown }) => {
    io.to(data.to).emit('voice:offer', {
      from: socket.id,
      userId,
      username,
      offer: data.offer,
    });
  });

  // WebRTC signaling: relay answer
  socket.on('voice:answer', (data: { to: string; answer: unknown }) => {
    io.to(data.to).emit('voice:answer', {
      from: socket.id,
      userId,
      answer: data.answer,
    });
  });

  // WebRTC signaling: relay ICE candidate
  socket.on('voice:ice-candidate', (data: { to: string; candidate: unknown }) => {
    io.to(data.to).emit('voice:ice-candidate', {
      from: socket.id,
      userId,
      candidate: data.candidate,
    });
  });

  // Handle disconnect - clean up voice channels
  socket.on('disconnect', () => {
    const removed = removeUserFromAllChannels(socket.id);
    if (removed) {
      io.to(`voice:${removed.channelId}`).emit('voice:user-left', {
        userId: removed.userId,
        username: removed.username,
        channelId: removed.channelId,
        users: getUsersInChannel(removed.channelId),
      });
    }
  });

  // Get users currently in a voice channel
  socket.on('voice:get-users', (data: { channelId: string }) => {
    socket.emit('voice:users', {
      channelId: data.channelId,
      users: getUsersInChannel(data.channelId),
    });
  });
}
