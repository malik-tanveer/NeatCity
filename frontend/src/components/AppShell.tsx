import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Bell,
  CheckSquare,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  ExternalLink,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  MailPlus,
  MapPin,
  Menu,
  ScanSearch,
  ScrollText,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiService, type ApiUser } from '../lib/api';
import { KARACHI_DISTRICTS, ROLE_TO_DISPLAY, ROLE_TO_SLUG, type ApiRole } from '../lib/domain';
import { Avatar, BrandLogo } from './ui';
import { ThemeToggle } from './ThemeToggle';
import { NotificationPanel } from './NotificationPanel';
import { UserProfileMenu } from './UserProfileMenu';

interface NavEntry {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: number;
}

function buildNav(role: ApiRole, unread: number, publicCode?: string): { section: string; items: NavEntry[] }[] {
  const base = `/app/${ROLE_TO_SLUG[role]}`;
  const dashboardTo = publicCode ? `/app/u/${publicCode}` : `${base}/dashboard`;
  if (role === 'admin') {
    return [
      {
        section: 'Overview',
        items: [
          { to: dashboardTo, label: 'City Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
          { to: `${base}/map`, label: 'Operations Map', icon: <MapPin className="h-4 w-4" /> },
          { to: `${base}/analytics`, label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
        ],
      },
      {
        section: 'Operations',
        items: [
          { to: `${base}/complaints`, label: 'All Complaints', icon: <ClipboardList className="h-4 w-4" /> },
          { to: `${base}/complaints/new`, label: 'Create Complaint', icon: <FilePlus2 className="h-4 w-4" /> },
          { to: `${base}/tasks`, label: 'Cleaning Tasks', icon: <CheckSquare className="h-4 w-4" /> },
          { to: `${base}/detection`, label: 'AI Waste Scanner', icon: <ScanSearch className="h-4 w-4" /> },
        ],
      },
      {
        section: 'Governance',
        items: [
          { to: `${base}/people`, label: 'Users & Roles', icon: <Users className="h-4 w-4" /> },
          { to: `${base}/invitations`, label: 'Invitations', icon: <MailPlus className="h-4 w-4" /> },
          { to: `${base}/requests`, label: 'Access Requests', icon: <UserCheck className="h-4 w-4" /> },
          { to: `${base}/audit`, label: 'Audit & Inbox', icon: <ScrollText className="h-4 w-4" /> },
          { to: `${base}/system`, label: 'System Settings', icon: <ShieldCheck className="h-4 w-4" /> },
        ],
      },
      {
        section: 'Account',
        items: [
          { to: `${base}/notifications`, label: 'Notifications', icon: <Bell className="h-4 w-4" />, badge: unread },
          { to: `${base}/settings`, label: 'My Profile', icon: <Settings className="h-4 w-4" /> },
        ],
      },
    ];
  }
  if (role === 'team_leader') {
    return [
      {
        section: 'District Control',
        items: [
          { to: dashboardTo, label: 'District Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
          { to: `${base}/complaints`, label: 'District Complaints', icon: <ClipboardList className="h-4 w-4" /> },
          { to: `${base}/tasks`, label: 'District Tasks', icon: <CheckSquare className="h-4 w-4" /> },
          { to: `${base}/map`, label: 'District Map', icon: <MapPin className="h-4 w-4" /> },
        ],
      },
      {
        section: 'Team & Tools',
        items: [
          { to: `${base}/people`, label: 'District Staff', icon: <Users className="h-4 w-4" /> },
          { to: `${base}/invitations`, label: 'Invite Staff', icon: <MailPlus className="h-4 w-4" /> },
          { to: `${base}/analytics`, label: 'District Analytics', icon: <BarChart3 className="h-4 w-4" /> },
          { to: `${base}/detection`, label: 'AI Waste Scanner', icon: <ScanSearch className="h-4 w-4" /> },
        ],
      },
      {
        section: 'Account',
        items: [
          { to: `${base}/notifications`, label: 'Notifications', icon: <Bell className="h-4 w-4" />, badge: unread },
          { to: `${base}/settings`, label: 'My Profile', icon: <Settings className="h-4 w-4" /> },
        ],
      },
    ];
  }
  if (role === 'staff') {
    return [
      {
        section: 'Field Operations',
        items: [
          { to: dashboardTo, label: 'My Workspace', icon: <LayoutDashboard className="h-4 w-4" /> },
          { to: `${base}/tasks`, label: 'Assigned Tasks', icon: <CheckSquare className="h-4 w-4" /> },
          { to: `${base}/detection`, label: 'AI Waste Scanner', icon: <ScanSearch className="h-4 w-4" /> },
        ],
      },
      {
        section: 'Account',
        items: [
          { to: `${base}/notifications`, label: 'Notifications', icon: <Bell className="h-4 w-4" />, badge: unread },
          { to: `${base}/settings`, label: 'My Profile', icon: <Settings className="h-4 w-4" /> },
        ],
      },
    ];
  }
  return [
    {
      section: 'My Neighborhood',
      items: [
        { to: dashboardTo, label: 'My Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
        { to: `${base}/complaints/new`, label: 'Report Waste Issue', icon: <FilePlus2 className="h-4 w-4" /> },
        { to: `${base}/complaints`, label: 'My Complaints', icon: <ClipboardList className="h-4 w-4" /> },
        { to: `${base}/assistant`, label: 'Personal Assistant', icon: <Bot className="h-4 w-4" /> },
        { to: `${base}/map`, label: 'Public Karachi Map', icon: <MapPin className="h-4 w-4" /> },
        { to: `${base}/detection`, label: 'AI Recycling Check', icon: <ScanSearch className="h-4 w-4" /> },
      ],
    },
    {
      section: 'Account',
      items: [
        { to: `${base}/notifications`, label: 'Notifications', icon: <Bell className="h-4 w-4" />, badge: unread },
        { to: `${base}/settings`, label: 'My Profile', icon: <Settings className="h-4 w-4" /> },
      ],
    },
  ];
}

export function AppShell({
  user,
  selectedDistrict,
  onDistrictChange,
  onLogout,
  children,
}: {
  user: ApiUser;
  selectedDistrict: string;
  onDistrictChange: (district: string) => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('neatcity-sidebar-collapsed') === 'true'; } catch { return false; }
  });
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const queryClient = useQueryClient();
  const location = useLocation();
  const base = `/app/${ROLE_TO_SLUG[user.role]}`;

  const notifQuery = useQuery({
    queryKey: ['notifications', user.uid],
    queryFn: () => apiService.notifications(),
    staleTime: 30_000,
  });
  const unread = (notifQuery.data || []).filter((n) => !n.read).length;
  const groups = buildNav(user.role, unread, user.public_code);
  const toggleSidebar = () => setCollapsed((value) => {
    const next = !value;
    try { localStorage.setItem('neatcity-sidebar-collapsed', String(next)); } catch { /* Keep the current session preference. */ }
    return next;
  });

  const pageLabel = (() => {
    const p = location.pathname;
    if (p.includes('/complaints/new')) return user.role === 'admin' ? 'Create Complaint' : 'Report Issue';
    if (p.includes('/assistant')) return 'Personal Assistant';
    if (p.includes('/complaints/')) return 'Complaint Detail';
    if (p.includes('/complaints')) return user.role === 'citizen' ? 'My Complaints' : 'Complaints';
    if (p.includes('/tasks')) return user.role === 'staff' ? 'Assigned Tasks' : 'Cleaning Tasks';
    if (p.includes('/map')) return 'Map';
    if (p.includes('/analytics')) return 'Analytics';
    if (p.includes('/detection')) return 'AI Waste Scanner';
    if (p.includes('/people')) return 'People & Roles';
    if (p.includes('/invitations')) return 'Invitations';
    if (p.includes('/requests')) return 'Access Requests';
    if (p.includes('/audit')) return 'Audit & Inbox';
    if (p.includes('/system')) return 'System Settings';
    if (p.includes('/notifications')) return 'Notifications';
    if (p.includes('/settings')) return 'My Profile';
    return 'Dashboard';
  })();

  const roleBadgeColor = {
    admin: 'bg-emerald-500/20 text-emerald-300',
    team_leader: 'bg-sky-500/20 text-sky-300',
    staff: 'bg-amber-500/20 text-amber-300',
    citizen: 'bg-slate-600/40 text-slate-200',
  }[user.role];

  return (
    <div className="min-h-screen bg-[#f6f8f7]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex ${collapsed ? 'w-20' : 'w-64'} flex-col bg-navy-900 text-slate-200 transition-all duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className={`flex h-16 items-center border-b border-navy-800 ${collapsed ? 'justify-center px-2' : 'justify-between px-5'}`}>
          <Link to={user.public_code ? `/app/u/${user.public_code}` : `${base}/dashboard`} onClick={() => setSidebarOpen(false)}>
            {collapsed ? <img src="/logo.webp" alt="NeatCity" className="h-9 w-9 rounded-xl" /> : <BrandLogo dark subtitle={`${ROLE_TO_DISPLAY[user.role]} Portal`} />}
          </Link>
          <button type="button" className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white lg:block" onClick={toggleSidebar} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className={`px-3 py-3 ${collapsed ? 'hidden' : ''}`}>
          <div className="flex items-center justify-between rounded-xl bg-navy-800/80 px-3 py-2 text-xs ring-1 ring-navy-700/80">
            <span className="truncate font-semibold text-white">
              {user.role === 'admin' ? 'All 7 Districts' : user.district || 'Karachi'}
            </span>
            <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${roleBadgeColor}`}>
              {ROLE_TO_DISPLAY[user.role]}
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {groups.map((group) => (
            <div key={group.section} className="mt-4 first:mt-1">
              <div className={`mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 ${collapsed ? 'sr-only' : ''}`}>
                {group.section}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center ${collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'} rounded-xl py-2 text-sm font-medium transition ${
                        isActive
                          ? 'bg-emerald-600/20 text-emerald-300 ring-1 ring-emerald-500/30'
                          : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                      }`
                    }
                  >
                    <span title={collapsed ? item.label : undefined}>{item.icon}</span>
                    <span className={`truncate ${collapsed ? 'sr-only' : ''}`}>{item.label}</span>
                    {!collapsed && Boolean(item.badge && item.badge > 0) && (
                      <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-navy-800 p-3">
          <Link
            to="/"
            className={`mb-2 flex items-center ${collapsed ? 'justify-center' : 'justify-between'} rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-navy-800 hover:text-white`}
          >
            {!collapsed && <span>Public Website</span>}
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'} rounded-xl bg-navy-800/70 p-2.5`}>
            <Avatar name={user.name} size="sm" />
            <div className={`min-w-0 flex-1 ${collapsed ? 'hidden' : ''}`}>
              <div className="truncate text-xs font-bold text-white">{user.name}</div>
              <div className="truncate text-[11px] text-slate-400">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className={`rounded-lg p-1.5 text-slate-400 transition hover:bg-navy-700 hover:text-rose-300 ${collapsed ? 'hidden' : ''}`}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`flex min-h-screen flex-col ${collapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 text-sm text-slate-500 truncate">
              <span className="hidden sm:inline">{ROLE_TO_DISPLAY[user.role]}</span>
              <ChevronRight className="hidden h-4 w-4 text-slate-400 sm:inline" />
              <strong className="truncate font-semibold text-navy-900">{pageLabel}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {user.role === 'admin' ? (
              <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:flex">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                <select
                  value={selectedDistrict}
                  onChange={(e) => onDistrictChange(e.target.value)}
                  className="bg-transparent font-medium text-slate-700 focus:outline-none"
                  aria-label="Filter by Karachi district"
                >
                  <option value="All districts">All 7 districts</option>
                  {KARACHI_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 sm:inline-flex">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                {user.district || 'Karachi'}
              </span>
            )}

            <div className="relative">
              <button type="button" onClick={() => setNotificationsOpen((value) => !value)} className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-navy-900" aria-label="Notifications" aria-expanded={notificationsOpen}>
                <Bell className="h-4 w-4" />
                {unread > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
              </button>
              {notificationsOpen && <NotificationPanel items={notifQuery.data || []} href={`${base}/notifications`} onClose={() => setNotificationsOpen(false)} onRead={(id) => { void apiService.markNotificationRead(id).then(() => queryClient.invalidateQueries({ queryKey: ['notifications', user.uid] })); }} />}
            </div>

            <UserProfileMenu user={user} href={`${base}/settings`} onLogout={onLogout} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
