import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BarChart3,
  FileSearch,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { analyticsApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import { Skeleton, StatCardSkeleton } from '../components/Skeleton';

export default function SeekerAnalyticsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadAnalytics() {
      try {
        setLoading(true);
        const res = await analyticsApi.getSeeker(days);
        if (active) setData(res);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Could not load personal analytics'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAnalytics();
    return () => {
      active = false;
    };
  }, [days]);

  const totalApps = (data?.applicationsByStatus || []).reduce(
    (sum, item) => sum + (item.count || 0),
    0
  );

  const statCards = [
    {
      label: 'Total Applications',
      value: totalApps,
      sub: 'Across all stages',
      icon: BarChart3,
      accent: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
    },
    {
      label: 'Verified Skill Badges',
      value: data?.badgeCount ?? 0,
      sub: 'Active 12-month credentials',
      icon: Award,
      accent: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
    },
    {
      label: 'Profile Strength',
      value: `${data?.profileStrengthPercent ?? 0}%`,
      sub: 'Completeness score',
      icon: UserCheck,
      accent: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
    },
    {
      label: 'Latest ATS Resume Score',
      value: data?.latestAtsScore != null ? `${data.latestAtsScore}/100` : '—',
      sub: 'From PDFBox ATS Scanner',
      icon: FileSearch,
      accent: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header + Date Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-3.5 h-3.5" />
            Career Progress Intelligence
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            My Career Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor application outcomes, verified skill assessment growth, and AI mock interview readiness.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {[
            { val: 7, label: '7 Days' },
            { val: 30, label: '30 Days' },
            { val: 90, label: '90 Days' },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => setDays(opt.val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                days === opt.val
                  ? 'bg-brand-gradient text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
          : statCards.map((c) => {
              const Icon = c.icon;
              return (
                <Card key={c.label} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {c.label}
                    </p>
                    <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5">
                      {c.value}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">{c.sub}</p>
                  </div>
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${c.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </Card>
              );
            })}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Applications by Status BarChart */}
          <Card className="p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Applications by Pipeline Stage
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Distribution of your submitted job applications
              </p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.applicationsByStatus || []}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4F46E5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Skill Test Scores Over Time LineChart */}
          <Card className="p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Skill Test Scores Over Time
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed technical assessments in the last {days} days
              </p>
            </div>

            {(data?.skillTestScoresOverTime || []).length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                Complete a Skill Assessment to see your score curve here.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.skillTestScoresOverTime}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="skill" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="scorePercent"
                      stroke="#7C3AED"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Mock Interview Score Trend AreaChart */}
          <Card className="lg:col-span-2 p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                AI Mock Interview Readiness Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Overall 0–100 AI readiness scores across completed mock interviews
              </p>
            </div>

            {(data?.mockInterviewScoreTrend || []).length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                Practice an AI Mock Interview session to track your readiness progression.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.mockInterviewScoreTrend}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="overallScore"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.18}
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
