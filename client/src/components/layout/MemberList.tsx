import { useServerStore } from '../../stores/serverStore';

export default function MemberList() {
  const members = useServerStore((s) => s.members);

  const onlineMembers = members.filter((m) => m.user.status === 'ONLINE');
  const offlineMembers = members.filter((m) => m.user.status !== 'ONLINE');

  return (
    <div className="w-60 bg-dc-sidebar shrink-0 overflow-y-auto hidden lg:block">
      <div className="p-4 space-y-4">
        {/* Online members */}
        {onlineMembers.length > 0 && (
          <div>
            <h3 className="text-[11px] font-bold uppercase text-dc-text-faint tracking-wide px-1 mb-2">
              Online — {onlineMembers.length}
            </h3>
            <div className="space-y-0.5">
              {onlineMembers.map((member) => (
                <MemberItem key={member.id} member={member} online />
              ))}
            </div>
          </div>
        )}

        {/* Offline members */}
        {offlineMembers.length > 0 && (
          <div>
            <h3 className="text-[11px] font-bold uppercase text-dc-text-faint tracking-wide px-1 mb-2">
              Offline — {offlineMembers.length}
            </h3>
            <div className="space-y-0.5">
              {offlineMembers.map((member) => (
                <MemberItem key={member.id} member={member} online={false} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MemberItem({
  member,
  online,
}: {
  member: { id: string; role: string; user: { id: string; username: string; avatarUrl: string | null; status: string } };
  online: boolean;
}) {
  const roleColor =
    member.role === 'OWNER'
      ? 'text-dc-yellow'
      : member.role === 'ADMIN'
        ? 'text-dc-accent'
        : 'text-dc-text-muted';

  return (
    <div
      className={`flex items-center gap-3 px-2 py-1.5 rounded hover:bg-dc-hover cursor-pointer transition-colors ${
        !online ? 'opacity-40' : ''
      }`}
    >
      <div className="relative">
        <div className="w-8 h-8 rounded-full bg-dc-accent flex items-center justify-center text-xs font-bold text-white">
          {member.user.username[0].toUpperCase()}
        </div>
        <div
          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-dc-sidebar ${
            online ? 'bg-dc-green' : 'bg-dc-text-faint'
          }`}
        />
      </div>
      <div className="min-w-0">
        <span className={`text-sm font-medium truncate block ${roleColor}`}>
          {member.user.username}
        </span>
      </div>
    </div>
  );
}
