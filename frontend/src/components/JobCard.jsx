import { Link } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  Briefcase,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  Sparkles,
} from 'lucide-react';
import Card from './Card';
import Badge, { getJobTypeBadgeVariant } from './Badge';
import {
  formatExperience,
  formatJobType,
  formatRelativeTime,
  formatSalary,
  parseSkillsList,
} from '../utils/formatters';

function MatchRing({ percent }) {
  const safePercent = Math.min(100, Math.max(0, percent || 0));
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (safePercent / 100) * circumference;

  const colorClass =
    safePercent >= 75
      ? 'text-emerald-500'
      : safePercent >= 50
      ? 'text-indigo-500'
      : 'text-amber-500';

  return (
    <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700">
      <div className="relative w-11 h-11 flex items-center justify-center">
        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            strokeWidth="4"
            className="stroke-slate-200 dark:stroke-slate-700"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            stroke="currentColor"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={`${colorClass} transition-all duration-500`}
          />
        </svg>
        <span className="absolute text-[11px] font-bold text-slate-900 dark:text-white">
          {safePercent}%
        </span>
      </div>
      <div className="leading-tight pr-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
          <Sparkles className="w-3 h-3" />
          Match
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">Skill fit</p>
      </div>
    </div>
  );
}

export default function JobCard({
  job,
  onToggleSave = null,
  savingId = null,
  showSaveButton = false,
}) {
  const skills = parseSkillsList(job.skills);
  const companyName = job.company?.name || 'Hiring Partner';
  const companyInitial = companyName.charAt(0).toUpperCase();

  return (
    <Card hoverLift className="p-6 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            {job.company?.logoUrl ? (
              <img
                src={job.company.logoUrl}
                alt={companyName}
                className="w-12 h-12 rounded-xl object-cover border border-slate-100 dark:border-slate-800 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-brand-gradient text-white font-bold text-lg flex items-center justify-center shrink-0">
                {companyInitial}
              </div>
            )}

            <div className="min-w-0">
              <Link
                to={`/jobs/${job.id}`}
                className="block text-lg font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate"
              >
                {job.title}
              </Link>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400 truncate">
                {companyName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {typeof job.matchPercent === 'number' && <MatchRing percent={job.matchPercent} />}

            {showSaveButton && onToggleSave && (
              <button
                type="button"
                disabled={savingId === job.id}
                onClick={() => onToggleSave(job)}
                title={job.saved ? 'Remove from saved jobs' : 'Save job'}
                className={`p-2 rounded-xl border transition-all ${
                  job.saved
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/70 dark:border-indigo-800 dark:text-indigo-400'
                    : 'bg-white border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-200 dark:bg-slate-900 dark:border-slate-800 dark:hover:text-indigo-400'
                }`}
              >
                {job.saved ? (
                  <BookmarkCheck className="w-4 h-4" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-y-2 gap-x-4 mt-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-slate-400" />
            {formatExperience(job.experienceMin, job.experienceMax)}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
            <IndianRupee className="w-3.5 h-3.5 text-indigo-500" />
            {formatSalary(job.salaryMin, job.salaryMax).replace('₹', '')}
          </span>
        </div>

        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-4">
            {skills.slice(0, 5).map((skill) => (
              <span
                key={skill}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {skill}
              </span>
            ))}
            {skills.length > 5 && (
              <span className="px-2 py-1 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400">
                +{skills.length - 5} more
              </span>
            )}
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant={getJobTypeBadgeVariant(job.jobType)}>
            {formatJobType(job.jobType)}
          </Badge>
          {job.applied && (
            <Badge variant="emerald">
              <CheckCircle2 className="w-3 h-3" />
              Applied
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            {formatRelativeTime(job.createdAt)}
          </span>
          <Link
            to={`/jobs/${job.id}`}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            View Details →
          </Link>
        </div>
      </div>
    </Card>
  );
}
