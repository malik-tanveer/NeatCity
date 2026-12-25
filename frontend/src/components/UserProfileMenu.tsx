import { useState } from 'react';
import { ChevronDown, LogOut, Settings, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ApiUser } from '../lib/api';
import { Avatar } from './ui';

export function UserProfileMenu({ user, href, onLogout }: { user: ApiUser; href: string; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label="Open profile menu" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 pr-2.5 transition hover:bg-slate-50">
        <Avatar name={user.name} size="sm" /><span className="hidden max-w-28 truncate text-xs font-semibold text-navy-900 md:inline">{user.name}</span><ChevronDown className="hidden h-3.5 w-3.5 text-slate-500 sm:block" />
      </button>
      {open && <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-elevated">
        <div className="border-b border-slate-100 px-3 py-3"><div className="flex items-center gap-2"><Avatar name={user.name} size="sm" /><div className="min-w-0"><strong className="block truncate text-sm text-navy-900">{user.name}</strong><span className="block truncate text-[11px] text-slate-500">{user.email}</span></div></div>
          {user.public_code && <p className="mt-2 text-[11px] font-semibold text-emerald-700">Account code · {user.public_code}</p>}
          <p className="mt-1 text-[11px] text-slate-500">{[user.district, user.area].filter(Boolean).join(' · ') || 'Karachi'}</p>
        </div>
        <Link to={href} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"><UserRound className="h-4 w-4" /> Account information</Link>
        <Link to={href} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"><Settings className="h-4 w-4" /> Profile settings</Link>
        <button type="button" onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-rose-700 hover:bg-rose-50"><LogOut className="h-4 w-4" /> Sign out</button>
      </div>}
    </div>
  );
}
