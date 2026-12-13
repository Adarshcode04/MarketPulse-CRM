import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Building2,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Target,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import logoSvg from '../../assets/logo.svg';
import { useAuth } from '../../hooks/useAuth';
import { getInitials } from '../../utils/formatters';

const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/companies', label: 'Companies', icon: Building2 },
      { to: '/contacts', label: 'Contacts', icon: Users },
      { to: '/leads', label: 'Leads', icon: Target },
      { to: '/activities', label: 'Activities', icon: Activity },
    ],
  },
  {
    label: 'Execution',
    items: [
      { to: '/campaigns', label: 'Campaigns', icon: Megaphone },
      { to: '/tasks', label: 'Tasks', icon: CheckSquare },
      { to: '/notifications', label: 'Notifications', icon: Bell, showUnread: true },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/users', label: 'User Management', icon: ShieldCheck, adminOnly: true },
      { to: '/profile', label: 'Profile', icon: UserCircle },
    ],
  },
];

export default function Sidebar({ isOpen, onClose, unreadCount = 0 }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const isAdmin = user?.role === 'Admin';

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleLogout = () => {
    logout();
    onClose?.();
    navigate('/login', { replace: true, state: null });
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/45 dark:bg-black/65 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-[#F8FAFC] dark:bg-[#0F172A] text-[#475569] dark:text-[#CBD5E1] flex flex-col border-r border-[#E2E8F0] dark:border-[#263449] max-lg:transition-transform lg:transition-[width] duration-200 ease-out lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:inset-auto shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-[72px]' : 'w-60'}`}
        aria-label="Sidebar Navigation"
      >
        {/* Brand Header */}
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#263449] bg-white/80 dark:bg-[#0F172A] shrink-0">
          <NavLink
            to="/dashboard"
            onClick={onClose}
            className="flex items-center gap-2.5 text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none min-w-0"
          >
            <img src={logoSvg} alt="MarketPulse logo" className="w-7 h-7 shrink-0 rounded-lg" />
            {!collapsed && (
              <div className="min-w-0">
                <span className="text-sm font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] block leading-tight">
                  MarketPulse
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#5B5CE2] dark:text-[#818CF8]">
                  AI Revenue CRM
                </span>
              </div>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2940] transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2940] lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-4">
          {NAV_SECTIONS.map((section) => {
            const visibleItems = section.items.filter((item) => !item.adminOnly || isAdmin);
            if (visibleItems.length === 0) return null;
            return (
              <div key={section.label}>
                {!collapsed && (
                  <p className="px-2.5 mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    {section.label}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          onClick={onClose}
                          title={collapsed ? item.label : undefined}
                          className={({ isActive }) =>
                            `relative group flex items-center ${
                              collapsed ? 'justify-center px-2' : 'justify-between px-2.5'
                            } py-2 rounded-lg text-[13px] font-medium transition-all duration-150 border ${
                              isActive
                                ? 'bg-white dark:bg-[#151F32] text-[#0F172A] dark:text-[#F1F5F9] border-[#E2E8F0] dark:border-[#263449] shadow-xs font-semibold'
                                : 'text-[#475569] dark:text-[#94A3B8] border-transparent hover:bg-white/70 dark:hover:bg-[#1B2940] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              {isActive && !collapsed && (
                                <span
                                  aria-hidden="true"
                                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#5B5CE2] dark:bg-[#818CF8]"
                                />
                              )}
                              <span className="flex items-center gap-2.5 truncate">
                                <Icon
                                  className={`w-4 h-4 shrink-0 ${
                                    isActive
                                      ? 'text-[#5B5CE2] dark:text-[#818CF8]'
                                      : 'text-[#64748B] dark:text-[#94A3B8] group-hover:text-[#0F172A] dark:group-hover:text-[#F1F5F9]'
                                  }`}
                                />
                                {!collapsed && <span className="truncate">{item.label}</span>}
                              </span>
                              {!collapsed && item.showUnread && unreadCount > 0 && (
                                <span className="ml-2 px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-[#5B5CE2] dark:bg-[#252B55] text-white dark:text-[#A5B4FC] tabular-nums">
                                  {unreadCount}
                                </span>
                              )}
                            </>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Signed-in User Summary & Logout */}
        <div className="p-2.5 border-t border-[#E2E8F0] dark:border-[#263449] space-y-1.5 shrink-0">
          {user && (
            <NavLink
              to="/profile"
              onClick={onClose}
              title={collapsed ? `${user.name} (${user.role})` : undefined}
              className={`flex items-center ${
                collapsed ? 'justify-center p-2' : 'gap-2.5 px-2.5 py-2'
              } rounded-lg bg-white dark:bg-[#151F32] border border-[#E2E8F0] dark:border-[#263449] hover:border-slate-300 dark:hover:border-slate-600 transition-colors`}
            >
              <div className="w-7 h-7 rounded-full bg-[#5B5CE2] dark:bg-[#252B55] text-white dark:text-[#A5B4FC] text-[11px] font-semibold flex items-center justify-center shrink-0">
                {getInitials(user.name)}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {user.name}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                    {user.role}
                  </p>
                </div>
              )}
            </NavLink>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'
            } py-2 rounded-lg text-[13px] font-medium text-[#475569] dark:text-[#94A3B8] hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-[#FB7185] transition-colors`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
