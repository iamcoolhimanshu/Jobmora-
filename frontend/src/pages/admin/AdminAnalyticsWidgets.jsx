import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  Briefcase,
  Building2,
  Clock,
  ExternalLink,
  IndianRupee,
  Sparkles,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import {
  formatJobType,
  formatRelativeTime,
  formatSalary,
  parseSkillsList,
} from '../../utils/formatters';

const TYPE_COLORS = {
  FULL_TIME: { color: '#4F46E5', bg: 'bg-indigo-500', light: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' },
  REMOTE: { color: '#10B981', bg: 'bg-emerald-500', light: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  INTERNSHIP: { color: '#8B5CF6', bg: 'bg-violet-500', light: 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300' },
  CONTRACT: { color: '#F59E0B', bg: 'bg-amber-500', light: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
  PART_TIME: { color: '#0EA5E9', bg: 'bg-sky-500', light: 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300' },
};

/* 1. Interactive SVG Donut Chart: Jobs by Employment Type */
export function JobTypeDonutCard({ jobs = [] }) {
  const segments = useMemo(() => {
    const counts = {};
    jobs.forEach((j) => {
      const key = j.jobType || 'FULL_TIME';
      counts[key] = (counts[key] || 0) + 1;
    });
    const total = jobs.length || 1;
    let cumulative = 0;

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => {
        const pct = (count / total) * 100;
        const startPct = cumulative;
        cumulative += pct;
        return {
          type,
          label: formatJobType(type),
          count,
          pct: Math.round(pct),
          rawPct: pct,
          startPct,
          color: TYPE_COLORS[type]?.color || '#6366F1',
        };
      });
  }, [jobs]);

  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="jm-glass-card rounded-2xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Employment Type Mix
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Distribution across {jobs.length} postings
          </p>
        </div>
        <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
          <Briefcase className="w-4 h-4" />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6 my-auto py-2">
        {/* SVG Donut */}
        <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              strokeWidth="16"
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            {segments.map((seg) => {
              const dashLength = (seg.rawPct / 100) * circumference;
              const dashOffset = -((seg.startPct / 100) * circumference);
              return (
                <circle
                  key={seg.type}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              );
            })}
          </svg>
          <div className="absolute text-center">
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white leading-none">
              {jobs.length}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mt-1">
              Total Jobs
            </p>
          </div>
        </div>

        {/* Legend Rows */}
        <div className="flex-1 w-full space-y-2.5">
          {segments.map((seg) => (
            <div key={seg.type} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {seg.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-white">{seg.count}</span>
                <span className="text-slate-400 w-9 text-right">({seg.pct}%)</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* 2. Compensation Band Bar Chart (₹ LPA) */
export function SalaryBandsCard({ jobs = [] }) {
  const buckets = useMemo(() => {
    const defs = [
      { label: '0 – 10 LPA', sub: 'Entry & Early', min: 0, max: 10, count: 0, color: 'from-sky-500 to-blue-600' },
      { label: '10 – 18 LPA', sub: 'Mid-Level', min: 10, max: 18, count: 0, color: 'from-blue-600 to-indigo-600' },
      { label: '18 – 26 LPA', sub: 'Senior Eng', min: 18, max: 26, count: 0, color: 'from-indigo-600 to-violet-600' },
      { label: '26+ LPA', sub: 'Staff & Lead', min: 26, max: 999, count: 0, color: 'from-violet-600 to-pink-600' },
    ];

    jobs.forEach((j) => {
      const avg = ((j.salaryMin || 0) + (j.salaryMax || j.salaryMin || 0)) / 2;
      const match = defs.find((b) => avg >= b.min && avg < b.max) || defs[defs.length - 1];
      match.count += 1;
    });

    const maxCount = Math.max(1, ...defs.map((d) => d.count));
    return defs.map((d) => ({
      ...d,
      heightPct: Math.max(14, Math.round((d.count / maxCount) * 100)),
    }));
  }, [jobs]);

  return (
    <div className="jm-glass-card rounded-2xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Salary Band Distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Average annual ₹ LPA brackets
          </p>
        </div>
        <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
          <IndianRupee className="w-4 h-4" />
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 items-end h-40 pt-4 px-1">
        {buckets.map((b) => (
          <div key={b.label} className="flex flex-col items-center h-full justify-end">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white mb-1.5">
              {b.count}
            </span>
            <div className="w-full max-w-[44px] bg-slate-100 dark:bg-slate-800/80 rounded-xl h-24 flex items-end p-1">
              <div
                className={`w-full rounded-lg bg-gradient-to-t ${b.color} transition-all duration-500`}
                style={{ height: `${b.count === 0 ? 8 : b.heightPct}%`, opacity: b.count === 0 ? 0.25 : 1 }}
              />
            </div>
            <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mt-2 text-center leading-tight">
              {b.label}
            </p>
            <p className="text-[10px] text-slate-400 text-center">{b.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 3. Top In-Demand Tech Skills Horizontal Chart */
export function TopSkillsDemandCard({ jobs = [] }) {
  const topSkills = useMemo(() => {
    const map = {};
    jobs.forEach((job) => {
      parseSkillsList(job.skills).forEach((sk) => {
        const key = sk.trim();
        if (!key) return;
        map[key] = (map[key] || 0) + 1;
      });
    });

    const sorted = Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const max = Math.max(1, ...(sorted.map((s) => s[1]) || [1]));

    return sorted.map(([skill, count]) => ({
      skill,
      count,
      pct: Math.round((count / max) * 100),
    }));
  }, [jobs]);

  return (
    <div className="jm-glass-card rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Most In-Demand Skills
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ranked across active job requirements
          </p>
        </div>
        <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 flex items-center justify-center">
          <Sparkles className="w-4 h-4" />
        </div>
      </div>

      <div className="space-y-3">
        {topSkills.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">No skill tags indexed yet.</p>
        ) : (
          topSkills.map((item) => (
            <div key={item.skill} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {item.skill}
                </span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {item.count} {item.count === 1 ? 'job' : 'jobs'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all duration-500"
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* 4. Top Hiring Companies Leaderboard */
export function CompanyLeaderboardCard({ companies = [] }) {
  return (
    <div className="jm-glass-card rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Top Hiring Employers
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ranked by active job volume &amp; applications
          </p>
        </div>
        <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center">
          <Building2 className="w-4 h-4" />
        </div>
      </div>

      <div className="space-y-2.5">
        {companies.slice(0, 5).map((comp, idx) => (
          <div
            key={comp.name}
            className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/80"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-5 text-xs font-extrabold text-slate-400 text-center">
                #{idx + 1}
              </span>
              {comp.logoUrl ? (
                <img
                  src={comp.logoUrl}
                  alt={comp.name}
                  className="w-9 h-9 rounded-xl object-cover shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {comp.name.charAt(0)}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {comp.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {comp.location || 'India'} • Avg ₹{comp.avgSalary} LPA
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                {comp.openJobs} open
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                {comp.totalApplicants} apps
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 5. Recent Platform Activity Feed */
export function RecentActivityFeed({ jobs = [], users = [] }) {
  const feed = useMemo(() => {
    const jobEvents = jobs.slice(0, 4).map((j) => ({
      id: `job-${j.id}`,
      type: 'JOB',
      title: j.title,
      sub: `Posted by ${j.company?.name || 'Employer'} (${formatSalary(j.salaryMin, j.salaryMax)})`,
      time: j.createdAt,
      link: `/jobs/${j.id}`,
    }));

    const userEvents = users.slice(0, 3).map((u) => ({
      id: `user-${u.id}`,
      type: 'USER',
      title: u.fullName,
      sub: `Registered as ${u.role?.replace('_', ' ')} • ${u.email}`,
      time: u.createdAt,
      link: null,
    }));

    return [...jobEvents, ...userEvents]
      .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
      .slice(0, 6);
  }, [jobs, users]);

  return (
    <div className="jm-glass-card rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Live Platform Activity
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Latest job publications &amp; account signups
          </p>
        </div>
        <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <Activity className="w-4 h-4" />
        </div>
      </div>

      <div className="space-y-3">
        {feed.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 pb-3 last:pb-0 border-b last:border-b-0 border-slate-100 dark:border-slate-800/80"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                  item.type === 'JOB'
                    ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400'
                    : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'
                }`}
              >
                {item.type === 'JOB' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                {item.link ? (
                  <Link
                    to={item.link}
                    className="text-xs font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 inline-flex items-center gap-1 truncate"
                  >
                    {item.title}
                    <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                  </Link>
                ) : (
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {item.title}
                  </p>
                )}
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {item.sub}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
              <Clock className="w-3 h-3" />
              {formatRelativeTime(item.time)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 6. Role Breakdown Progress Card */
export function UserRoleBreakdownCard({ stats, users = [] }) {
  const total = Math.max(1, users.length);
  const seekers = stats?.totalJobSeekers ?? users.filter((u) => u.role === 'JOB_SEEKER').length;
  const recruiters = stats?.totalRecruiters ?? users.filter((u) => u.role === 'RECRUITER').length;
  const admins = users.filter((u) => u.role === 'ADMIN').length;

  const rows = [
    {
      label: 'Job Seekers (Candidates)',
      count: seekers,
      pct: Math.round((seekers / total) * 100),
      bar: 'bg-blue-600',
    },
    {
      label: 'Hiring Recruiters',
      count: recruiters,
      pct: Math.round((recruiters / total) * 100),
      bar: 'bg-violet-600',
    },
    {
      label: 'Platform Administrators',
      count: admins,
      pct: Math.round((admins / total) * 100),
      bar: 'bg-rose-500',
    },
  ];

  return (
    <div className="jm-glass-card rounded-2xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Account Role Composition
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            RBAC breakdown across {users.length} accounts
          </p>
        </div>
        <div className="w-8 h-8 rounded-xl bg-pink-50 dark:bg-pink-950/70 text-pink-600 dark:text-pink-400 flex items-center justify-center">
          <Award className="w-4 h-4" />
        </div>
      </div>

      <div className="space-y-4 my-auto">
        {rows.map((r) => (
          <div key={r.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">{r.label}</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {r.count} <span className="text-slate-400 font-normal">({r.pct}%)</span>
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full ${r.bar} transition-all duration-500`}
                style={{ width: `${Math.max(6, r.pct)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
