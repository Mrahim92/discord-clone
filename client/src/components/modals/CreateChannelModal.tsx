import { useState } from 'react';
import { X, Hash, Volume2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useServerStore } from '../../stores/serverStore';
import toast from 'react-hot-toast';

interface Props {
  serverId: string;
  onClose: () => void;
}

export default function CreateChannelModal({ serverId, onClose }: Props) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'TEXT' | 'VOICE'>('TEXT');
  const [loading, setLoading] = useState(false);
  const addChannel = useServerStore((s) => s.addChannel);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const channel = await api.createChannel(serverId, { name: name.trim(), type });
      addChannel(channel);
      toast.success('Channel created!');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create channel');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-dc-chat rounded-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Create Channel</h2>
          <button onClick={onClose} className="text-dc-text-muted hover:text-dc-text">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="block text-xs font-bold uppercase text-dc-text-muted mb-3">
            Channel Type
          </label>
          <div className="flex gap-3 mb-5">
            <button
              type="button"
              onClick={() => setType('TEXT')}
              className={`flex-1 flex items-center gap-2 px-4 py-3 rounded border transition-colors ${
                type === 'TEXT'
                  ? 'border-dc-accent bg-dc-accent/10 text-white'
                  : 'border-dc-divider text-dc-text-muted hover:border-dc-text-faint'
              }`}
            >
              <Hash size={20} />
              <span className="text-sm font-medium">Text</span>
            </button>
            <button
              type="button"
              onClick={() => setType('VOICE')}
              className={`flex-1 flex items-center gap-2 px-4 py-3 rounded border transition-colors ${
                type === 'VOICE'
                  ? 'border-dc-accent bg-dc-accent/10 text-white'
                  : 'border-dc-divider text-dc-text-muted hover:border-dc-text-faint'
              }`}
            >
              <Volume2 size={20} />
              <span className="text-sm font-medium">Voice</span>
            </button>
          </div>

          <label className="block text-xs font-bold uppercase text-dc-text-muted mb-2">
            Channel Name
          </label>
          <div className="flex items-center bg-dc-dark rounded px-3 mb-6">
            {type === 'TEXT' ? <Hash size={16} className="text-dc-text-faint" /> : <Volume2 size={16} className="text-dc-text-faint" />}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="new-channel"
              autoFocus
              className="flex-1 bg-transparent border-none py-2.5 text-dc-text outline-none ml-1.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-dc-text-muted hover:text-dc-text transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="px-6 py-2 bg-dc-accent hover:bg-dc-accent-hover disabled:opacity-50 text-white text-sm font-medium rounded transition-colors"
            >
              {loading ? 'Creating...' : 'Create Channel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
