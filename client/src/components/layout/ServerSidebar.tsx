import { useState } from 'react';
import { Plus, Compass } from 'lucide-react';
import { useServerStore } from '../../stores/serverStore';
import CreateServerModal from '../modals/CreateServerModal';
import JoinServerModal from '../modals/JoinServerModal';

export default function ServerSidebar() {
  const { servers, activeServerId, setActiveServer } = useServerStore();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);

  return (
    <>
      <div className="w-[72px] bg-dc-darker flex flex-col items-center py-3 gap-2 overflow-y-auto shrink-0">
        {servers.map((server) => {
          const isActive = server.id === activeServerId;
          const initials = server.name
            .split(' ')
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

          return (
            <div key={server.id} className="relative group">
              {/* Active indicator */}
              <div
                className={`absolute left-0 top-1/2 -translate-y-1/2 -translate-x-[22px] w-1 rounded-r-full bg-white transition-all ${
                  isActive ? 'h-10' : 'h-0 group-hover:h-5'
                }`}
              />
              <button
                onClick={() => setActiveServer(server.id)}
                className={`w-12 h-12 flex items-center justify-center text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-dc-accent text-white rounded-2xl'
                    : 'bg-dc-chat text-dc-text-muted rounded-3xl hover:rounded-2xl hover:bg-dc-accent hover:text-white'
                }`}
                title={server.name}
              >
                {server.iconUrl ? (
                  <img src={server.iconUrl} alt={server.name} className="w-full h-full rounded-inherit object-cover" />
                ) : (
                  initials
                )}
              </button>
            </div>
          );
        })}

        <div className="w-8 h-[2px] bg-dc-divider rounded-full my-1" />

        {/* Create server */}
        <button
          onClick={() => setShowCreate(true)}
          className="w-12 h-12 flex items-center justify-center rounded-3xl bg-dc-chat text-dc-green hover:bg-dc-green hover:text-white hover:rounded-2xl transition-all duration-200"
          title="Add a Server"
        >
          <Plus size={20} />
        </button>

        {/* Join server */}
        <button
          onClick={() => setShowJoin(true)}
          className="w-12 h-12 flex items-center justify-center rounded-3xl bg-dc-chat text-dc-green hover:bg-dc-green hover:text-white hover:rounded-2xl transition-all duration-200"
          title="Join a Server"
        >
          <Compass size={20} />
        </button>
      </div>

      {showCreate && <CreateServerModal onClose={() => setShowCreate(false)} />}
      {showJoin && <JoinServerModal onClose={() => setShowJoin(false)} />}
    </>
  );
}
