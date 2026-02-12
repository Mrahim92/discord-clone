import { create } from 'zustand';
import { api, ServerWithChannels, Channel, ServerMember } from '../lib/api';

interface ServerState {
  servers: ServerWithChannels[];
  activeServerId: string | null;
  activeChannelId: string | null;
  members: ServerMember[];
  isLoading: boolean;

  fetchServers: () => Promise<void>;
  createServer: (name: string) => Promise<void>;
  joinServer: (inviteCode: string) => Promise<void>;
  setActiveServer: (serverId: string) => void;
  setActiveChannel: (channelId: string) => void;
  fetchMembers: (serverId: string) => Promise<void>;
  addChannel: (channel: Channel) => void;
  updateMemberStatus: (userId: string, status: string) => void;

  getActiveServer: () => ServerWithChannels | undefined;
  getActiveChannel: () => Channel | undefined;
}

export const useServerStore = create<ServerState>((set, get) => ({
  servers: [],
  activeServerId: null,
  activeChannelId: null,
  members: [],
  isLoading: false,

  fetchServers: async () => {
    set({ isLoading: true });
    try {
      const servers = await api.getServers();
      set({ servers, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch servers:', error);
      set({ isLoading: false });
    }
  },

  createServer: async (name) => {
    const server = await api.createServer(name);
    set((s) => ({ servers: [...s.servers, server] }));
  },

  joinServer: async (inviteCode) => {
    const server = await api.joinServer(inviteCode);
    set((s) => ({ servers: [...s.servers, server] }));
  },

  setActiveServer: (serverId) => {
    const server = get().servers.find((s) => s.id === serverId);
    const firstTextChannel = server?.channels.find((c) => c.type === 'TEXT');
    set({
      activeServerId: serverId,
      activeChannelId: firstTextChannel?.id || null,
    });
    if (serverId) get().fetchMembers(serverId);
  },

  setActiveChannel: (channelId) => {
    set({ activeChannelId: channelId });
  },

  fetchMembers: async (serverId) => {
    try {
      const members = await api.getMembers(serverId);
      set({ members });
    } catch (error) {
      console.error('Failed to fetch members:', error);
    }
  },

  addChannel: (channel) => {
    set((s) => ({
      servers: s.servers.map((srv) =>
        srv.id === channel.serverId ? { ...srv, channels: [...srv.channels, channel] } : srv
      ),
    }));
  },

  updateMemberStatus: (userId, status) => {
    set((s) => ({
      members: s.members.map((m) =>
        m.user.id === userId ? { ...m, user: { ...m.user, status } } : m
      ),
    }));
  },

  getActiveServer: () => {
    const { servers, activeServerId } = get();
    return servers.find((s) => s.id === activeServerId);
  },

  getActiveChannel: () => {
    const server = get().getActiveServer();
    return server?.channels.find((c) => c.id === get().activeChannelId);
  },
}));
