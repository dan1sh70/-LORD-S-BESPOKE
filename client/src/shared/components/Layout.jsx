import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import apiClient from '../../shared/apiClient';
import {
  Bell,
  Crown,
  LayoutDashboard,
  Sparkles,
  BookOpen,
  Users,
  Wallet,
  Scissors,
  Palette,
  Vault,
  IdCard,
  Settings,
  LifeBuoy,
  UserSquare2,
  Package,
  LogOut,
  Menu,
  X,
  Check
} from 'lucide-react';

const getMenuItems = (user) => {
  const role = user?.role;
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
  const isShowroom = role === 'SHOWROOM' || role === 'SHOP';
  const isMaster = role === 'MASTER_CUTTER' || role === 'MASTER';
  const isWorker = ['TAILOR', 'FINISHER', 'PRESS', 'DELIVERY', 'DELIVERY_BOY'].includes(role);

  const items = [
    { to: '/portal/dashboard', label: 'Dashboard', icon: LayoutDashboard }
  ];

  if (!isMaster) {
    items.push({ to: '/portal/magic-team', label: 'Magic Team', icon: Sparkles });
  }
  if (isAdmin) {
    items.push({ to: '/portal/marketing-plan', label: 'Marketing Plan', icon: BookOpen });
  }
  if (!isMaster) {
    items.push({ to: '/portal/network', label: 'My Team & Network', icon: Users });
  }

  items.push({
    to: '/portal/wallets',
    label: isWorker ? 'My Earnings' : 'Accounting & Wallets',
    icon: Wallet
  });

  items.push({
    to: '/portal/workflow',
    label: isShowroom || isAdmin ? 'New Booking & Workflow' : 'Production Queue',
    icon: Scissors
  });

  if (isAdmin || isShowroom || isMaster) {
    items.push({ to: '/portal/customers', label: 'Customers', icon: UserSquare2 });
    items.push({ to: '/portal/inventory', label: 'Inventory & Stock', icon: Package });
  }

  if (isAdmin || isShowroom || isMaster || role === 'TAILOR') {
    items.push({ to: '/portal/design-studio', label: 'Design Studio', icon: Palette });
  }

  if (isAdmin || isShowroom || isWorker) {
    items.push({ to: '/portal/investments', label: 'Investment Vault', icon: Vault });
  }

  items.push({ to: '/portal/profile', label: 'Digital ID & Profile', icon: IdCard });
  items.push({ to: '/portal/helpdesk', label: 'Helpdesk', icon: LifeBuoy });

  if (isAdmin && user?.isSuperAdmin) {
    items.push({ to: '/portal/admin-settings', label: 'Admin Settings', icon: Settings });
  }

  return items;
};

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const loadNotifications = async () => {
    try {
      const res = await apiClient.get('/notifications');
      setNotifications(res.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user?._id]);

  const markRead = async (id) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
    } catch {
      // ignore
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const menuItems = getMenuItems(user);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const sidebarBody = (
    <div className="flex flex-col h-full">
      <div className="h-16 flex items-center gap-2.5 px-5 border-b border-slate-200 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
          <Crown className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-extrabold tracking-wider text-slate-900 truncate">LORD&apos;S BESPOKE</p>
          <p className="text-[10px] text-amber-700 font-semibold tracking-widest uppercase">Core Engine V6.5</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-amber-50 text-amber-800 border border-amber-200 font-semibold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-2.5 shrink-0 bg-slate-50">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
        <div className="flex items-center justify-between px-3 py-1.5 rounded-md bg-emerald-50 border border-emerald-200">
          <span className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-emerald-700 uppercase">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live Sync Active
          </span>
          <span className="text-[10px] text-slate-500 font-medium">{user?.userCode}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8fafc] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 hidden lg:flex flex-col shrink-0 sticky top-0 h-screen">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-white border-r border-slate-200 flex flex-col h-full z-10 shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/95 backdrop-blur border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-amber-50 text-amber-700 border border-amber-200">
                {user?.role} PANEL
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  if (!notifOpen) loadNotifications();
                }}
                className="p-2 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-slate-100 relative cursor-pointer"
                title="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-amber-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Notifications</span>
                    <button type="button" onClick={() => setNotifOpen(false)} className="text-slate-400 hover:text-slate-700">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-400 text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n._id} className={`p-3 text-xs flex items-start justify-between gap-2 ${n.read ? 'opacity-60' : 'bg-amber-50/50'}`}>
                          <div>
                            <p className="text-slate-800">{n.message}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                          </div>
                          {!n.read && (
                            <button
                              type="button"
                              onClick={() => markRead(n._id)}
                              className="text-amber-600 hover:text-amber-700 p-1 shrink-0"
                              title="Mark read"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
                <p className="text-[11px] text-slate-500">{user?.designation || user?.role}</p>
              </div>
              <div className="h-9 w-9 rounded-full bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 font-bold text-sm">
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
