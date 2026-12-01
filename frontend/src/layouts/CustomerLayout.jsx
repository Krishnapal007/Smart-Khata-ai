import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Wallet, CreditCard, Bell, FileText, User, LogOut, Menu, X, BookOpen } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../context/AuthContext.jsx';
import { NotificationBell } from '../components/shared/NotificationBell.jsx';
import { initials } from '../utils/format.js';

const NAV = [
  { to: '/customer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/customer/payments', label: 'My Payments', icon: CreditCard },
  { to: '/customer/statement', label: 'My Statement', icon: FileText },
  { to: '/customer/balance', label: 'My Balance', icon: Wallet },
  { to: '/customer/account', label: 'My Account', icon: User },
  { to: '/customer/notifications', label: 'Notifications', icon: Bell },
];

export default function CustomerLayout() {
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
            <p className="text-[10px] text-[#c8d5df]">Customer account</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="ml-auto text-ink-400 lg:hidden"><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3 scrollbar-thin">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 rounded-lg border border-transparent px-3 py-2.5 text-sm font-medium transition-all',
                isActive ? 'bg-white text-brand-500 shadow-sm' : 'text-[#c8d5df] hover:bg-white/10 hover:text-white'
              )}>
              <Icon className="h-4.5 w-4.5 shrink-0" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-brand-600 p-3">
          <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-300 hover:bg-brand-600 hover:text-white">
            <LogOut className="h-4.5 w-4.5" /> Log out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-[64px] items-center gap-3 border-b border-[#E8E0D2] bg-[#fffdf8]/95 px-4 backdrop-blur sm:px-6 shadow-[0_1px_0_rgba(23,50,77,.05)]">
          <button onClick={() => setSidebarOpen(true)} className="text-ink-500 lg:hidden"><Menu className="h-5.5 w-5.5" /></button>
          <div><p className="section-kicker">My khata</p><p className="font-display text-sm font-semibold text-ink-800">Hello, {user?.name?.split(' ')[0]} 👋</p></div>
          <div className="ml-auto flex items-center gap-2">
            <NotificationBell />
            <NavLink to="/customer/account" className="flex items-center gap-2 rounded-full border border-[#E8E0D2] py-1 pl-1 pr-3 hover:bg-[#F8F5EE]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-100 text-xs font-bold text-accent-700">{initials(user?.name)}</span>
              <span className="hidden text-xs font-semibold text-ink-700 sm:inline">{user?.name}</span>
            </NavLink>
          </div>
        </header>
        <main className="app-main-content flex-1 p-4 pb-24 sm:p-6 sm:pb-6">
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
