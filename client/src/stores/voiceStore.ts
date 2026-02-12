import { create } from 'zustand';

export interface VoiceUser {
  socketId: string;
  userId: string;
  username: string;
}

interface VoiceState {
  activeChannelId: string | null;
  users: VoiceUser[];
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: Map<string, boolean>;
  sensitivity: number;  // 0–100, higher = less sensitive (needs louder voice)
  micLevel: number;     // 0–100, current mic input level for the meter

  setActiveChannel: (channelId: string | null) => void;
  setUsers: (users: VoiceUser[]) => void;
  addUser: (user: VoiceUser) => void;
  removeUser: (userId: string) => void;
  toggleMute: () => void;
  toggleDeafen: () => void;
  setSpeaking: (userId: string, speaking: boolean) => void;
  setSensitivity: (value: number) => void;
  setMicLevel: (value: number) => void;
  reset: () => void;
}

const savedSensitivity = parseInt(localStorage.getItem('voiceSensitivity') || '35');

export const useVoiceStore = create<VoiceState>((set) => ({
  activeChannelId: null,
  users: [],
  isMuted: false,
  isDeafened: false,
  isSpeaking: new Map(),
  sensitivity: savedSensitivity,
  micLevel: 0,

  setActiveChannel: (channelId) => set({ activeChannelId: channelId }),

  setUsers: (users) => set({ users }),

  addUser: (user) => set((s) => {
    if (s.users.some((u) => u.userId === user.userId)) return s;
    return { users: [...s.users, user] };
  }),

  removeUser: (userId) => set((s) => ({
    users: s.users.filter((u) => u.userId !== userId),
  })),

  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),

  toggleDeafen: () => set((s) => ({ isDeafened: !s.isDeafened })),

  setSpeaking: (userId, speaking) => set((s) => {
    const newMap = new Map(s.isSpeaking);
    newMap.set(userId, speaking);
    return { isSpeaking: newMap };
  }),

  setSensitivity: (value) => {
    localStorage.setItem('voiceSensitivity', String(value));
    set({ sensitivity: value });
  },

  setMicLevel: (value) => set({ micLevel: value }),

  reset: () => set({
    activeChannelId: null,
    users: [],
    isMuted: false,
    isDeafened: false,
    isSpeaking: new Map(),
    micLevel: 0,
  }),
}));
