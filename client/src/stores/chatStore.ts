import { create } from 'zustand';
import { api, Message } from '../lib/api';

interface ChatState {
  messages: Message[];
  hasMore: boolean;
  nextCursor: string | null;
  isLoading: boolean;
  typingUsers: Map<string, string>; // userId -> username

  fetchMessages: (channelId: string) => Promise<void>;
  loadMore: (channelId: string) => Promise<void>;
  addMessage: (message: Message) => void;
  clearMessages: () => void;
  setTyping: (userId: string, username: string) => void;
  clearTyping: (userId: string) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  hasMore: false,
  nextCursor: null,
  isLoading: false,
  typingUsers: new Map(),

  fetchMessages: async (channelId) => {
    set({ isLoading: true, messages: [], hasMore: false, nextCursor: null });
    try {
      const result = await api.getMessages(channelId);
      set({
        messages: result.messages,
        hasMore: result.hasMore,
        nextCursor: result.nextCursor,
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to fetch messages:', error);
      set({ isLoading: false });
    }
  },

  loadMore: async (channelId) => {
    const { nextCursor, hasMore } = get();
    if (!hasMore || !nextCursor) return;

    try {
      const result = await api.getMessages(channelId, nextCursor);
      set((s) => ({
        messages: [...result.messages, ...s.messages],
        hasMore: result.hasMore,
        nextCursor: result.nextCursor,
      }));
    } catch (error) {
      console.error('Failed to load more messages:', error);
    }
  },

  addMessage: (message) => {
    set((s) => {
      // Prevent duplicates
      if (s.messages.some((m) => m.id === message.id)) return s;
      return { messages: [...s.messages, message] };
    });
  },

  clearMessages: () => {
    set({ messages: [], hasMore: false, nextCursor: null });
  },

  setTyping: (userId, username) => {
    set((s) => {
      const newMap = new Map(s.typingUsers);
      newMap.set(userId, username);
      return { typingUsers: newMap };
    });

    // Auto clear after 3 seconds
    setTimeout(() => {
      get().clearTyping(userId);
    }, 3000);
  },

  clearTyping: (userId) => {
    set((s) => {
      const newMap = new Map(s.typingUsers);
      newMap.delete(userId);
      return { typingUsers: newMap };
    });
  },
}));
