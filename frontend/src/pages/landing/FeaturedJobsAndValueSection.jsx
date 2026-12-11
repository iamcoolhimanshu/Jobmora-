import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import JobCard from '../../components/JobCard';
import { JobCardSkeleton } from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';

const FEATURED_TABS = [
  { id: 'ALL', label: 'All Featured' },
  { id: 'REMOTE', label: 'Remote' },
  { id: 'FULL_TIME', label: 'Full Time' },
  { id: 'HIGH_PAY', label: '₹18+ LPA' },
  { id: 'INTERNSHIP', label: 'Internships' },
];

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'Build Your Skill Profile',
    desc: 'Add your technical stack as interactive tags and upload your PDF/DOCX resume once. Jobmora scores your profile completeness automatically.',
    accent: 'from-blue-600 to-indigo-600',
  },
  {
    num: '02',
    title: 'Match & Apply in 1 Click',
    desc: 'Every open role shows upfront ₹ LPA compensation and your exact skill-match percentage—apply with zero repetitive forms.',
    accent: 'from-indigo-600 to-violet-600',
  },
  {
    num: '03',
    title: 'Track Every Stage Live',
    desc: 'The moment a recruiter shortlists or hires you, your navbar bell lights up and your vertical application timeline updates.',
    accent: 'from-violet-600 to-pink-600',
  },
];

const STORIES = [
  {
    quote:
      'Seeing the exact ₹18–28 LPA range and my 92% Java/Spring skill match saved hours of blind applying. Got shortlisted by RazorScale the next day.',
    name: 'Siddharth Kulkarni',
    role: 'Senior Backend Engineer',
    tag: 'Hired via Jobmora',
  },
  {
    quote:
      'Our engineering team cut screening time in half. Expandable cover notes, skill chips, and 1-click Shortlist notifications keep candidates engaged.',
    name: 'Ananya Sharma',
    role: 'Lead Technical Recruiter · RazorScale',
    tag: 'Hiring Partner',
  },
  {
    quote:
      'Unlike traditional portals where applications disappear into a void, the vertical status timeline told me exactly where my candidacy stood.',
    name: 'Neha Deshmukh',
    role: 'Frontend React Engineer',
    tag: '94% Match Fit',
  },
];

const FAQS = [
  {
    q: 'How does Jobmora compute my skill-match percentage?',
    a: 'Jobmora compares the comma-separated skill tags on your profile against each active job’s required skills (case-insensitive) using matchPercent = (matchedSkills / jobSkills) × 100, ranking your strongest fits first.',
  },
  {
    q: 'Are salary ranges mandatory on Jobmora job postings?',
    a: 'Yes! Every job posting includes minimum and maximum annual compensation in ₹ LPA alongside experience requirements, job type, and tech stack tags.',
  },
  {
    q: 'How do real-time notifications work for candidates and recruiters?',
    a: 'Whenever a job seeker submits an application, the recruiter who posted the role receives an instant unread bell notification. When the recruiter updates the status (Shortlisted, Hired, or Rejected), the candidate is notified immediately.',
  },
  {
    q: 'Can recruiters pause or close a job without losing existing applicants?',
    a: 'Yes. Recruiters can toggle any posting between Open and Closed directly from their dashboard—closing blocks new applications while keeping the full candidate pipeline intact.',
  },
];

