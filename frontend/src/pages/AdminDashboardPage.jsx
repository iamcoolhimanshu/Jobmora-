import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Building2,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Moon,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Badge, { getJobTypeBadgeVariant } from '../components/Badge';
import Button from '../components/Button';
import JobmoraLogo from '../components/JobmoraLogo';
import Modal from '../components/Modal';
import NotificationBell from '../components/NotificationBell';
import { StatCardSkeleton, TableRowSkeleton } from '../components/Skeleton';
import {
  extractResumeDisplayName,
  formatExperience,
  formatJobType,
  formatRelativeTime,
  formatSalary,
  parseSkillsList,
  resolveResumeUrl,
} from '../utils/formatters';
import {
  CompanyLeaderboardCard,
  JobTypeDonutCard,
  RecentActivityFeed,
  SalaryBandsCard,
  TopSkillsDemandCard,
  UserRoleBreakdownCard,
} from './admin/AdminAnalyticsWidgets';
import AdminRechartsSection from './admin/AdminRechartsSection';

const NAV_SECTIONS = [
  {
    group: 'Control Tower',
    items: [
      { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
      { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
    ],
  },
  {
    group: 'Governance & Moderation',
    items: [
      { id: 'jobs', label: 'Job Postings', icon: Briefcase, countKey: 'jobs' },
      { id: 'users', label: 'User Directory', icon: Users, countKey: 'users' },
      { id: 'companies', label: 'Employer Companies', icon: Building2, countKey: 'companies' },
    ],
  },
];

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [activeView, setActiveView] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters for Moderation & Directory tables
  const [globalSearch, setGlobalSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState('ALL');
  const [jobTypeFilter, setJobTypeFilter] = useState('ALL');
  const [jobSort, setJobSort] = useState('NEWEST');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');

  // Modals
  const [inspectJob, setInspectJob] = useState(null);
  const [inspectUser, setInspectUser] = useState(null);
  const [jobToDelete, setJobToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAdminData = useCallback(async (isSilent = false) => {
    try {
      if (isSilent) setRefreshing(true);
      else setLoading(true);

      const [statsData, usersList, jobsList] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUsers(),
        adminApi.getJobs(),
      ]);
      setStats(statsData);
      setUsers(Array.isArray(usersList) ? usersList : []);
      setJobs(Array.isArray(jobsList) ? jobsList : []);
      if (isSilent) toast.success('Dashboard metrics refreshed');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load admin console'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData(false);
  }, [loadAdminData]);

  // Aggregate unique employer companies from jobs & recruiter accounts
  const companiesDirectory = useMemo(() => {
    const map = new Map();
    jobs.forEach((job) => {
      const c = job.company;
      if (!c?.name) return;
      const existing = map.get(c.name) || {
        id: c.id || c.name,
        name: c.name,
        logoUrl: c.logoUrl,
        location: c.location || job.location,
        website: c.website,
        about: c.about,
        totalJobs: 0,
        openJobs: 0,
        totalApplicants: 0,
        salarySum: 0,
      };
      existing.totalJobs += 1;
      if (job.active) existing.openJobs += 1;
      existing.totalApplicants += job.applicationCount || 0;
      existing.salarySum += ((job.salaryMin || 0) + (job.salaryMax || 0)) / 2;
      map.set(c.name, existing);
    });

    return Array.from(map.values())
      .map((item) => ({
        ...item,
        avgSalary: item.totalJobs > 0 ? Math.round(item.salarySum / item.totalJobs) : 0,
      }))
      .sort((a, b) => b.openJobs - a.openJobs || b.totalApplicants - a.totalApplicants);
  }, [jobs]);

  const avgPlatformSalary = useMemo(() => {
    if (jobs.length === 0) return 0;
    const sum = jobs.reduce(
      (acc, j) => acc + ((j.salaryMin || 0) + (j.salaryMax || j.salaryMin || 0)) / 2,
      0
    );
    return Math.round(sum / jobs.length);
  }, [jobs]);

  // Filtered Jobs
  const filteredJobs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return jobs
      .filter((j) => {
        if (jobStatusFilter === 'OPEN' && !j.active) return false;
        if (jobStatusFilter === 'CLOSED' && j.active) return false;
        if (jobTypeFilter !== 'ALL' && j.jobType !== jobTypeFilter) return false;
        if (!q) return true;
        const hay = `${j.title} ${j.company?.name || ''} ${j.location} ${j.skills || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (jobSort === 'SALARY') return (b.salaryMax || 0) - (a.salaryMax || 0);
        if (jobSort === 'APPLICANTS') return (b.applicationCount || 0) - (a.applicationCount || 0);
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
  }, [jobs, globalSearch, jobStatusFilter, jobTypeFilter, jobSort]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      const hay = `${u.fullName} ${u.email} ${u.companyName || ''} ${u.headline || ''} ${u.location || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [users, globalSearch, userRoleFilter]);

  // Filtered Companies
  const filteredCompanies = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return companiesDirectory;
    return companiesDirectory.filter((c) =>
      `${c.name} ${c.location || ''} ${c.about || ''}`.toLowerCase().includes(q)
    );
  }, [companiesDirectory, globalSearch]);

  const confirmDeleteJob = async () => {
    if (!jobToDelete) return;
    try {
      setDeleting(true);
      await adminApi.deleteJob(jobToDelete.id);
      setJobs((prev) => prev.filter((item) => item.id !== jobToDelete.id));
      setStats((prev) =>
        prev
          ? {
              ...prev,
              totalJobs: Math.max(0, prev.totalJobs - 1),
              activeJobs: jobToDelete.active ? Math.max(0, prev.activeJobs - 1) : prev.activeJobs,
            }
          : prev
      );
      toast.success(`Deleted job "${jobToDelete.title}"`);
      setJobToDelete(null);
      if (inspectJob?.id === jobToDelete.id) setInspectJob(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete job'));
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const isUsers = activeView === 'users';
    const filename = isUsers ? 'jobmora-users-report.csv' : 'jobmora-jobs-report.csv';
    let csv = '';

    if (isUsers) {
      csv = 'ID,Full Name,Email,Role,Location,Company/Headline\n';
      filteredUsers.forEach((u) => {
        csv += `${u.id},"${(u.fullName || '').replace(/"/g, '""')}","${u.email}",${u.role},"${
          u.location || ''
        }","${(u.companyName || u.headline || '').replace(/"/g, '""')}"\n`;
      });
    } else {
      csv = 'ID,Job Title,Company,Location,Type,Salary Min LPA,Salary Max LPA,Applicants,Status\n';
      filteredJobs.forEach((j) => {
        csv += `${j.id},"${(j.title || '').replace(/"/g, '""')}","${(
          j.company?.name || ''
        ).replace(/"/g, '""')}","${j.location}",${j.jobType},${j.salaryMin || 0},${
          j.salaryMax || 0
        },${j.applicationCount || 0},${j.active ? 'OPEN' : 'CLOSED'}\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filename}`);
  };

  const handleSignOut = () => {
    logout();
    toast.success('Signed out of Admin Console');
    navigate('/login');
  };

  const getRoleVariant = (r) => {
    if (r === 'ADMIN') return 'rose';
    if (r === 'RECRUITER') return 'violet';
    return 'indigo';
  };

  const countsMap = {
    jobs: jobs.length,
    users: users.length,
    companies: companiesDirectory.length,
  };

  const activeTitle =
    NAV_SECTIONS.flatMap((g) => g.items).find((i) => i.id === activeView)?.label ||
    'Executive Overview';

  const kpiCards = [
    {
      label: 'Total Registered Users',
      value: stats?.totalUsers ?? users.length,
      badge: `${stats?.totalJobSeekers ?? 0} Seekers · ${stats?.totalRecruiters ?? 0} Recruiters`,
      icon: Users,
      topBar: 'from-blue-600 to-indigo-600',
      iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400',
      onClick: () => setActiveView('users'),
    },
    {
      label: 'Employer Companies',
      value: stats?.totalCompanies ?? companiesDirectory.length,
      badge: `${companiesDirectory.filter((c) => c.openJobs > 0).length} actively hiring`,
      icon: Building2,
      topBar: 'from-violet-600 to-purple-600',
      iconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400',
      onClick: () => setActiveView('companies'),
    },
    {
      label: 'Platform Job Postings',
      value: stats?.totalJobs ?? jobs.length,
      badge: `${stats?.activeJobs ?? 0} Open · ${Math.max(
        0,
        (stats?.totalJobs ?? jobs.length) - (stats?.activeJobs ?? 0)
      )} Closed`,
      icon: Briefcase,
      topBar: 'from-emerald-500 to-teal-600',
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
      onClick: () => setActiveView('jobs'),
    },
    {
      label: 'Candidate Applications',
      value: stats?.totalApplications ?? 0,
      badge: `Avg ₹${avgPlatformSalary} LPA compensation`,
      icon: FileText,
      topBar: 'from-pink-500 to-rose-500',
      iconBg: 'bg-pink-50 text-pink-600 dark:bg-pink-950/70 dark:text-pink-400',
      onClick: () => setActiveView('analytics'),
    },
  ];

  return (
    <div className="min-h-screen flex jm-pastel-canvas text-slate-900 dark:text-slate-100 transition-colors">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* LEFT SIDEBAR — Pastel Mesh + Frosted Glass in White Mode, Pure Dark in Dark Mode */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 jm-pastel-sidebar text-slate-700 dark:text-slate-200 border-r border-white/80 dark:border-slate-800 shadow-[8px_0_30px_-18px_rgba(79,70,229,0.16)] dark:shadow-none flex flex-col justify-between transition-all duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="h-16 px-5 border-b border-white/75 dark:border-slate-800 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <JobmoraLogo
                size={36}
                className="shadow-[0_8px_18px_-4px_rgba(79,70,229,0.48)] rounded-xl"
              />
              <div className="leading-tight">
                <span className="jm-font-display text-lg font-extrabold text-slate-900 dark:text-white tracking-tight block">
                  Job<span className="text-indigo-600 dark:text-indigo-400">mora</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Admin Console
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Groups */}
          <div className="p-3.5 space-y-6 overflow-y-auto">
            {NAV_SECTIONS.map((section) => (
              <div key={section.group}>
                <p className="px-3 mb-2 text-[10.5px] font-bold uppercase tracking-widest text-slate-500/80 dark:text-slate-500">
                  {section.group}
                </p>
                <div className="space-y-1.5">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeView === item.id;
                    const badgeCount = item.countKey ? countsMap[item.countKey] : null;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveView(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all border ${
                          active
                            ? 'bg-white/92 backdrop-blur-md text-indigo-700 border-white shadow-[0_12px_26px_-10px_rgba(79,70,229,0.28)] dark:bg-indigo-950/85 dark:text-indigo-300 dark:border-indigo-800/80 dark:shadow-none'
                            : 'border-transparent text-slate-700 hover:text-slate-950 hover:bg-white/55 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/80'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-slate-500 dark:text-slate-500'
                            }`}
                          />
                          {item.label}
                        </span>
                        {badgeCount !== null && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                              active
                                ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                                : 'bg-white/80 text-slate-700 border border-white/90 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {badgeCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Quick Workspace Shortcuts */}
            <div>
              <p className="px-3 mb-2 text-[10.5px] font-bold uppercase tracking-widest text-slate-500/80 dark:text-slate-500">
                Quick Shortcuts
              </p>
              <div className="space-y-1">
                <Link
                  to="/jobs"
                  className="flex items-center justify-between px-3.5 py-2 rounded-2xl text-xs font-semibold text-slate-700 hover:text-slate-950 hover:bg-white/55 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/80 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-slate-500 dark:text-slate-500" />
                    Public Job Board
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center justify-between px-3.5 py-2 rounded-2xl text-xs font-semibold text-slate-700 hover:text-slate-950 hover:bg-white/55 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/80 transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <UserCog className="w-4 h-4 text-slate-500 dark:text-slate-500" />
                    Admin Profile
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Frosted Glass Admin Profile Footer */}
        <div className="p-3.5 border-t border-white/70 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/88 backdrop-blur-md dark:bg-slate-800/70 border border-white/95 dark:border-slate-700/70 shadow-[0_12px_28px_-12px_rgba(79,70,229,0.22)] dark:shadow-none">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 shadow-sm">
                {user?.fullName?.charAt(0)?.toUpperCase() || 'A'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {user?.fullName || 'Jobmora Admin'}
                </p>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                  {user?.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-950/40 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* RIGHT MAIN WORKSPACE */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Dashboard Top Control Bar */}
        <header className="sticky top-0 z-30 h-16 jm-glass-topbar px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              aria-label="Open admin sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                <span>Admin Control Center</span>
                <span>/</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-bold truncate">
                  {activeTitle}
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                {activeTitle}
              </h1>
            </div>
          </div>

          {/* Search + Quick Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 w-60 lg:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Filter jobs, users, companies..."
                className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => loadAdminData(true)}
              disabled={refreshing}
              title="Refresh live metrics"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-indigo-600' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              title="Export current view to CSV"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:hover:bg-indigo-900 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <NotificationBell />
          </div>
        </header>

        {/* Scrollable Dashboard Workspace Canvas */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Mobile Search Bar */}
          <div className="md:hidden flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search jobs, users, companies..."
              className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
            />
          </div>

          {/* KPI METRIC CARDS (Always visible at top of Overview & Analytics) */}
          {(activeView === 'overview' || activeView === 'analytics') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
                : kpiCards.map((card) => {
                    const Icon = card.icon;
                    return (
                      <div
                        key={card.label}
                        onClick={card.onClick}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') card.onClick();
                        }}
                        className="group relative overflow-hidden jm-glass-card rounded-2xl p-5 hover:-translate-y-0.5 transition-all cursor-pointer"
                      >
                        <div
                          className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.topBar}`}
                        />
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              {card.label}
                            </p>
                            <p className="jm-font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5">
                              {card.value}
                            </p>
                          </div>
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                        </div>
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11.5px]">
                          <span className="font-medium text-slate-500 dark:text-slate-400">
                            {card.badge}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    );
                  })}
            </div>
          )}

          {/* VIEW 1: EXECUTIVE OVERVIEW */}
          {activeView === 'overview' && (
            <>
              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <JobTypeDonutCard jobs={jobs} />
                <SalaryBandsCard jobs={jobs} />
                <TopSkillsDemandCard jobs={jobs} />
              </div>

              {/* Leaderboard + Activity Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-6">
                  <CompanyLeaderboardCard companies={companiesDirectory} />
                </div>
                <div className="lg:col-span-6">
                  <RecentActivityFeed jobs={jobs} users={users} />
                </div>
              </div>

              {/* Compact Quick Moderation Table Preview */}
              <div className="jm-glass-card rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Recent Job Postings Moderation
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Quick oversight of latest openings across all companies
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('jobs')}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                  >
                    Manage All ({jobs.length})
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <JobsModerationTable
                  jobs={filteredJobs.slice(0, 5)}
                  loading={loading}
                  onInspect={setInspectJob}
                  onDelete={setJobToDelete}
                />
              </div>
            </>
          )}

          {/* VIEW 2: ANALYTICS & INSIGHTS */}
          {activeView === 'analytics' && (
            <div className="space-y-5">
              <AdminRechartsSection />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <JobTypeDonutCard jobs={jobs} />
                <SalaryBandsCard jobs={jobs} />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <TopSkillsDemandCard jobs={jobs} />
                <UserRoleBreakdownCard stats={stats} users={users} />
                <CompanyLeaderboardCard companies={companiesDirectory} />
              </div>
            </div>
          )}

          {/* VIEW 3: FULL JOB POSTINGS MODERATION */}
          {activeView === 'jobs' && (
            <div className="jm-glass-card rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Job Postings Moderation ({filteredJobs.length})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Inspect full job descriptions or permanently remove policy-violating listings
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Open / Closed Filter */}
                  {['ALL', 'OPEN', 'CLOSED'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setJobStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        jobStatusFilter === st
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {st === 'ALL' ? 'All Status' : st}
                    </button>
                  ))}

                  <select
                    value={jobTypeFilter}
                    onChange={(e) => setJobTypeFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="ALL">All Types</option>
                    <option value="FULL_TIME">Full Time</option>
                    <option value="REMOTE">Remote</option>
                    <option value="INTERNSHIP">Internship</option>
                    <option value="CONTRACT">Contract</option>
                    <option value="PART_TIME">Part Time</option>
                  </select>

                  <select
                    value={jobSort}
                    onChange={(e) => setJobSort(e.target.value)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none"
                  >
                    <option value="NEWEST">Sort: Newest</option>
                    <option value="SALARY">Sort: Highest Salary</option>
                    <option value="APPLICANTS">Sort: Most Applicants</option>
                  </select>
                </div>
              </div>

              <JobsModerationTable
                jobs={filteredJobs}
                loading={loading}
                onInspect={setInspectJob}
                onDelete={setJobToDelete}
              />
            </div>
          )}

          {/* VIEW 4: USER DIRECTORY */}
          {activeView === 'users' && (
            <div className="jm-glass-card rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Registered Platform Users ({filteredUsers.length})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Audit Job Seeker, Recruiter, and Administrator accounts
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'ALL', label: 'All Roles' },
                    { id: 'JOB_SEEKER', label: 'Job Seekers' },
                    { id: 'RECRUITER', label: 'Recruiters' },
                    { id: 'ADMIN', label: 'Admins' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setUserRoleFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        userRoleFilter === tab.id
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                      <th className="px-6 py-3.5">Account</th>
                      <th className="px-4 py-3.5">Role</th>
                      <th className="px-4 py-3.5">Company / Headline</th>
                      <th className="px-4 py-3.5">Location</th>
                      <th className="px-4 py-3.5">Joined</th>
                      <th className="px-6 py-3.5 text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {loading ? (
                      Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
                    ) : filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-500">
                          No users matched your filter.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr
                          key={u.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="px-6 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                                {u.fullName?.charAt(0)?.toUpperCase() || 'U'}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                                  {u.fullName}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {u.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge variant={getRoleVariant(u.role)}>
                              {u.role?.replace('_', ' ')}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300 max-w-[240px] truncate">
                            {u.companyName || u.headline || '—'}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                            {u.location || '—'}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                            {formatRelativeTime(u.createdAt)}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setInspectUser(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-950 dark:hover:text-indigo-300 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Details
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 5: EMPLOYER COMPANIES DIRECTORY */}
          {activeView === 'companies' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredCompanies.map((comp) => (
                  <div
                    key={comp.name}
                    className="jm-glass-card rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {comp.logoUrl ? (
                            <img
                              src={comp.logoUrl}
                              alt={comp.name}
                              className="w-12 h-12 rounded-xl object-cover border border-slate-100 dark:border-slate-800"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-bold flex items-center justify-center">
                              {comp.name.charAt(0)}
                            </div>
                          )}
                          <div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-white">
                              {comp.name}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3" />
                              {comp.location || 'India'}
                            </p>
                          </div>
                        </div>

                        {comp.website && (
                          <a
                            href={comp.website}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-indigo-600"
                            title="Visit website"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>

                      {comp.about && (
                        <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {comp.about}
                        </p>
                      )}
                    </div>

                    <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60">
                        <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                          {comp.openJobs}/{comp.totalJobs}
                        </p>
                        <p className="text-[10px] font-semibold text-slate-500">Open Roles</p>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60">
                        <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                          {comp.totalApplicants}
                        </p>
                        <p className="text-[10px] font-semibold text-slate-500">Applicants</p>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                          ₹{comp.avgSalary}L
                        </p>
                        <p className="text-[10px] font-semibold text-slate-500">Avg LPA</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: Inspect Job Details */}
      <Modal
        isOpen={Boolean(inspectJob)}
        onClose={() => setInspectJob(null)}
        title="Job Posting Inspection"
        maxWidth="max-w-xl"
      >
        {inspectJob && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant={getJobTypeBadgeVariant(inspectJob.jobType)}>
                  {formatJobType(inspectJob.jobType)}
                </Badge>
                <h4 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1.5">
                  {inspectJob.title}
                </h4>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {inspectJob.company?.name} • {inspectJob.location}
                </p>
              </div>
              <Badge variant={inspectJob.active ? 'emerald' : 'slate'}>
                {inspectJob.active ? 'Open' : 'Closed'}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <p className="text-slate-400">Compensation</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatSalary(inspectJob.salaryMin, inspectJob.salaryMax)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <p className="text-slate-400">Experience</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatExperience(inspectJob.experienceMin, inspectJob.experienceMax)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                <p className="text-slate-400">Applications</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {inspectJob.applicationCount} received
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {parseSkillsList(inspectJob.skills).map((sk) => (
                <span
                  key={sk}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
                >
                  {sk}
                </span>
              ))}
            </div>

            <div className="max-h-48 overflow-y-auto p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {inspectJob.description}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <Link
                to={`/jobs/${inspectJob.id}`}
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Open Public Listing
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setInspectJob(null)}>
                  Close
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={Trash2}
                  onClick={() => setJobToDelete(inspectJob)}
                >
                  Delete Job
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 2: Inspect User Details */}
      <Modal
        isOpen={Boolean(inspectUser)}
        onClose={() => setInspectUser(null)}
        title="User Account Profile"
      >
        {inspectUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-extrabold text-lg flex items-center justify-center">
                {inspectUser.fullName?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {inspectUser.fullName}
                  </h4>
                  <Badge variant={getRoleVariant(inspectUser.role)}>
                    {inspectUser.role?.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {inspectUser.headline || inspectUser.companyName || 'Registered Jobmora Member'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-500 shrink-0" />
                <span className="truncate">{inspectUser.email}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center gap-2">
                <Phone className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>{inspectUser.phone || 'Not provided'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>{inspectUser.location || 'Not specified'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>Joined {formatRelativeTime(inspectUser.createdAt)}</span>
              </div>
            </div>

            {parseSkillsList(inspectUser.skills).length > 0 && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Profile Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {parseSkillsList(inspectUser.skills).map((sk) => (
                    <span
                      key={sk}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              {inspectUser.resumeUrl ? (
                <a
                  href={resolveResumeUrl(inspectUser.resumeUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {extractResumeDisplayName(inspectUser.resumeUrl, inspectUser.resumeFileName)}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs text-slate-400">No resume document uploaded</span>
              )}
              <Button variant="outline" size="sm" onClick={() => setInspectUser(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 3: Confirm Permanent Job Deletion */}
      <Modal
        isOpen={Boolean(jobToDelete)}
        onClose={() => setJobToDelete(null)}
        title="Delete Job Posting Permanently?"
      >
        <div className="space-y-5">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Are you sure you want to permanently remove{' '}
            <span className="font-bold text-slate-900 dark:text-white">
              &ldquo;{jobToDelete?.title}&rdquo;
            </span>{' '}
            at {jobToDelete?.company?.name}? All linked candidate applications and bookmarks for
            this job will also be deleted.
          </p>

          <div className="flex items-center justify-end gap-3">
            <Button variant="outline" onClick={() => setJobToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleting}
              icon={Trash2}
              onClick={confirmDeleteJob}
            >
              Delete Permanently
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* Reusable Pro Moderation Table Component */
function JobsModerationTable({ jobs, loading, onInspect, onDelete }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
            <th className="px-6 py-3.5">Role &amp; Employer</th>
            <th className="px-4 py-3.5">Type &amp; Compensation</th>
            <th className="px-4 py-3.5">Applicants</th>
            <th className="px-4 py-3.5">Status</th>
            <th className="px-4 py-3.5">Posted</th>
            <th className="px-6 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} cols={6} />)
          ) : jobs.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-500">
                No job postings matched your current filter.
              </td>
            </tr>
          ) : (
            jobs.map((job) => (
              <tr
                key={job.id}
                className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="px-6 py-3.5">
                  <div className="flex items-center gap-3">
                    {job.company?.logoUrl ? (
                      <img
                        src={job.company.logoUrl}
                        alt={job.company.name}
                        className="w-9 h-9 rounded-xl object-cover border border-slate-100 dark:border-slate-800 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {job.company?.name?.charAt(0) || 'C'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onInspect(job)}
                        className="font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 text-left text-xs sm:text-sm truncate block"
                      >
                        {job.title}
                      </button>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {job.company?.name} • {job.location}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-3.5">
                  <div className="flex flex-col items-start gap-1">
                    <Badge variant={getJobTypeBadgeVariant(job.jobType)}>
                      {formatJobType(job.jobType)}
                    </Badge>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {formatSalary(job.salaryMin, job.salaryMax)}
                    </span>
                  </div>
                </td>

                <td className="px-4 py-3.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <Users className="w-3.5 h-3.5 text-indigo-500" />
                    {job.applicationCount}
                  </span>
                </td>

                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                      job.active
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        job.active ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                    {job.active ? 'Open' : 'Closed'}
                  </span>
                </td>

                <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {formatRelativeTime(job.createdAt)}
                </td>

                <td className="px-6 py-3.5 text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onInspect(job)}
                      title="Inspect job details"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-950 dark:hover:text-indigo-300 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(job)}
                      title="Delete job posting"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
