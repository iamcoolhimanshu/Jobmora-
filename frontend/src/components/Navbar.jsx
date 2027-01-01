import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  Bot,
  Briefcase,
  Building2,
  ChevronDown,
  FileSearch,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Video,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from './NotificationBell';
import Button from './Button';
import JobmoraLogo from './JobmoraLogo';

export default function Navbar() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const toolsRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setToolsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target)) {
        setToolsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setScrolled(y > 16);
      setScrollProgress(docHeight > 0 ? (y / docHeight) * 100 : 0);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    toast.success('Signed out of Jobmora');
    navigate('/');
  };

  const guestItems = [
    { to: '/jobs', label: 'Find Jobs', icon: Briefcase },
    { to: '/jobs?jobType=REMOTE', label: 'Remote Roles', icon: Globe },
    { to: '/register', label: 'For Employers', icon: Building2 },
  ];

  const authedItems = [
    { to: '/jobs', label: 'Find Jobs', icon: Briefcase, show: true },
    {
      to: '/recommended',
      label: 'Recommended',
      icon: Sparkles,
      show: role === 'JOB_SEEKER',
    },
    {
      to: '/skills',
      label: 'Skill Tests',
      icon: Award,
      show: role === 'JOB_SEEKER',
    },
    {
      to: '/resume',
      label: 'Resume ATS',
      icon: FileSearch,
      show: role === 'JOB_SEEKER',
    },
    {
      to: '/interview/mock',
      label: 'Mock AI',
      icon: Bot,
      show: role === 'JOB_SEEKER',
    },
    {
      to: '/interviews',
      label: 'Interviews',
      icon: Video,
      show: role === 'JOB_SEEKER' || role === 'RECRUITER',
    },
    {
      to: '/chat',
      label: 'Chat',
      icon: MessageSquare,
      show: role === 'JOB_SEEKER' || role === 'RECRUITER',
    },
    {
      to: '/analytics',
      label: 'Analytics',
      icon: BarChart3,
      show: role === 'JOB_SEEKER',
    },
    {
      to: '/applications',
      label: 'Applications',
      icon: FileText,
      show: role === 'JOB_SEEKER',
    },
    {
      to: '/saved',
      label: 'Saved',
      icon: Bookmark,
      show: role === 'JOB_SEEKER',
    },
    {
      to: '/recruiter',
      label: 'Dashboard',
      icon: LayoutDashboard,
      show: role === 'RECRUITER',
    },
    {
      to: '/recruiter/jobs/new',
      label: 'Post Job',
      icon: PlusCircle,
      show: role === 'RECRUITER',
    },
    {
      to: '/admin',
      label: 'Admin',
      icon: ShieldCheck,
      show: role === 'ADMIN',
    },
  ].filter((item) => item.show);

  const seekerToolsItems = [
    { to: '/skills', label: 'Skill Tests', desc: 'Timed MCQs & Verified Badges', icon: Award },
    { to: '/resume', label: 'Resume ATS', desc: 'PDFBox ATS Score & AI Tips', icon: FileSearch },
    { to: '/interview/mock', label: 'Mock AI', desc: 'Private AI Interview Coach', icon: Bot },
    { to: '/analytics', label: 'Analytics', desc: 'Career & Score Trends', icon: BarChart3 },
    { to: '/saved', label: 'Saved Jobs', desc: 'Bookmarked Opportunities', icon: Bookmark },
  ];

  const isToolsRouteActive =
    role === 'JOB_SEEKER' &&
    seekerToolsItems.some((item) => location.pathname.startsWith(item.to));

  const primaryDesktopItems = isAuthenticated
    ? role === 'JOB_SEEKER'
      ? [
          { to: '/jobs', label: 'Find Jobs', icon: Briefcase },
          { to: '/recommended', label: 'Recommended', icon: Sparkles },
          { to: '/applications', label: 'Applications', icon: FileText },
          { to: '/interviews', label: 'Interviews', icon: Video },
          { to: '/chat', label: 'Chat', icon: MessageSquare },
        ]
      : authedItems
    : guestItems;

  const navItems = isAuthenticated ? authedItems : guestItems;

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/80 dark:text-indigo-300'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70'
    }`;

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-200 ${
        isHome && !scrolled
          ? 'bg-white/60 dark:bg-slate-950/80 backdrop-blur-md border-b border-white/70 dark:border-slate-800/70'
          : 'jm-glass-topbar'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link
          to="/"
          onClick={() => {
            setMobileOpen(false);
            if (isHome) window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 shrink-0 group"
        >
          <JobmoraLogo
            size={36}
            className="shadow-[0_6px_16px_-4px_rgba(79,70,229,0.48)] rounded-xl group-hover:scale-105 transition-transform"
          />
          <span className="jm-font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Job<span className="text-indigo-600 dark:text-indigo-400">mora</span>
          </span>
        </Link>

        {/* Center Desktop Navigation (Single-line, zero-wrap, Career Tools dropdown for Job Seekers) */}
        <nav className="hidden lg:flex items-center gap-1">
          {primaryDesktopItems.map((item) => {
            const Icon = item.icon;
            if (item.to.includes('?')) {
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70 transition-colors"
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/recruiter' || item.to === '/jobs'}
                className={linkClass}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}

          {isAuthenticated && role === 'JOB_SEEKER' && (
            <div ref={toolsRef} className="relative">
              <button
                type="button"
                onClick={() => setToolsOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isToolsRouteActive || toolsOpen
                    ? 'bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/80 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70'
                }`}
              >
                <Award className="w-4 h-4 shrink-0" />
                Career Tools
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    toolsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {toolsOpen && (
                <div className="absolute left-0 mt-2 w-72 rounded-2xl jm-glass-card p-2 shadow-xl border border-slate-200/80 dark:border-slate-800 z-50">
                  {seekerToolsItems.map((tool) => {
                    const ToolIcon = tool.icon;
                    const active = location.pathname.startsWith(tool.to);
                    return (
                      <Link
                        key={tool.to}
                        to={tool.to}
                        onClick={() => setToolsOpen(false)}
                        className={`flex items-start gap-3 p-2.5 rounded-xl transition-colors ${
                          active
                            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300'
                            : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                          <ToolIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-tight">{tool.label}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {tool.desc}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <NotificationBell />

          {isAuthenticated ? (
            <div className="hidden lg:flex items-center gap-2 pl-1">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <div className="w-6 h-6 rounded-full bg-brand-gradient text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div className="text-left leading-tight max-w-[120px]">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {user?.fullName}
                  </p>
                  <p className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
                    {role?.replace('_', ' ')}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="p-2 rounded-full text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-full text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 shadow-[0_8px_20px_-6px_rgba(79,70,229,0.5)] hover:-translate-y-0.5 transition-all whitespace-nowrap"
              >
                Create Account
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* Mobile & Tablet Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Scroll Progress Hairline on Landing Page */}
      {isHome && (
        <div
          className="jm-scroll-progress"
          style={{ width: `${Math.min(100, Math.max(0, scrollProgress))}%` }}
        />
      )}

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-1.5 max-h-[80vh] overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}

          {isAuthenticated ? (
            <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                <User className="w-4 h-4" />
                My Profile ({user?.fullName})
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="outline" className="w-full">
                  Sign in
                </Button>
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" className="w-full">
                  Create Account
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
