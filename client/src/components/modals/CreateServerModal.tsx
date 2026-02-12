import { useState } from 'react';
import { X } from 'lucide-react';
import { useServerStore } from '../../stores/serverStore';
import toast from 'react-hot-toast';

interface Props {
  onClose: () => void;
}

export default function CreateServerModal({ onClose }: Props) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const createServer = useServerStore((s) => s.createServer);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await createServer(name.trim());
      toast.success('Server created!');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-dc-chat rounded-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Create a Server</h2>
          <button onClick={onClose} className="text-dc-text-muted hover:text-dc-text">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="block text-xs font-bold uppercase text-dc-text-muted mb-2">
            Server Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Awesome Server"
            autoFocus
            className="w-full bg-dc-dark border-none rounded px-3 py-2.5 text-dc-text outline-none focus:ring-2 focus:ring-dc-accent mb-6"
          />
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-dc-text-muted hover:text-dc-text transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="px-6 py-2 bg-dc-accent hover:bg-dc-accent-hover disabled:opacity-50 text-white text-sm font-medium rounded transition-colors"
            >
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
