const BADGE_STYLES = {
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800',
  violet: 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800',
  sky: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800',
  slate: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function getStatusBadgeVariant(status) {
  switch (status) {
    case 'APPLIED':
      return 'sky';
    case 'VIEWED':
      return 'indigo';
    case 'SHORTLISTED':
      return 'amber';
    case 'INTERVIEW':
      return 'violet';
    case 'HIRED':
      return 'emerald';
    case 'REJECTED':
      return 'rose';
    default:
      return 'slate';
  }
}

export function getJobTypeBadgeVariant(jobType) {
  switch (jobType) {
    case 'REMOTE':
      return 'emerald';
    case 'INTERNSHIP':
      return 'violet';
    case 'CONTRACT':
      return 'amber';
    case 'PART_TIME':
      return 'sky';
    default:
      return 'indigo';
  }
}

export default function Badge({ children, variant = 'indigo', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        BADGE_STYLES[variant] || BADGE_STYLES.indigo
      } ${className}`}
    >
      {children}
    </span>
  );
}
