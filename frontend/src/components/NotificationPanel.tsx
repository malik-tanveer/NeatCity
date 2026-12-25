import { Bell, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ApiNotification } from '../lib/api';
import { formatRelativeTime } from '../lib/domain';

export function NotificationPanel({ items, href, onRead, onClose }: { items: ApiNotification[]; href: string; onRead: (id: string) => void; onClose: () => void }) {
  return (
    <section className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-elevated" aria-label="Recent notifications">
      <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div><h2 className="text-sm font-bold text-navy-900">Notifications</h2><p className="text-[11px] text-slate-500">Recent account updates</p></div>
        <Bell className="h-4 w-4 text-emerald-700" />
      </header>
      <div className="max-h-80 overflow-y-auto">
        {items.length === 0 ? <p className="px-4 py-8 text-center text-xs text-slate-500">No notifications yet.</p> : items.slice(0, 5).map((item) => (
          <button key={item.id} type="button" onClick={() => !item.read && onRead(item.id)} className={`block w-full border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${item.read ? '' : 'bg-emerald-50/60'}`}>
            <span className="flex items-start gap-2"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read ? 'bg-slate-300' : 'bg-emerald-500'}`} /><span className="min-w-0"><strong className="block text-xs text-navy-900">{item.title}</strong><span className="mt-0.5 block text-xs leading-relaxed text-slate-600">{item.body}</span><time className="mt-1 block text-[10px] text-slate-400">{formatRelativeTime(item.created_at)}</time></span></span>
          </button>
        ))}
      </div>
      <Link to={href} onClick={onClose} className="flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-emerald-700 hover:bg-slate-50"><CheckCheck className="h-3.5 w-3.5" /> View notification history</Link>
    </section>
  );
}
