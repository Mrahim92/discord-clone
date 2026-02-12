import { useState, useRef, useCallback } from 'react';
import { PlusCircle, SendHorizontal } from 'lucide-react';
import { getSocket } from '../../lib/socket';
import { useAuthStore } from '../../stores/authStore';

interface Props {
  channelId: string;
  channelName: string;
}

export default function MessageInput({ channelId, channelName }: Props) {
  const [content, setContent] = useState('');
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTyping = useRef(false);
  const user = useAuthStore((s) => s.user);

  const handleTyping = useCallback(() => {
    const socket = getSocket();
    if (!socket || !user) return;

    if (!isTyping.current) {
      isTyping.current = true;
      socket.emit('message:typing', { channelId, username: user.username });
    }

    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      isTyping.current = false;
      socket.emit('message:stop-typing', { channelId });
    }, 2000);
  }, [channelId, user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    const socket = getSocket();
    if (!socket) return;

    socket.emit('message:send', { channelId, content: content.trim() });
    setContent('');

    // Stop typing indicator
    isTyping.current = false;
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    socket.emit('message:stop-typing', { channelId });
  };

  return (
    <div className="px-4 pb-6">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 bg-dc-input rounded-lg px-4"
      >
        <button type="button" className="text-dc-text-muted hover:text-dc-text shrink-0">
          <PlusCircle size={20} />
        </button>
        <input
          type="text"
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            handleTyping();
          }}
          placeholder={`Message #${channelName}`}
          className="flex-1 bg-transparent border-none py-3 text-dc-text text-[15px] outline-none placeholder:text-dc-text-faint"
        />
        {content.trim() && (
          <button type="submit" className="text-dc-accent hover:text-dc-accent-hover shrink-0">
            <SendHorizontal size={20} />
          </button>
        )}
      </form>
    </div>
  );
}
