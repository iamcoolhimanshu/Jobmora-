import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  Bot,
  Briefcase,
  Building2,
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
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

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

  const navItems = isAuthenticated ? authedItems : guestItems;

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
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
          <span className="jm-font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Job<span className="text-indigo-600 dark:text-indigo-400">mora</span>
          </span>
        </Link>

        {/* Center Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            if (item.to.includes('?')) {
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70 transition-colors"
                >
                  <Icon className="w-4 h-4" />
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
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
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
            <div className="hidden md:flex items-center gap-2 pl-1">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="w-6 h-6 rounded-full bg-brand-gradient text-white text-xs font-bold flex items-center justify-center">
                  {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div className="text-left leading-tight max-w-[125px]">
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
                className="p-2 rounded-full text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to="/login"
                className="px-4 py-2 rounded-full text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 shadow-[0_8px_20px_-6px_rgba(79,70,229,0.5)] hover:-translate-y-0.5 transition-all"
              >
                Create Account
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200"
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

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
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
