import { Mail } from 'lucide-react';
import type { UserContact } from '@/api/types';

export function Contact({ user }: { user: Pick<UserContact, 'displayName' | 'email'> }) {
  return (
    <p className="min-w-0 break-words">
      <span className="font-semibold">{user.displayName}</span>
      {user.email && (
        <a href={`mailto:${user.email}`} className="flex items-center gap-1.5 text-sm">
          <Mail className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0">{user.email}</span>
        </a>
      )}
    </p>
  );
}