export default function FeaturedJobsAndValueSection({
  jobs = [],
  loading = false,
  role = null,
  savingId = null,
  onToggleSave = null,
}) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('ALL');
  const [openFaq, setOpenFaq] = useState(0);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (activeTab === 'REMOTE') return job.jobType === 'REMOTE';
      if (activeTab === 'FULL_TIME') return job.jobType === 'FULL_TIME';
      if (activeTab === 'INTERNSHIP') return job.jobType === 'INTERNSHIP';
      if (activeTab === 'HIGH_PAY') return (job.salaryMax || 0) >= 18;
      return true;
    });
  }, [jobs, activeTab]);

  return (
    <>
      {/* Featured Live Jobs Section (Full Rich JobCards!) */}
      <section
        id="openings"
        className="jm-section-tint-violet border-y border-slate-200/80 dark:border-slate-800 py-16 sm:py-22 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-indigo-200/70 dark:border-indigo-800 text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-2.5">
                <Zap className="w-3.5 h-3.5" />
                Live From Hiring Teams
              </span>
              <h2 className="jm-font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white">
                Featured job openings
              </h2>
            </div>

            {/* Clean Pill Filter Bar */}
            <div className="jm-pill-bar overflow-x-auto">
              {FEATURED_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`jm-pill-btn ${activeTab === tab.id ? 'active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <JobCardSkeleton key={idx} />
              ))}
            </div>
          ) : filteredJobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No openings in this quick filter"
              description="Switch back to All Featured or search the complete job board."
              actionLabel="Show All Featured"
              onAction={() => setActiveTab('ALL')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredJobs.slice(0, 6).map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  showSaveButton={role === 'JOB_SEEKER'}
                  savingId={savingId}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          )}

          <div className="mt-10 text-center">
            <Link to="/jobs" className="jm-btn-brand">
              Browse All Open Positions
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Dual-Sided Career Bento: Built for Candidates & Recruiters */}
      <section className="bg-white dark:bg-slate-950 py-18 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-violet-50 dark:bg-violet-950/80 text-xs font-bold text-violet-700 dark:text-violet-300 mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Why Jobmora Stands Apart
            </span>
            <h2 className="jm-font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white">
              Designed to eliminate hiring friction on{' '}
              <span className="jm-gradient-text">both sides.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bento 1 (7 cols): Interactive Status Timeline Preview */}
            <div className="lg:col-span-7 jm-bento-card">
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      step: '1. Applied',
                      note: 'Resume & cover note delivered',
                      badge: 'Instant',
                      color: 'text-sky-600 bg-sky-50 dark:bg-sky-950 dark:text-sky-300',
                    },
                    {
                      step: '2. Shortlisted',
                      note: 'Bell alert sent to candidate',
                      badge: 'Live Sync',
                      color: 'text-amber-600 bg-amber-50 dark:bg-amber-950 dark:text-amber-300',
                    },
                    {
                      step: '3. Hired',
                      note: 'Timeline completed with offer',
                      badge: 'Offer',
                      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-300',
                    },
                  ].map((s) => (
                    <div
                      key={s.step}
                      className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 space-y-1.5"
                    >
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${s.color}`}>
                        {s.badge}
                      </span>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {s.step}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {s.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <h3 className="jm-font-display text-xl font-bold text-slate-900 dark:text-white">
                  No More Application Black Holes
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Every application features a visual vertical timeline and automatic bell alerts the
                  second a hiring manager shortlists or updates your candidacy.
                </p>
              </div>
            </div>

            {/* Bento 2 (5 cols): Recruiter Command & Guardrails */}
            <div className="lg:col-span-5 jm-bento-card">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-pink-50 dark:from-indigo-950/40 dark:to-pink-950/30 border border-indigo-100 dark:border-indigo-900/60 space-y-2.5">
                {[
                  { icon: FileCheck2, text: 'Expandable resume & cover letter drawer' },
                  { icon: BellRing, text: 'Automatic candidate stage notifications' },
                  { icon: ShieldCheck, text: '409 duplicate guard & stateless JWT RBAC' },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <div
                      key={row.text}
                      className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-slate-900 border border-white dark:border-slate-800 shadow-sm"
                    >
                      <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {row.text}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6">
                <h3 className="jm-font-display text-xl font-bold text-slate-900 dark:text-white">
                  Effortless Recruiter ATS Console
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Publish roles in under two minutes, toggle openings active/closed on demand, and
                  move top engineers from Applied to Hired with zero spreadsheet clutter.
                </p>
              </div>
            </div>
          </div>

          {/* 3-Step Fast-Track Journey */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
            {JOURNEY_STEPS.map((st) => (
              <div
                key={st.num}
                className="p-6 rounded-3xl bg-slate-50/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 relative overflow-hidden"
              >
                <span
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br ${st.accent} text-white font-extrabold text-xs shadow-md mb-4`}
                >
                  {st.num}
                </span>
                <h3 className="jm-font-display text-lg font-bold text-slate-900 dark:text-white">
                  {st.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {st.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Engineer & Recruiter Stories */}
      <section className="jm-section-tint-mint border-y border-slate-200/80 dark:border-slate-800 py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="jm-font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white">
              Loved by engineers &amp; hiring leads
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STORIES.map((story) => (
              <div key={story.name} className="jm-bento-card !p-6">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400" />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      {story.tag}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    &ldquo;{story.quote}&rdquo;
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-xs font-bold flex items-center justify-center">
                    {story.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{story.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{story.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Accordion FAQ */}
      <section className="bg-white dark:bg-slate-950 py-16 sm:py-22 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="jm-font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white">
              Frequently asked <span className="jm-gradient-text">questions</span>
            </h2>
          </div>

          <div className="border-y border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className="text-[15px] sm:text-base font-bold text-slate-900 dark:text-white">
                      {item.q}
                    </span>
                    <Plus
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        open ? 'rotate-45 text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Luminous Final Dual-CTA Banner */}
      <section className="bg-white dark:bg-slate-950 pb-16 sm:pb-22 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="jm-cta-surface relative overflow-hidden rounded-[32px] sm:rounded-[40px] px-6 sm:px-12 py-14 sm:py-18 text-center">
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
              <div className="absolute -left-10 top-0 w-72 h-72 rounded-full bg-pink-200/55 dark:bg-pink-600/20 blur-3xl" />
              <div className="absolute right-0 top-6 w-80 h-80 rounded-full bg-violet-200/65 dark:bg-violet-600/20 blur-3xl" />
              <div className="absolute bottom-0 left-1/3 w-80 h-64 rounded-full bg-blue-200/55 dark:bg-blue-600/20 blur-3xl" />
            </div>

            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="jm-font-display text-3xl sm:text-5xl font-extrabold leading-tight tracking-[-0.025em] text-slate-900 dark:text-white">
                Ready for your next career leap or flagship hire?
              </h2>
              <p className="mt-3.5 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Create your free candidate or recruiter account in seconds—or test drive the
                platform immediately with our 1-click demo accounts.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        role === 'RECRUITER'
                          ? '/recruiter'
                          : role === 'ADMIN'
                          ? '/admin'
                          : '/jobs'
                      )
                    }
                    className="jm-btn-brand"
                  >
                    Open My Workspace
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate('/register')}
                      className="jm-btn-brand"
                    >
                      Create Free Account
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/login')}
                      className="jm-btn-outline"
                    >
                      Try 1-Click Demo Login
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
