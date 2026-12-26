import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileSearch,
  HelpCircle,
  History,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageSquareText,
  Search,
  Settings,
  ShieldCheck,
  User,
  Video,
  X,
} from 'lucide-react';
import type {
  InvestigationRecord,
  NavPage,
  NotificationItem,
  UserPreferences,
} from '../types/domain';
import { BrandMark } from '../components/SeverityText';

export interface NavItemConfig {
  id: NavPage;
  label: string;
  shortTitle: string;
  icon: typeof LayoutDashboard;
  tourId?: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'command-centre', label: 'Command Centre', shortTitle: 'Command Centre', icon: LayoutDashboard, tourId: 'nav-command-centre' },
  { id: 'video-investigator', label: 'Video Investigator', shortTitle: 'Video Investigator', icon: Video, tourId: 'nav-video-investigator' },
  { id: 'risk-intelligence', label: 'Risk Intelligence', shortTitle: 'Risk Intelligence', icon: BarChart3, tourId: 'nav-risk-intelligence' },
  { id: 'risk-map', label: 'Risk Map', shortTitle: 'Risk Map', icon: MapPin, tourId: 'nav-risk-map' },
  { id: 'ai-investigator', label: 'AI Investigator', shortTitle: 'AI Investigator', icon: MessageSquareText, tourId: 'nav-ai-investigator' },
  { id: 'intervention-planner', label: 'Intervention Planner', shortTitle: 'Intervention Planner', icon: ShieldCheck, tourId: 'nav-intervention-planner' },
  { id: 'investigation-history', label: 'Investigation History', shortTitle: 'Investigation History', icon: History },
  { id: 'docs-help', label: 'Documentation and Help', shortTitle: 'Documentation & Help', icon: BookOpen },
  { id: 'settings', label: 'Settings', shortTitle: 'Settings', icon: Settings },
];

interface AppShellProps {
  currentPage: NavPage;
  onNavigate: (page: NavPage) => void;
  investigations: InvestigationRecord[];
  onOpenInvestigation: (record: InvestigationRecord) => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onOpenAssistant: () => void;
  onRestartTour: () => void;
  onShowWelcome: () => void;
  preferences: UserPreferences;
  children: React.ReactNode;
}

