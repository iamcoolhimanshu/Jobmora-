import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Edit3,
  Eye,
  Kanban,
  PlusCircle,
  Power,
  Sparkles,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { recruiterApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge, { getJobTypeBadgeVariant } from '../components/Badge';
import RecruiterAnalyticsSection from '../components/RecruiterAnalyticsSection';
import { StatCardSkeleton, TableRowSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { formatJobType, formatRelativeTime, formatSalary } from '../utils/formatters';

export default function RecruiterDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const [statsData, jobsList] = await Promise.all([
        recruiterApi.getStats(),
        recruiterApi.getMyJobs(),
      ]);
      setStats(statsData);
      setJobs(Array.isArray(jobsList) ? jobsList : []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not load recruiter dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleToggleActive = async (job) => {
    try {
      setTogglingId(job.id);
      let updated;
      if (job.active) {
        // DELETE /api/recruiter/jobs/{id} closes the job (sets active = false).
        updated = await recruiterApi.closeJob(job.id);
        toast.success(`Closed "${job.title}"`);
      } else {
        // Reopen the job using PUT /api/recruiter/jobs/{id} with active = true.
        updated = await recruiterApi.updateJob(job.id, {
          title: job.title,
          description: job.description,
          location: job.location,
          jobType: job.jobType,
          experienceMin: job.experienceMin,
          experienceMax: job.experienceMax,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          skills: job.skills,
          active: true,
        });
        toast.success(`Reopened "${job.title}"`);
      }
      setJobs((prev) => prev.map((item) => (item.id === job.id ? updated : item)));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update job status'));
    } finally {
      setTogglingId(null);
    }
  };

  const statCards = [
    {
      label: 'Total Jobs Posted',
      value: stats?.totalJobs ?? 0,
      sub: `${stats?.activeJobs ?? 0} currently open`,
      icon: Briefcase,
      accent: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
    },
    {
      label: 'Total Applicants',
      value: stats?.totalApplications ?? 0,
      sub: 'Across all postings',
      icon: Users,
      accent: 'bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400',
    },
    {
      label: 'Shortlisted',
      value: stats?.shortlisted ?? 0,
      sub: 'In interview pipeline',
      icon: Sparkles,
      accent: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400',
    },
    {
      label: 'Candidates Hired',
      value: stats?.hired ?? 0,
      sub: 'Offers accepted',
      icon: Award,
      accent: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {user?.companyName || 'Recruiter Workspace'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            Recruiter Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage open positions, review incoming resumes, and move top talent forward.
          </p>
        </div>

        <Link to="/recruiter/jobs/new">
          <Button variant="primary" icon={PlusCircle}>
            Post New Job
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
          : statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.label} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {card.label}
                    </p>
                    <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5">
                      {card.value}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">{card.sub}</p>
                  </div>
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${card.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </Card>
              );
            })}
      </div>

      {/* Recharts Hiring Analytics Section */}
      <RecruiterAnalyticsSection />

      {/* My Jobs Table */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            My Job Postings ({jobs.length})
          </h2>
        </div>

        {!loading && jobs.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Briefcase}
              title="You have not posted any jobs yet"
              description="Publish your first job opening to start receiving qualified candidate applications."
              actionLabel="Post Your First Job"
              onAction={() => navigate('/recruiter/jobs/new')}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/60">
                  <th className="px-6 py-3.5">Role &amp; Location</th>
                  <th className="px-4 py-3.5">Type &amp; Salary</th>
                  <th className="px-4 py-3.5">Applicants</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {loading
                  ? Array.from({ length: 4 }).map((_, i) => <TableRowSkeleton key={i} cols={5} />)
                  : jobs.map((job) => (
                      <tr
                        key={job.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <Link
                            to={`/jobs/${job.id}`}
                            className="font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400"
                          >
                            {job.title}
                          </Link>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {job.location} • Posted {formatRelativeTime(job.createdAt)}
                          </p>
                        </td>

                        <td className="px-4 py-4 space-y-1">
                          <Badge variant={getJobTypeBadgeVariant(job.jobType)}>
                            {formatJobType(job.jobType)}
                          </Badge>
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {formatSalary(job.salaryMin, job.salaryMax)}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <Link
                            to={`/recruiter/jobs/${job.id}/applicants`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 transition-colors"
                          >
                            <Users className="w-3.5 h-3.5" />
                            {job.applicationCount} {job.applicationCount === 1 ? 'Applicant' : 'Applicants'}
                          </Link>
                        </td>

                        <td className="px-4 py-4">
                          <button
                            type="button"
                            disabled={togglingId === job.id}
                            onClick={() => handleToggleActive(job)}
                            title={job.active ? 'Click to close job' : 'Click to reopen job'}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                              job.active
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                            }`}
                          >
                            {job.active ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Open
                              </>
                            ) : (
                              <>
                                <Power className="w-3.5 h-3.5" />
                                Closed
                              </>
                            )}
                          </button>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link to={`/recruiter/jobs/${job.id}/board`}>
                              <Button variant="primary" size="sm" icon={Kanban}>
                                Board
                              </Button>
                            </Link>
                            <Link to={`/recruiter/jobs/${job.id}/applicants`}>
                              <Button variant="secondary" size="sm" icon={Eye}>
                                List
                              </Button>
                            </Link>
                            <Link to={`/recruiter/jobs/${job.id}/edit`}>
                              <Button variant="outline" size="sm" icon={Edit3}>
                                Edit
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
