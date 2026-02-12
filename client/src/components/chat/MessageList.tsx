import { useEffect, useRef } from 'react';
import { useChatStore } from '../../stores/chatStore';
import MessageItem from './MessageItem';
import { Loader2 } from 'lucide-react';

interface Props {
  channelId: string;
}

export default function MessageList({ channelId }: Props) {
  const { messages, isLoading, hasMore, typingUsers } = useChatStore();
  const loadMore = useChatStore((s) => s.loadMore);
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const prevMessageCount = useRef(0);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > prevMessageCount.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevMessageCount.current = messages.length;
  }, [messages.length]);

  // Scroll to bottom on channel change
  useEffect(() => {
    bottomRef.current?.scrollIntoView();
  }, [channelId]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;

    // Load more when scrolled near top
    if (container.scrollTop < 100 && hasMore) {
      loadMore(channelId);
    }
  };

  const typingList = Array.from(typingUsers.values());

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto px-4 pt-4"
    >
      {isLoading && (
        <div className="flex justify-center py-8">
          <Loader2 size={24} className="animate-spin text-dc-text-muted" />
        </div>
      )}

      {!isLoading && messages.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full text-dc-text-muted">
          <div className="text-4xl mb-2">#</div>
          <p className="text-xl font-bold text-white mb-1">Welcome to the channel!</p>
          <p className="text-sm">This is the start of the conversation.</p>
        </div>
      )}

      <div className="space-y-0.5">
        {messages.map((message, index) => {
          const prevMessage = index > 0 ? messages[index - 1] : null;
          const showAuthor =
            !prevMessage ||
            prevMessage.authorId !== message.authorId ||
            new Date(message.createdAt).getTime() - new Date(prevMessage.createdAt).getTime() > 300000; // 5 min gap

          return (
            <MessageItem key={message.id} message={message} showAuthor={showAuthor} />
          );
        })}
      </div>

      {/* Typing indicator */}
      {typingList.length > 0 && (
        <div className="px-4 py-1 text-xs text-dc-text-muted">
          <span className="font-medium">
            {typingList.length === 1
              ? `${typingList[0]} is typing...`
              : typingList.length === 2
                ? `${typingList[0]} and ${typingList[1]} are typing...`
                : `${typingList[0]} and ${typingList.length - 1} others are typing...`}
          </span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
