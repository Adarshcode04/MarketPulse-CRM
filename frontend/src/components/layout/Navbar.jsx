import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  Loader2,
  LogOut,
  Menu,
  Search,
  Sparkles,
  Target,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { naturalLanguageSearch } from '../../services/aiService';
import { getInitials } from '../../utils/formatters';

const ROUTE_META = [
  { prefix: '/dashboard', title: 'Executive Dashboard', breadcrumb: 'Overview / Executive Dashboard' },
  { prefix: '/companies/', title: 'Company Details', breadcrumb: 'Intelligence / Companies / Profile' },
  { prefix: '/companies', title: 'Companies', breadcrumb: 'Intelligence / Companies' },
  { prefix: '/contacts', title: 'Contacts', breadcrumb: 'Intelligence / Contacts' },
  { prefix: '/leads', title: 'Leads', breadcrumb: 'Intelligence / Leads' },
  { prefix: '/activities', title: 'Activities', breadcrumb: 'Intelligence / Visitor Activities' },
  { prefix: '/campaigns/', title: 'Campaign Details', breadcrumb: 'Execution / Campaigns / Details' },
  { prefix: '/campaigns', title: 'Campaigns', breadcrumb: 'Execution / Campaigns' },
  { prefix: '/tasks', title: 'Tasks', breadcrumb: 'Execution / Follow-up Tasks' },
  { prefix: '/notifications', title: 'Notifications', breadcrumb: 'Execution / Notifications' },
  { prefix: '/users', title: 'User Management', breadcrumb: 'Administration / Team & Roles' },
  { prefix: '/profile', title: 'Profile', breadcrumb: 'Administration / Account Settings' },
];

