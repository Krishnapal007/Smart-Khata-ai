import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, HandCoins, Wallet, Receipt, BellRing, Sparkles,
  FileBarChart, Bell, Settings, LogOut, Menu, X, BookOpen,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../context/AuthContext.jsx';
import { NotificationBell } from '../components/shared/NotificationBell.jsx';
import { GlobalSearch } from '../components/shared/GlobalSearch.jsx';
import { initials } from '../utils/format.js';

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/udhaar', label: 'Udhaar', icon: HandCoins },
  { to: '/admin/payments', label: 'Payments', icon: Wallet },
  { to: '/admin/transactions', label: 'Transactions', icon: Receipt },
  { to: '/admin/reminders', label: 'Reminders', icon: BellRing },
  { to: '/admin/ai-insights', label: 'AI Insights', icon: Sparkles },
  { to: '/admin/reports', label: 'Reports', icon: FileBarChart },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => { await logout(); navigate('/'); };

  return (
    <div className="flex min-h-screen bg-paper">
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-brand-500/40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={clsx(
        'fixed inset-y-0 left-0 z-40 flex w-[232px] flex-col bg-brand-500 transition-transform lg:static lg:translate-x-0 shadow-pop lg:shadow-none',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex h-[72px] items-center gap-3 border-b border-white/10 px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-500 text-white shadow-sm"><BookOpen className="h-4.5 w-4.5" /></span>
          <div className="leading-tight">
            <p className="font-display text-[15px] font-bold text-white">Smart Khata AI</p>
            <p className="text-[10px] text-[#c8d5df]">Business desk</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="ml-auto text-ink-400 lg:hidden"><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3 scrollbar-thin">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to} to={to} onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-sm font-medium transition-all',
                isActive ? 'bg-white text-brand-500 shadow-sm' : 'text-[#c8d5df] hover:bg-white/10 hover:text-white'
              )}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[64px] items-center gap-3 border-b border-[#E8E0D2] bg-[#fffdf8]/95 px-4 backdrop-blur sm:px-6 shadow-[0_1px_0_rgba(23,50,77,.05)]">
          <button onClick={() => setSidebarOpen(true)} className="text-ink-500 lg:hidden"><Menu className="h-5.5 w-5.5" /></button>
          <div className="hidden flex-1 items-center gap-4 sm:flex"><div><p className="section-kicker">Business desk</p><p className="text-xs text-ink-500">Keep your daily khata up to date.</p></div><div className="ml-3 max-w-md flex-1"><GlobalSearch /></div></div>
          <div className="ml-auto flex items-center gap-2.5">
            <NotificationBell />
            <NavLink to="/admin/settings" className="flex items-center gap-2 rounded-full border border-[#E8E0D2] py-1 pl-1 pr-3 hover:bg-[#F8F5EE] transition-colors">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{initials(user?.name)}</span>
              <span className="hidden text-xs font-semibold text-ink-700 sm:inline max-w-[120px] truncate">{user?.name}</span>
            </NavLink>
            <div className="h-5 w-px bg-ink-200" />
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 shadow-sm transition hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-200 shrink-0"
              title="Log out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </header>
        <main className="app-main-content flex-1 p-4 pb-24 sm:p-6 sm:pb-6 min-w-0">
          <Outlet />
        </main>
      </div>
      <nav className="mobile-bottom-nav fixed bottom-0 left-0 right-0 z-30 flex border-t border-[#E8E0D2] bg-[#fffdf8]/95 backdrop-blur lg:hidden">
                {NAV.slice(0, 5).map(({ to, label, icon: Icon }) => (
                  <NavLink key={to} to={to} className={({ isActive }) => clsx('flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-2 text-[10px] font-semibold', isActive ? 'text-accent-600' : 'text-ink-500')}>
                    <Icon className="h-4 w-4" /> <span className="truncate">{label}</span>
                  </NavLink>
                ))}
              </nav>
    </div>
  );
}
