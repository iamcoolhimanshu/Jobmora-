import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  IndianRupee,
  MapPin,
  Sparkles,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { seekerApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import Badge, { getStatusBadgeVariant } from '../components/Badge';
import { JobCardSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import {
  extractResumeDisplayName,
  formatJobType,
  formatRelativeTime,
  formatSalary,
  resolveResumeUrl,
} from '../utils/formatters';

function VerticalStatusTimeline({ status, appliedAt }) {
  const rank = {
    APPLIED: 1,
    VIEWED: 2,
    SHORTLISTED: 3,
    INTERVIEW: 4,
    HIRED: 5,
  };
  const currentRank = rank[status] || 1;
  const isRejected = status === 'REJECTED';
  const isHired = status === 'HIRED';

  const steps = [
    {
      title: 'Application Submitted',
      subtitle: `Sent ${formatRelativeTime(appliedAt)}`,
      state: 'done',
    },
    {
      title: 'Viewed by Recruiter',
      subtitle:
        currentRank >= 2
          ? 'Recruiter opened your profile & resume'
          : isRejected
          ? 'Reviewed before closure'
          : 'Awaiting initial review',
      state: currentRank >= 2 ? 'done' : isRejected ? 'skipped' : currentRank === 1 ? 'current' : 'upcoming',
    },
    {
      title: 'Shortlisted & Interview',
      subtitle:
        currentRank >= 4
          ? 'In active interview stage'
          : currentRank >= 3
          ? 'Shortlisted for interview evaluation'
          : isRejected
          ? 'Application closed after screening'
          : 'Pending recruiter shortlisting',
      state:
        currentRank >= 3
          ? currentRank === 3 || currentRank === 4
            ? 'current'
            : 'done'
          : isRejected
          ? 'skipped'
          : 'upcoming',
    },
    {
      title: isRejected ? 'Not Selected' : 'Final Offer / Hired',
      subtitle: isHired
        ? 'Congratulations! You have been selected for this role.'
        : isRejected
        ? 'Recruiter moved forward with other candidates.'
        : 'Final hiring decision pending',
      state: isHired ? 'hired' : isRejected ? 'rejected' : 'upcoming',
    },
  ];

  return (
    <div className="relative pl-6 space-y-4 border-l-2 border-slate-200 dark:border-slate-800 ml-2">
      {steps.map((step) => {
        let dotClass =
          'bg-slate-200 dark:bg-slate-700 text-slate-500 border-white dark:border-slate-900';
        if (step.state === 'done' || step.state === 'hired') {
          dotClass = 'bg-emerald-500 text-white border-white dark:border-slate-900';
        } else if (step.state === 'current') {
          dotClass = 'bg-indigo-600 text-white border-white dark:border-slate-900 ring-4 ring-indigo-500/20';
        } else if (step.state === 'rejected') {
          dotClass = 'bg-rose-500 text-white border-white dark:border-slate-900';
        }

        return (
          <div key={step.title} className="relative">
            <span
              className={`absolute -left-[33px] top-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center ${dotClass}`}
            >
              {(step.state === 'done' || step.state === 'hired') && (
                <CheckCircle2 className="w-3 h-3" />
              )}
              {step.state === 'rejected' && <XCircle className="w-3 h-3" />}
            </span>
            <p className="text-xs font-bold text-slate-900 dark:text-white">{step.title}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{step.subtitle}</p>
          </div>
        );
      })}
    </div>
  );
}

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('ALL');

  useEffect(() => {
    let active = true;
    async function loadApplications() {
      try {
        setLoading(true);
        const list = await seekerApi.getMyApplications();
        if (active) setApplications(Array.isArray(list) ? list : []);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Could not load applications'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadApplications();
    return () => {
      active = false;
    };
  }, []);

  const filtered =
    filterStatus === 'ALL'
      ? applications
      : applications.filter((a) => a.status === filterStatus);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            My Applications
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track every submitted application and real-time recruiter stage updates.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'APPLIED', 'VIEWED', 'SHORTLISTED', 'INTERVIEW', 'HIRED', 'REJECTED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filterStatus === st
                  ? 'bg-brand-gradient text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              {st === 'ALL' ? `All (${applications.length})` : st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={
            applications.length === 0
              ? 'You have not applied to any jobs yet'
              : `No applications in ${filterStatus} status`
          }
          description="Explore open positions and apply in one click with your saved profile."
          actionLabel="Browse Open Jobs"
          onAction={() => navigate('/jobs')}
        />
      ) : (
        <div className="space-y-5">
          {filtered.map((app) => (
            <Card key={app.id} className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Job Info */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      {app.companyLogoUrl ? (
                        <img
                          src={app.companyLogoUrl}
                          alt={app.companyName}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-100 dark:border-slate-800"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-brand-gradient text-white font-bold flex items-center justify-center">
                          {app.companyName?.charAt(0) || 'C'}
                        </div>
                      )}
                      <div>
                        <Link
                          to={`/jobs/${app.jobId}`}
                          className="text-lg font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400"
                        >
                          {app.jobTitle}
                        </Link>
                        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                          {app.companyName}
                        </p>
                      </div>
                    </div>

                    <Badge variant={getStatusBadgeVariant(app.status)}>
                      {app.status === 'HIRED' && <Sparkles className="w-3 h-3" />}
                      {app.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      {app.jobLocation}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="w-4 h-4 text-slate-400" />
                      {formatJobType(app.jobType)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                      <IndianRupee className="w-3.5 h-3.5 text-indigo-500" />
                      {formatSalary(app.salaryMin, app.salaryMax).replace('₹', '')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      Applied {formatRelativeTime(app.appliedAt)}
                    </span>
                  </div>

                  {app.coverLetter && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                        Your Cover Note:
                      </p>
                      {app.coverLetter}
                    </div>
                  )}

                  {app.resumeUrl && (
                    <a
                      href={resolveResumeUrl(app.resumeUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {extractResumeDisplayName(app.resumeUrl, app.resumeFileName)}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Right Vertical Timeline */}
                <div className="lg:col-span-5 lg:border-l lg:border-slate-100 dark:lg:border-slate-800 lg:pl-6 flex items-center">
                  <VerticalStatusTimeline status={app.status} appliedAt={app.appliedAt} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