export default function Navbar({ onOpenSidebar, notifications = [] }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchEntity, setSearchEntity] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  useEffect(() => {
    setAvatarBroken(false);
  }, [user?.avatarUrl]);

  const searchRef = useRef(null);
  const desktopInputRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const debouncedQuery = useDebounce(query, 320);

  const pageInfo = useMemo(() => {
    return (
      ROUTE_META.find((item) => location.pathname.startsWith(item.prefix)) || {
        title: 'MarketPulse',
        breadcrumb: 'Platform',
      }
    );
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) setSearchOpen(false);
      if (mobileSearchRef.current && !mobileSearchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (desktopInputRef.current && window.innerWidth >= 768) {
          desktopInputRef.current.focus();
          setSearchOpen(true);
        } else {
          setMobileSearchOpen(true);
          setSearchOpen(true);
        }
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearchEntity('');
      setSearchError('');
      setSearching(false);
      return;
    }

    let active = true;
    setSearching(true);
    setSearchError('');
    naturalLanguageSearch(trimmed)
      .then((res) => {
        if (!active) return;
        const entity = res?.interpretedFilter?.entity || 'companies';
        setSearchEntity(entity);
        const mapped = (res?.results || []).slice(0, 6).map((item) => {
          if (entity === 'leads') {
            return {
              id: item._id || item.id,
              label: item.leadName || item.title,
              sub: `${item.company?.name || 'Lead'} · ${item.status} · ${item.priority}`,
              to: '/leads',
              icon: Target,
            };
          }
          if (entity === 'contacts') {
            return {
              id: item._id || item.id,
              label: item.name,
              sub: `${item.designation || item.email} · ${item.company?.name || 'Contact'}`,
              to: '/contacts',
              icon: Users,
            };
          }
          return {
            id: item._id || item.id,
            label: item.name,
            sub: `${item.industry} · Intent ${item.intentScore ?? 0}`,
            to: `/companies/${item._id || item.id}`,
            icon: Building2,
          };
        });
        setSearchResults(mapped);
      })
      .catch((err) => {
        if (!active) return;
        setSearchError(err?.message || 'AI search unavailable');
        setSearchResults([]);
      })
      .finally(() => {
        if (active) setSearching(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const displayName = user?.name || 'User';
  const displayRole = user?.role || 'Member';

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate('/login', { replace: true, state: null });
  };

  const renderSearchDropdown = () => {
    if (!searchOpen || query.trim().length < 2) return null;
    return (
      <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-[#1B2940] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-xl py-2 z-40 overflow-hidden animate-popover-in">
        <div className="px-3.5 py-1.5 border-b border-[#EDF2F7] dark:border-[#263449] flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#5B5CE2] dark:text-[#818CF8]">
            <Sparkles className="w-3 h-3" />
            AI Natural Language Search
          </span>
          {searchEntity && (
            <span className="uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] font-semibold">
              {searchEntity}
            </span>
          )}
        </div>

        {searching ? (
          <div className="px-3.5 py-4 flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B5CE2] dark:text-[#818CF8]" />
            <span>Searching live CRM records...</span>
          </div>
        ) : searchError ? (
          <p className="px-3.5 py-3 text-xs text-rose-600 dark:text-[#FB7185]">{searchError}</p>
        ) : searchResults.length > 0 ? (
          <div className="max-h-72 overflow-y-auto py-1">
            {searchResults.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setMobileSearchOpen(false);
                    setQuery('');
                    navigate(item.to);
                  }}
                  className="w-full px-3.5 py-2 text-left hover:bg-[#EEF2FF]/60 dark:hover:bg-[#252B55]/60 flex items-center gap-2.5 transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#EEF2FF] dark:bg-[#252B55] text-[#5B5CE2] dark:text-[#818CF8] flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                      {item.sub}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="px-3.5 py-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
            No matching CRM records found.
          </p>
        )}
      </div>
    );
  };

  return (
    <header className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-[#263449] sticky top-0 z-30 shrink-0 transition-colors duration-200">
      <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Mobile Trigger + Page Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="p-2 rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2940] lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] truncate hidden sm:block">
              {pageInfo.breadcrumb}
            </p>
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] tracking-[-0.01em] truncate sm:hidden">
              {pageInfo.title}
            </h2>
          </div>
        </div>

        {/* Center: Global AI Command Search */}
        <div ref={searchRef} className="relative hidden md:block flex-1 max-w-md mx-2">
          <Sparkles className="w-3.5 h-3.5 text-[#5B5CE2] dark:text-[#818CF8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={desktopInputRef}
            type="text"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Ask AI or search accounts, leads..."
            aria-label="Global AI search"
            className="w-full h-9 pl-9 pr-14 rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#151F32] text-xs text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:bg-white dark:focus:bg-[#1B2940] focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 dark:focus:ring-[#818CF8]/25 focus:border-[#5B5CE2] dark:focus:border-[#818CF8] transition-all"
          />
          <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono rounded border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#1B2940] text-[#64748B] dark:text-[#94A3B8] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
            ⌘K
          </kbd>
          {renderSearchDropdown()}
        </div>

        {/* Right: Mobile Search + Theme Toggle + Notifications + Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label={mobileSearchOpen ? 'Close quick search' : 'Open quick search'}
            aria-expanded={mobileSearchOpen}
            className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#1B2940] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#23344F] md:hidden transition-colors"
          >
            {mobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          <ThemeToggle />

          {/* Notifications Dropdown */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              aria-haspopup="menu"
              className="relative p-2 rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-white dark:bg-[#1B2940] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#23344F] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#5B5CE2] dark:bg-[#818CF8] ring-2 ring-white dark:ring-[#1B2940]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-[#1B2940] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-xl overflow-hidden z-40 animate-popover-in">
                <div className="px-4 py-3 border-b border-[#EDF2F7] dark:border-[#263449] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Notifications ({unreadNotifications.length} unread)
                  </span>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <div className="divide-y divide-[#EDF2F7] dark:divide-[#263449] max-h-72 overflow-y-auto">
                  {notifications.length > 0 ? (
                    notifications.slice(0, 4).map((notif) => (
                      <Link
                        key={notif._id || notif.id}
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block px-4 py-3 hover:bg-[#F8FAFC] dark:hover:bg-[#151F32] transition-colors"
                      >
                        <div className="flex items-start gap-2">
                          {!notif.isRead && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#5B5CE2] dark:bg-[#818CF8] mt-1.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                              {notif.title}
                            </p>
                            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] line-clamp-2 mt-0.5">
                              {notif.description}
                            </p>
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="px-4 py-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                      All caught up — no notifications.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Dropdown */}
          <div ref={profileRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              aria-label={`Account menu for ${displayName}`}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg border border-transparent hover:border-[#E2E8F0] dark:hover:border-[#263449] hover:bg-[#F8FAFC] dark:hover:bg-[#1B2940] transition-all"
            >
              {user?.avatarUrl && !avatarBroken ? (
                <img
                  src={user.avatarUrl}
                  alt={displayName}
                  onError={() => setAvatarBroken(true)}
                  className="w-7 h-7 rounded-full object-cover border border-[#E2E8F0] dark:border-[#263449] shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#5B5CE2] dark:bg-[#252B55] text-white dark:text-[#A5B4FC] text-[11px] font-semibold flex items-center justify-center shrink-0">
                  {getInitials(displayName)}
                </div>
              )}
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-tight">
                  {displayName}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-tight">
                  {displayRole}
                </p>
              </div>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#1B2940] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-xl py-1.5 z-40 animate-popover-in">
                <div className="px-3.5 py-2 border-b border-[#EDF2F7] dark:border-[#263449] sm:hidden">
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{displayRole}</p>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#151F32]"
                >
                  <UserCircle className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8]" />
                  <span>My Profile</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-rose-600 dark:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-500/15"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Mobile AI Search */}
      {mobileSearchOpen && (
        <div ref={mobileSearchRef} className="px-4 pb-3 md:hidden relative">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Ask AI or search accounts, leads..."
              aria-label="Mobile global AI search"
              className="w-full h-9 pl-9 pr-8 rounded-lg border border-[#E2E8F0] dark:border-[#263449] bg-[#F8FAFC] dark:bg-[#151F32] text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:bg-white dark:focus:bg-[#1B2940] focus:outline-none focus:ring-2 focus:ring-[#5B5CE2]/20 focus:border-[#5B5CE2]"
            />
            <Sparkles className="w-3.5 h-3.5 text-[#5B5CE2] dark:text-[#818CF8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          {renderSearchDropdown()}
        </div>
      )}
    </header>
  );
}
