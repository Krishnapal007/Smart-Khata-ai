import { useEffect, useRef, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { notificationsApi } from '../../services/endpoints.js';
import { formatRelative } from '../../utils/format.js';
import { toast } from 'sonner';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  const load = async () => {
    try {
      const res = await notificationsApi.list({ limit: 8 });
      setItems(res.data);
      setUnread(res.meta.unreadCount);
    } catch { /* silent on background poll */ }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const markAll = async () => {
    setLoading(true);
    try {
      await notificationsApi.markAllRead();
      await load();
    } catch (err) { toast.error(err.message); } finally { setLoading(false); }
  };

  const markOne = async (id) => {
    try { await notificationsApi.markRead(id); await load(); } catch { /* ignore */ }
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((v) => !v)} className="relative flex h-9 w-9 items-center justify-center rounded-full text-ink-600 hover:bg-ink-100" aria-label="Notifications">
        <Bell className="h-4.5 w-4.5" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-debit-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl2 border border-ink-100 bg-white shadow-pop">
          <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
            <span className="font-display text-sm font-semibold text-ink-900">Notifications</span>
            <button onClick={markAll} disabled={loading || unread === 0} className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:text-ink-300">
              <Check className="h-3.5 w-3.5" /> Mark all read
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto scrollbar-thin">
            {items.length === 0 && <p className="px-4 py-8 text-center text-xs text-ink-400">You're all caught up.</p>}
            {items.map((n) => (
              <button key={n._id} onClick={() => markOne(n._id)} className={`block w-full border-b border-ink-50 px-4 py-3 text-left last:border-0 hover:bg-ink-50 ${!n.readAt ? 'bg-brand-50/40' : ''}`}>
                <p className="text-xs font-semibold text-ink-800">{n.title}</p>
                <p className="mt-0.5 text-xs text-ink-500 line-clamp-2">{n.message}</p>
                <p className="mt-1 text-[10px] text-ink-400">{formatRelative(n.createdAt)}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
