import { Message } from '../../lib/api';

interface Props {
  message: Message;
  showAuthor: boolean;
}

export default function MessageItem({ message, showAuthor }: Props) {
  const time = new Date(message.createdAt);
  const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = time.toLocaleDateString();

  if (!showAuthor) {
    return (
      <div className="group flex items-start gap-4 px-4 py-0.5 hover:bg-dc-hover/30 rounded">
        <span className="w-10 text-right text-[10px] text-transparent group-hover:text-dc-text-faint pt-0.5">
          {timeStr}
        </span>
        <p className="text-dc-text text-[15px] leading-relaxed break-words min-w-0 flex-1">
          {message.content}
        </p>
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-4 px-4 pt-4 pb-0.5 hover:bg-dc-hover/30 rounded">
      {/* Avatar */}
      <div className="w-10 h-10 rounded-full bg-dc-accent flex items-center justify-center text-sm font-bold text-white shrink-0">
        {message.author.username[0].toUpperCase()}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="font-medium text-white text-[15px] hover:underline cursor-pointer">
            {message.author.username}
          </span>
          <span className="text-[11px] text-dc-text-faint">
            {dateStr} {timeStr}
          </span>
        </div>
        <p className="text-dc-text text-[15px] leading-relaxed break-words">
          {message.content}
        </p>
      </div>
    </div>
  );
}
