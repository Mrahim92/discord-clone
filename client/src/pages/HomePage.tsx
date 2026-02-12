import { useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useServerStore } from '../stores/serverStore';
import { getSocket } from '../lib/socket';
import ServerSidebar from '../components/layout/ServerSidebar';
import ChannelSidebar from '../components/layout/ChannelSidebar';
import ChatArea from '../components/chat/ChatArea';
import MemberList from '../components/layout/MemberList';

export default function HomePage() {
  const { loadFromStorage, isLoading, user } = useAuthStore();
  const { fetchServers, updateMemberStatus } = useServerStore();

  useEffect(() => {
    loadFromStorage();
  }, []);

  useEffect(() => {
    if (user) {
      fetchServers();
    }
  }, [user]);

  // Listen for presence updates
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handlePresence = (data: { userId: string; status: string }) => {
      updateMemberStatus(data.userId, data.status);
    };

    socket.on('presence:update', handlePresence);
    return () => {
      socket.off('presence:update', handlePresence);
    };
  }, [user]);

  if (isLoading) {
    return (
      <div className="h-screen bg-dc-dark flex items-center justify-center">
        <div className="text-dc-text-muted">Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Server sidebar (icon rail) */}
      <ServerSidebar />

      {/* Channel sidebar (includes voice controls and user panel) */}
      <ChannelSidebar />

      {/* Main chat area */}
      <ChatArea />

      {/* Member list */}
      <MemberList />
    </div>
  );
}
