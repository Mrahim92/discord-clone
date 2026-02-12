import { useEffect } from 'react';
import { Hash, Users } from 'lucide-react';
import { useServerStore } from '../../stores/serverStore';
import { useChatStore } from '../../stores/chatStore';
import { getSocket } from '../../lib/socket';
import { useAuthStore } from '../../stores/authStore';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import type { Message } from '../../lib/api';

export default function ChatArea() {
  const activeChannel = useServerStore((s) => s.getActiveChannel());
  const activeServer = useServerStore((s) => s.getActiveServer());
  const user = useAuthStore((s) => s.user);
  const { fetchMessages, addMessage, clearMessages, setTyping, clearTyping } = useChatStore();

  useEffect(() => {
    if (!activeChannel || activeChannel.type !== 'TEXT') return;

    const socket = getSocket();
    if (!socket) return;

    // Join the channel room
    socket.emit('channel:join', activeChannel.id);
    fetchMessages(activeChannel.id);

    // Listen for new messages
    const handleNewMessage = (message: Message) => {
      if (message.channelId === activeChannel.id) {
        addMessage(message);
      }
    };

    const handleTyping = (data: { userId: string; username: string; channelId: string }) => {
      if (data.channelId === activeChannel.id && data.userId !== user?.id) {
        setTyping(data.userId, data.username);
      }
    };

    const handleStopTyping = (data: { userId: string; channelId: string }) => {
      if (data.channelId === activeChannel.id) {
        clearTyping(data.userId);
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('message:typing', handleTyping);
    socket.on('message:stop-typing', handleStopTyping);

    return () => {
      socket.emit('channel:leave', activeChannel.id);
      socket.off('message:new', handleNewMessage);
      socket.off('message:typing', handleTyping);
      socket.off('message:stop-typing', handleStopTyping);
      clearMessages();
    };
  }, [activeChannel?.id]);

  if (!activeChannel || !activeServer) {
    return (
      <div className="flex-1 bg-dc-chat flex items-center justify-center">
        <div className="text-center text-dc-text-muted">
          <Hash size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg">Select a channel to start chatting</p>
        </div>
      </div>
    );
  }

  if (activeChannel.type === 'VOICE') {
    return (
      <div className="flex-1 bg-dc-chat flex items-center justify-center">
        <div className="text-center text-dc-text-muted">
          <Users size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium text-white mb-1">{activeChannel.name}</p>
          <p className="text-sm">Voice channel — click to connect in the sidebar</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-dc-chat flex flex-col min-w-0">
      {/* Channel header */}
      <div className="h-12 px-4 flex items-center gap-2 border-b border-dc-darker shadow-sm shrink-0">
        <Hash size={20} className="text-dc-text-muted" />
        <span className="font-semibold text-white">{activeChannel.name}</span>
      </div>

      {/* Messages */}
      <MessageList channelId={activeChannel.id} />

      {/* Input */}
      <MessageInput channelId={activeChannel.id} channelName={activeChannel.name} />
    </div>
  );
}
