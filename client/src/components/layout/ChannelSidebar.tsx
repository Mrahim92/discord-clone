import { useState } from 'react';
import { Hash, Volume2, ChevronDown, Plus, Settings, Copy, LogOut } from 'lucide-react';
import { useServerStore } from '../../stores/serverStore';
import { useVoiceStore } from '../../stores/voiceStore';
import { useWebRTC } from '../../hooks/useWebRTC';
import { useAuthStore } from '../../stores/authStore';
import CreateChannelModal from '../modals/CreateChannelModal';
import VoiceControls from '../voice/VoiceControls';
import toast from 'react-hot-toast';

export default function ChannelSidebar() {
  const { activeChannelId, setActiveChannel } = useServerStore();
  const activeServer = useServerStore((s) => s.getActiveServer());
  const user = useAuthStore((s) => s.user);
  const voiceState = useVoiceStore();
  const { joinVoiceChannel, leaveVoiceChannel } = useWebRTC();
  const [showCreateChannel, setShowCreateChannel] = useState(false);

  if (!activeServer) {
    return (
      <div className="w-60 h-full bg-dc-sidebar flex flex-col shrink-0">
        <div className="h-12 px-4 flex items-center border-b border-dc-darker shadow-sm">
          <span className="text-dc-text-muted text-sm">Select a server</span>
        </div>
      </div>
    );
  }

  const textChannels = activeServer.channels.filter((c) => c.type === 'TEXT');
  const voiceChannels = activeServer.channels.filter((c) => c.type === 'VOICE');
  const canManage = activeServer.role === 'OWNER' || activeServer.role === 'ADMIN';

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(activeServer.inviteCode);
    toast.success('Invite code copied!');
  };

  const handleVoiceClick = (channelId: string) => {
    if (voiceState.activeChannelId === channelId) {
      leaveVoiceChannel();
    } else {
      joinVoiceChannel(channelId);
    }
  };

  return (
    <>
      <div className="w-60 h-full bg-dc-sidebar flex flex-col shrink-0">
        {/* Server name header */}
        <div className="h-12 px-4 flex items-center justify-between border-b border-dc-darker shadow-sm cursor-pointer hover:bg-dc-hover">
          <span className="font-semibold text-white text-[15px] truncate">{activeServer.name}</span>
          <ChevronDown size={18} className="text-dc-text-muted" />
        </div>

        {/* Invite code */}
        <button
          onClick={handleCopyInvite}
          className="mx-2 mt-2 px-2 py-1.5 text-xs text-dc-text-muted hover:text-dc-text flex items-center gap-1.5 rounded hover:bg-dc-hover transition-colors"
        >
          <Copy size={12} />
          Copy Invite Code
        </button>

        {/* Channel list */}
        <div className="flex-1 overflow-y-auto px-2 pt-3">
          {/* Text Channels */}
          <div className="mb-4">
            <div className="flex items-center justify-between px-1 mb-1">
              <span className="text-[11px] font-bold uppercase text-dc-text-faint tracking-wide">
                Text Channels
              </span>
              {canManage && (
                <button
                  onClick={() => setShowCreateChannel(true)}
                  className="text-dc-text-faint hover:text-dc-text-muted"
                >
                  <Plus size={16} />
                </button>
              )}
            </div>
            {textChannels.map((channel) => (
              <button
                key={channel.id}
                onClick={() => setActiveChannel(channel.id)}
                className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-sm transition-colors ${
                  activeChannelId === channel.id
                    ? 'bg-dc-hover text-white'
                    : 'text-dc-text-muted hover:bg-dc-hover/50 hover:text-dc-text'
                }`}
              >
                <Hash size={18} className="shrink-0 opacity-60" />
                <span className="truncate">{channel.name}</span>
              </button>
            ))}
          </div>

          {/* Voice Channels */}
          <div className="mb-4">
            <div className="flex items-center justify-between px-1 mb-1">
              <span className="text-[11px] font-bold uppercase text-dc-text-faint tracking-wide">
                Voice Channels
              </span>
            </div>
            {voiceChannels.map((channel) => {
              const isInChannel = voiceState.activeChannelId === channel.id;
              const usersInChannel = isInChannel ? voiceState.users : [];

              return (
                <div key={channel.id}>
                  <button
                    onClick={() => handleVoiceClick(channel.id)}
                    className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-sm transition-colors ${
                      isInChannel
                        ? 'bg-dc-hover text-dc-green'
                        : 'text-dc-text-muted hover:bg-dc-hover/50 hover:text-dc-text'
                    }`}
                  >
                    <Volume2 size={18} className="shrink-0 opacity-60" />
                    <span className="truncate">{channel.name}</span>
                  </button>
                  {/* Show connected users */}
                  {usersInChannel.length > 0 && (
                    <div className="ml-7 mt-0.5 space-y-0.5">
                      {usersInChannel.map((u) => (
                        <div
                          key={u.userId}
                          className={`flex items-center gap-1.5 px-2 py-0.5 text-xs rounded ${
                            voiceState.isSpeaking.get(u.userId)
                              ? 'text-dc-green'
                              : 'text-dc-text-muted'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full bg-dc-accent flex items-center justify-center text-[10px] font-bold text-white ring-2 transition-colors ${
                              voiceState.isSpeaking.get(u.userId)
                                ? 'ring-dc-green'
                                : 'ring-transparent'
                            }`}
                          >
                            {u.username[0].toUpperCase()}
                          </div>
                          <span>{u.username}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Voice controls (shown when in a voice channel) */}
        <VoiceControls />

        {/* User panel at bottom */}
        <div className="h-[52px] bg-dc-darker/80 px-2 flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-full bg-dc-accent flex items-center justify-center text-xs font-bold text-white">
            {user?.username?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white truncate">{user?.username}</div>
            <div className="text-[11px] text-dc-text-muted">Online</div>
          </div>
          <button
            onClick={() => useAuthStore.getState().logout()}
            className="text-dc-text-muted hover:text-dc-text"
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {showCreateChannel && activeServer && (
        <CreateChannelModal serverId={activeServer.id} onClose={() => setShowCreateChannel(false)} />
      )}
    </>
  );
}
