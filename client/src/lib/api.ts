const API_URL = '/api';

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'Request failed');
    }

    return res.json();
  }

  // Auth
  register(data: { username: string; email: string; password: string }) {
    return this.request<{ user: User; accessToken: string; refreshToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  login(data: { email: string; password: string }) {
    return this.request<{ user: User; accessToken: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  getMe() {
    return this.request<User>('/auth/me');
  }

  // Servers
  getServers() {
    return this.request<ServerWithChannels[]>('/servers');
  }

  createServer(name: string) {
    return this.request<ServerWithChannels>('/servers', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  joinServer(inviteCode: string) {
    return this.request<ServerWithChannels>('/servers/join', {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    });
  }

  getMembers(serverId: string) {
    return this.request<ServerMember[]>(`/servers/${serverId}/members`);
  }

  // Channels
  createChannel(serverId: string, data: { name: string; type: 'TEXT' | 'VOICE' }) {
    return this.request<Channel>(`/channels/${serverId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  deleteChannel(channelId: string) {
    return this.request(`/channels/${channelId}`, { method: 'DELETE' });
  }

  // Messages
  getMessages(channelId: string, cursor?: string) {
    const params = new URLSearchParams({ limit: '50' });
    if (cursor) params.set('cursor', cursor);
    return this.request<{ messages: Message[]; hasMore: boolean; nextCursor: string | null }>(
      `/messages/${channelId}?${params}`
    );
  }
}

export const api = new ApiClient();

// Types
export interface User {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  status?: string;
  createdAt: string;
}

export interface Channel {
  id: string;
  name: string;
  type: 'TEXT' | 'VOICE';
  serverId: string;
  createdAt: string;
}

export interface ServerWithChannels {
  id: string;
  name: string;
  iconUrl: string | null;
  inviteCode: string;
  ownerId: string;
  channels: Channel[];
  role: string;
  memberCount: number;
}

export interface ServerMember {
  id: string;
  role: string;
  userId: string;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    status: string;
  };
}

export interface Message {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  authorId: string;
  channelId: string;
  author: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}
