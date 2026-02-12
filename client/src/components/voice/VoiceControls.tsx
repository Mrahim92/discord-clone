import { useState } from 'react';
import { Mic, MicOff, Headphones, HeadphoneOff, PhoneOff, Settings } from 'lucide-react';
import { useVoiceStore } from '../../stores/voiceStore';
import { useWebRTC } from '../../hooks/useWebRTC';
import { useServerStore } from '../../stores/serverStore';

export default function VoiceControls() {
  const { activeChannelId, isMuted, isDeafened, sensitivity, micLevel, toggleMute, toggleDeafen, setSensitivity } = useVoiceStore();
  const { leaveVoiceChannel } = useWebRTC();
  const activeServer = useServerStore((s) => s.getActiveServer());
  const [showSettings, setShowSettings] = useState(false);

  if (!activeChannelId) return null;

  const channel = activeServer?.channels.find((c) => c.id === activeChannelId);

  // The threshold line position as a percentage of the meter width
  const thresholdPercent = Math.min(100, Math.round((sensitivity / 80) * 100));

  return (
    <div className="bg-dc-darker/90 border-t border-dc-divider p-3 shrink-0">
      {/* Connection info + disconnect */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-xs font-semibold text-dc-green flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-dc-green rounded-full animate-pulse" />
            Voice Connected
          </div>
          <div className="text-[11px] text-dc-text-muted">
            {channel?.name || 'Voice Channel'}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowSettings((v) => !v)}
            className={`p-1.5 rounded transition-colors ${
              showSettings ? 'bg-dc-hover text-white' : 'text-dc-text-muted hover:text-dc-text'
            }`}
            title="Voice Settings"
          >
            <Settings size={16} />
          </button>
          <button
            onClick={leaveVoiceChannel}
            className="p-1.5 rounded bg-dc-red/20 text-dc-red hover:bg-dc-red/30 transition-colors"
            title="Disconnect"
          >
            <PhoneOff size={16} />
          </button>
        </div>
      </div>

      {/* Sensitivity settings panel */}
      {showSettings && (
        <div className="mb-3 p-2.5 bg-dc-dark rounded-lg space-y-3">
          {/* Mic level meter */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold uppercase text-dc-text-faint tracking-wide">
                Mic Level
              </span>
              <span className="text-[10px] text-dc-text-faint tabular-nums">
                {micLevel}%
              </span>
            </div>
            <div className="relative h-2 bg-dc-input rounded-full overflow-hidden">
              {/* Live level bar */}
              <div
                className={`absolute inset-y-0 left-0 rounded-full transition-all duration-75 ${
                  micLevel > thresholdPercent ? 'bg-dc-green' : 'bg-dc-text-faint/40'
                }`}
                style={{ width: `${micLevel}%` }}
              />
              {/* Threshold line */}
              <div
                className="absolute inset-y-0 w-0.5 bg-dc-yellow z-10"
                style={{ left: `${thresholdPercent}%` }}
                title={`Threshold: ${sensitivity}`}
              />
            </div>
          </div>

          {/* Sensitivity slider */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold uppercase text-dc-text-faint tracking-wide">
                Input Sensitivity
              </span>
              <span className="text-[10px] text-dc-text-faint tabular-nums">
                {sensitivity}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] text-dc-text-faint w-8 text-right">Sensitive</span>
              <input
                type="range"
                min={1}
                max={80}
                value={sensitivity}
                onChange={(e) => setSensitivity(Number(e.target.value))}
                className="flex-1 h-1.5 appearance-none bg-dc-input rounded-full cursor-pointer accent-dc-accent
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5
                  [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow
                  [&::-webkit-slider-thumb]:cursor-pointer"
              />
              <span className="text-[9px] text-dc-text-faint w-8">Loud</span>
            </div>
            <p className="text-[10px] text-dc-text-faint mt-1.5 leading-snug">
              Drag the slider so the yellow line sits just above your background noise. Sound below the line is silenced.
            </p>
          </div>
        </div>
      )}

      {/* Mute / Deafen buttons */}
      <div className="flex gap-1">
        <button
          onClick={toggleMute}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-xs font-medium transition-colors ${
            isMuted
              ? 'bg-dc-red/20 text-dc-red'
              : 'bg-dc-hover text-dc-text-muted hover:text-dc-text'
          }`}
        >
          {isMuted ? <MicOff size={14} /> : <Mic size={14} />}
          {isMuted ? 'Unmute' : 'Mute'}
        </button>
        <button
          onClick={toggleDeafen}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-xs font-medium transition-colors ${
            isDeafened
              ? 'bg-dc-red/20 text-dc-red'
              : 'bg-dc-hover text-dc-text-muted hover:text-dc-text'
          }`}
        >
          {isDeafened ? <HeadphoneOff size={14} /> : <Headphones size={14} />}
          {isDeafened ? 'Undeafen' : 'Deafen'}
        </button>
      </div>
    </div>
  );
}