export function AppShell({
  currentPage,
  onNavigate,
  investigations,
  onOpenInvestigation,
  notifications,
  onMarkAllRead,
  onOpenAssistant,
  onRestartTour,
  onShowWelcome,
  preferences,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentNav = NAV_ITEMS.find((n) => n.id === currentPage) || NAV_ITEMS[0];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { pages: [], records: [] };
    const pages = NAV_ITEMS.filter((n) => n.label.toLowerCase().includes(q));
    const records = investigations
      .filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.filename.toLowerCase().includes(q) ||
          r.location.label.toLowerCase().includes(q) ||
          r.riskSummary.toLowerCase().includes(q)
      )
      .slice(0, 5);
    return { pages, records };
  }, [searchQuery, investigations]);

  const handleSelectNav = (id: NavPage) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#171B1A] text-[#F4F3ED]">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden md:flex md:flex-col md:sticky md:top-0 md:h-screen shrink-0 border-r border-[#2B332F] bg-[#1C211F] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[252px]'
        }`}
        aria-label="Primary sidebar navigation"
      >
        <div className={`flex h-16 items-center border-b border-[#2B332F] ${sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-5'}`}>
          <button
            type="button"
            onClick={() => handleSelectNav('command-centre')}
            className="flex items-center gap-2.5 text-left cursor-pointer overflow-hidden"
            title="NEVERMISS Home"
          >
            <BrandMark className="h-7 w-7 shrink-0" />
            {!sidebarCollapsed && (
              <span className="font-display text-sm font-semibold tracking-wider text-[#F4F3ED] whitespace-nowrap">
                NEVERMISS
              </span>
            )}
          </button>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              className="rounded-md p-1.5 text-[#929A94] hover:bg-[#252B28] hover:text-[#F4F3ED] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tour-id={item.tourId}
                onClick={() => handleSelectNav(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  sidebarCollapsed ? 'justify-center px-2' : ''
                } ${
                  isActive
                    ? 'bg-[#252B28] text-[#FFB547] font-medium'
                    : 'text-[#B4BCB7] hover:bg-[#222825] hover:text-[#F4F3ED]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? 'text-[#FFB547]' : 'text-[#87908A] group-hover:text-[#F4F3ED]'
                  }`}
                  aria-hidden="true"
                />
                {!sidebarCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#2B332F] p-3">
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              className="flex w-full items-center justify-center rounded-lg p-2 text-[#929A94] hover:bg-[#252B28] hover:text-[#F4F3ED] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={onRestartTour}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#929A94] transition-colors hover:bg-[#252B28] hover:text-[#F4F3ED] cursor-pointer whitespace-nowrap"
              >
                <Compass className="h-4 w-4 shrink-0 text-[#FFB547]" aria-hidden="true" />
                <span>Restart Guided Tour</span>
              </button>
              <p className="px-3 text-[11px] leading-snug text-[#707873]">
                The Accident That Never Happened.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile slide-over navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-[#313935] bg-[#1C211F] shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-[#2B332F] px-5">
              <div className="flex items-center gap-2.5">
                <BrandMark className="h-7 w-7" />
                <span className="font-display text-sm font-semibold tracking-wider text-[#F4F3ED]">
                  NEVERMISS
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md p-2 text-[#929A94] hover:bg-[#252B28] hover:text-[#F4F3ED]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm cursor-pointer ${
                      isActive
                        ? 'bg-[#252B28] text-[#FFB547] font-medium'
                        : 'text-[#B4BCB7] hover:bg-[#222825] hover:text-[#F4F3ED]'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main viewport column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#2B332F] bg-[#171B1A]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-[#929A94] hover:bg-[#252B28] hover:text-[#F4F3ED] md:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5 md:hidden">
              <BrandMark className="h-6 w-6 shrink-0" />
            </div>

            <div className="min-w-0">
              <h2 className="truncate font-display text-base font-semibold tracking-tight text-[#F4F3ED] sm:text-lg whitespace-nowrap">
                {currentNav.shortTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Search */}
            <div ref={searchRef} className="relative hidden sm:block">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F8882]" aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search investigations or pages"
                  aria-label="Search investigations or pages"
                  className="h-9 w-56 rounded-lg border border-[#313935] bg-[#202522] pl-9 pr-3 text-xs text-[#F4F3ED] placeholder-[#7F8882] transition-colors focus:border-[#FFB547] focus:outline-none lg:w-72"
                />
              </div>
              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-[#313935] bg-[#202522] shadow-2xl">
                  {searchMatches.pages.length === 0 && searchMatches.records.length === 0 ? (
                    <div className="p-4 text-xs text-[#929A94]">
                      No matching pages or investigations for "{searchQuery}".
                    </div>
                  ) : (
                    <div className="divide-y divide-[#2B332F]">
                      {searchMatches.pages.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[11px] font-medium text-[#929A94]">
                            Pages
                          </div>
                          {searchMatches.pages.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                handleSelectNav(p.id);
                                setSearchOpen(false);
                                setSearchQuery('');
                              }}
                              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-[#F4F3ED] hover:bg-[#252B28] cursor-pointer"
                            >
                              <p.icon className="h-3.5 w-3.5 text-[#FFB547]" aria-hidden="true" />
                              <span>{p.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchMatches.records.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[11px] font-medium text-[#929A94]">
                            Investigations
                          </div>
                          {searchMatches.records.map((r) => (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => {
                                onOpenInvestigation(r);
                                setSearchOpen(false);
                                setSearchQuery('');
                              }}
                              className="flex w-full flex-col rounded-md px-2.5 py-2 text-left hover:bg-[#252B28] cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-mono text-[#FFB547] tabular-nums">{r.id}</span>
                                <span className="text-[#929A94]">{r.isDemoData ? 'DEMO DATA' : 'Uploaded'}</span>
                              </div>
                              <span className="mt-0.5 truncate text-xs text-[#F4F3ED]">
                                {r.location.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-[#B4BCB7] transition-colors hover:border-[#313935] hover:bg-[#202522] hover:text-[#F4F3ED] cursor-pointer"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-[#FFB547]" aria-label={`${unreadCount} unread`} />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-[#313935] bg-[#202522] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-[#2B332F] px-4 py-3">
                    <span className="text-xs font-semibold text-[#F4F3ED]">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-xs text-[#FFB547] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 divide-y divide-[#2B332F] overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          if (n.page) handleSelectNav(n.page);
                          setNotifOpen(false);
                        }}
                        className="block w-full px-4 py-3 text-left transition-colors hover:bg-[#252B28] cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className={`text-xs font-medium ${n.read ? 'text-[#B4BCB7]' : 'text-[#F4F3ED]'}`}>
                            {n.title}
                          </span>
                          <span className="text-[11px] text-[#7F8882] whitespace-nowrap">{n.timestamp}</span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#929A94]">{n.detail}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Help Assistant trigger */}
            <button
              type="button"
              onClick={onOpenAssistant}
              aria-label="Open RoadSense Help Assistant"
              title="Open RoadSense Assistant (Ctrl+K)"
              className="flex h-9 items-center gap-1.5 rounded-lg border border-[#313935] bg-[#202522] px-3 text-xs font-medium text-[#F4F3ED] transition-colors hover:border-[#FFB547]/60 hover:text-[#FFB547] cursor-pointer whitespace-nowrap shrink-0"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span className="hidden lg:inline">Help</span>
            </button>

            {/* User Profile */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="User profile menu"
                className="flex h-9 items-center gap-2 rounded-lg border border-[#313935] bg-[#202522] px-2.5 text-xs text-[#F4F3ED] transition-colors hover:bg-[#252B28] cursor-pointer shrink-0"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2E3632] text-[#FFB547]">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="hidden max-w-[120px] truncate font-medium xl:inline">
                  {preferences.analystName}
                </span>
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-[#313935] bg-[#202522] shadow-2xl">
                  <div className="border-b border-[#2B332F] px-4 py-3">
                    <p className="text-sm font-medium text-[#F4F3ED] truncate">{preferences.analystName}</p>
                    <p className="text-xs text-[#929A94] truncate">{preferences.organization}</p>
                    <p className="mt-1.5 text-[11px] text-[#FFB547]">Local session · Firebase awaiting approval</p>
                  </div>
                  <div className="p-2 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onShowWelcome();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs text-[#F4F3ED] hover:bg-[#252B28] cursor-pointer"
                    >
                      <Activity className="h-3.5 w-3.5 text-[#929A94]" aria-hidden="true" />
                      <span>Open Welcome Screen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onRestartTour();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs text-[#F4F3ED] hover:bg-[#252B28] cursor-pointer"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#929A94]" aria-hidden="true" />
                      <span>Restart Guided Tour</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        handleSelectNav('investigation-history');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs text-[#F4F3ED] hover:bg-[#252B28] cursor-pointer"
                    >
                      <FileSearch className="h-3.5 w-3.5 text-[#929A94]" aria-hidden="true" />
                      <span>Investigation History</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        handleSelectNav('settings');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs text-[#F4F3ED] hover:bg-[#252B28] cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5 text-[#929A94]" aria-hidden="true" />
                      <span>Workspace Settings</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1380px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
