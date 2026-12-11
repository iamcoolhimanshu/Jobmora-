import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  Globe,
  GraduationCap,
  Heart,
  IndianRupee,
  Layers,
  MapPin,
  MessageCircleHeart,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import JobSearchDock from '../../components/JobSearchDock';
import { formatSalary } from '../../utils/formatters';

const TRENDING_SEARCHES = [
  { label: 'Java & Spring Boot', params: { keyword: 'Java' } },
  { label: 'React & Tailwind', params: { keyword: 'React' } },
  { label: '100% Remote', params: { jobType: 'REMOTE' } },
  { label: '₹18+ LPA', params: { minSalary: '18' } },
  { label: 'Internships', params: { jobType: 'INTERNSHIP' } },
];

const MATCH_STORIES = [
  {
    jobId: 1,
    matchPct: 96,
    candidateName: 'Himanshu Vishwakarma',
    candidateRole: 'Full-Stack Java & React Dev',
    candidateInitials: 'AP',
    candidateGrad: 'from-blue-600 to-indigo-600',
    candidateSkills: ['Java 17', 'Spring Boot', 'React'],
    recruiterName: 'Amisha Raj Singh',
    recruiterTitle: 'Lead Recruiter · RazorScale',
    recruiterInitials: 'AS',
    recruiterGrad: 'from-pink-500 via-rose-500 to-violet-600',
    recruiterNote: 'Loved your Java & React stack! Shortlisted for final round.',
    jobTitle: 'Senior Java Spring Boot Engineer',
    companyName: 'RazorScale Technologies',
    location: 'Bengaluru',
    salaryText: '₹18 – 28 LPA',
  },
  {
    jobId: 3,
    matchPct: 94,
    candidateName: 'Meera Krishnan',
    candidateRole: 'Cloud & Backend Engineer',
    candidateInitials: 'MK',
    candidateGrad: 'from-violet-600 to-indigo-600',
    candidateSkills: ['Spring Boot', 'MySQL', 'Docker'],
    recruiterName: 'Rohan Mehta',
    recruiterTitle: 'Hiring Manager · CloudPulse AI',
    recruiterInitials: 'RM',
    recruiterGrad: 'from-rose-500 via-pink-500 to-indigo-600',
    recruiterNote: '94% match with our remote team — interview invite sent!',
    jobTitle: 'Full-Stack Engineer (Java + React)',
    companyName: 'CloudPulse AI',
    location: '100% Remote',
    salaryText: '₹16 – 26 LPA',
  },
  {
    jobId: 2,
    matchPct: 92,
    candidateName: 'Naman Sharma',
    candidateRole: 'Frontend UI Engineer',
    candidateInitials: 'ND',
    candidateGrad: 'from-sky-500 to-blue-600',
    candidateSkills: ['React 18', 'Tailwind CSS', 'UI/UX'],
    recruiterName: 'Ananya Sharma',
    recruiterTitle: 'Design & Web Hiring · RazorScale',
    recruiterInitials: 'AS',
    recruiterGrad: 'from-fuchsia-500 via-pink-500 to-rose-500',
    recruiterNote: 'Your UI craft stood out immediately — let’s talk today!',
    jobTitle: 'Frontend Engineer (React + Tailwind)',
    companyName: 'RazorScale Technologies',
    location: 'Bengaluru',
    salaryText: '₹12 – 20 LPA',
  },
];

const CAREER_TRACKS = [
  {
    title: 'Backend & Systems',
    pay: '₹14 – 32 LPA',
    skills: ['Java 17', 'Spring Boot', 'MySQL', 'Microservices'],
    keyword: 'Java',
    icon: Cpu,
    color: '#2563EB',
    bg: 'bg-blue-50 dark:bg-blue-950/60',
  },
  {
    title: 'Frontend & UI Engineering',
    pay: '₹12 – 26 LPA',
    skills: ['React 18', 'Tailwind CSS', 'TypeScript', 'Design Systems'],
    keyword: 'React',
    icon: Code2,
    color: '#7C3AED',
    bg: 'bg-violet-50 dark:bg-violet-950/60',
  },
  {
    title: 'Full-Stack Product',
    pay: '₹16 – 30 LPA',
    skills: ['Spring Boot', 'React', 'REST API', 'Docker'],
    keyword: 'Full-Stack',
    icon: Layers,
    color: '#4F46E5',
    bg: 'bg-indigo-50 dark:bg-indigo-950/60',
  },
  {
    title: 'Remote-First Roles',
    pay: '₹10 – 28 LPA',
    skills: ['Async Teams', 'Cloud SaaS', 'Anywhere in India'],
    jobType: 'REMOTE',
    icon: Globe,
    color: '#059669',
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
  },
  {
    title: 'Data, SQL & Cloud',
    pay: '₹10 – 32 LPA',
    skills: ['SQL', 'Python', 'AWS', 'Kubernetes'],
    keyword: 'SQL',
    icon: Database,
    color: '#0284C7',
    bg: 'bg-sky-50 dark:bg-sky-950/60',
  },
  {
    title: 'Internships & Early Grad',
    pay: '₹4 – 8 LPA',
    skills: ['0–1 Yr Exp', 'Mentorship', 'PPO Conversion'],
    jobType: 'INTERNSHIP',
    icon: GraduationCap,
    color: '#DB2777',
    bg: 'bg-pink-50 dark:bg-pink-950/60',
  },
];

const HIRING_COMPANIES = [
  {
    name: 'RazorScale Technologies',
    domain: 'Fintech & Payments',
    badgeColor: 'bg-indigo-600',
    initial: 'RS',
  },
  {
    name: 'CloudPulse AI',
    domain: 'Cloud Observability & AI',
    badgeColor: 'bg-violet-600',
    initial: 'CP',
  },
  {
    name: 'SwigSwift Logistics',
    domain: 'Supply Chain & Infra',
    badgeColor: 'bg-sky-600',
    initial: 'SS',
  },
  {
    name: 'FinNest Digital',
    domain: 'WealthTech & Analytics',
    badgeColor: 'bg-emerald-600',
    initial: 'FN',
  },
];

/* Love + Dream Job + Recruiter Mutual Match Visual */
function HeroLoveMatchShowcase({ jobs = [] }) {
  const navigate = useNavigate();
  const [storyIdx, setStoryIdx] = useState(0);
  const [liked, setLiked] = useState(true);

  const stories = MATCH_STORIES.map((base, idx) => {
    const liveJob = jobs[idx];
    if (!liveJob) return base;
    return {
      ...base,
      jobId: liveJob.id,
      jobTitle: liveJob.title,
      companyName: liveJob.company?.name || base.companyName,
      location: liveJob.location || base.location,
      salaryText: formatSalary(liveJob.salaryMin, liveJob.salaryMax),
    };
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setStoryIdx((prev) => (prev + 1) % stories.length);
      setLiked(true);
    }, 4500);
    return () => clearInterval(timer);
  }, [stories.length]);

  const current = stories[storyIdx] || stories[0];

  return (
    <div className="relative mx-auto w-full max-w-[470px] py-4 sm:py-6">
      {/* Ambient Rose-Lavender Heart Glow Aura */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-gradient-to-tr from-rose-300/45 via-pink-300/35 to-violet-300/45 dark:from-rose-600/20 dark:via-pink-600/15 dark:to-indigo-600/20 blur-3xl pointer-events-none"
      />

      {/* Animated SVG Heart-Spark Connection Arcs Behind Cards */}
      <svg
        aria-hidden="true"
        viewBox="0 0 420 440"
        fill="none"
        className="hidden sm:block absolute inset-0 w-full h-full pointer-events-none z-0"
      >
        <defs>
          <linearGradient id="jmLoveArc" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="50%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <path
          d="M95 110 C 40 215, 165 230, 210 220 C 255 210, 375 235, 320 335"
          stroke="url(#jmLoveArc)"
          strokeWidth="2.2"
          strokeDasharray="5 6"
          className="jm-dash-line"
          strokeOpacity="0.65"
        />
        <circle r="5" fill="#EC4899">
          <animateMotion
            dur="3.4s"
            repeatCount="indefinite"
            path="M95 110 C 40 215, 165 230, 210 220 C 255 210, 375 235, 320 335"
          />
        </circle>
      </svg>

      {/* Floating Mini Heart Pill (Top-Right) */}
      <div
        className="jm-float-chip hidden sm:inline-flex absolute -top-1 right-2 z-30 items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 border border-rose-200 dark:border-rose-900/70 shadow-[0_12px_28px_-10px_rgba(244,63,94,0.35)]"
        style={{ animationDelay: '0.4s' }}
      >
        <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
        <span className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400">
          Work You Love
        </span>
      </div>

      {/* 1. TOP CARD — PASSIONATE CANDIDATE */}
      <div className="relative z-10 w-full sm:w-[88%] mr-auto p-[1.5px] rounded-[24px] bg-gradient-to-r from-blue-200 via-indigo-200 to-pink-200 dark:from-blue-500/35 dark:via-indigo-500/35 dark:to-pink-500/35 shadow-[0_20px_45px_-18px_rgba(79,70,229,0.22)]">
        <div className="rounded-[22.5px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-4 sm:p-4.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`relative w-11 h-11 rounded-2xl bg-gradient-to-br ${current.candidateGrad} text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-md`}
              >
                {current.candidateInitials}
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                  <Heart className="w-2.5 h-2.5 fill-white" />
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1">
                    <UserCheck className="w-3 h-3" />
                    Candidate
                  </span>
                </div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {current.candidateName}
                </p>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                  {current.candidateRole}
                </p>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/70 border border-rose-200/70 dark:border-rose-800/70 text-[10.5px] font-bold text-rose-600 dark:text-rose-300 shrink-0">
              Applied ❤️
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {current.candidateSkills.map((sk) => (
              <span
                key={sk}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-50 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                {sk}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 2. CENTER BRIDGE — GLOWING "IT'S A CAREER MATCH!" HEART HUB */}
      <div className="relative z-20 -my-2.5 flex items-center justify-center">
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white dark:bg-slate-900 border-2 border-pink-200 dark:border-pink-800/80 shadow-[0_16px_36px_-10px_rgba(236,72,153,0.42)]">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-500 via-pink-500 to-violet-600 text-white flex items-center justify-center shadow-md">
            <Heart className="w-4 h-4 fill-white animate-pulse" />
          </div>
          <div className="text-left leading-tight pr-1">
            <p className="text-xs font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-rose-600 via-pink-600 to-violet-600 dark:from-rose-400 dark:via-pink-400 dark:to-violet-400">
              It&apos;s a {current.matchPct}% Career Match!
            </p>
            <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              Talent Passion × Recruiter Fit
            </p>
          </div>
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
        </div>
      </div>

      {/* 3. BOTTOM CARD — RECRUITER + DREAM JOB OFFER */}
      <div className="relative z-10 w-full sm:w-[92%] ml-auto p-[1.5px] rounded-[26px] bg-gradient-to-br from-rose-300 via-pink-300 to-violet-300 dark:from-rose-500/45 dark:via-pink-500/40 dark:to-violet-500/45 shadow-[0_28px_60px_-18px_rgba(236,72,153,0.28)]">
        <div className="rounded-[24.5px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-4.5 sm:p-5 space-y-3.5">
          {/* Recruiter Header + Warm Quote Bubble */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${current.recruiterGrad} text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-md`}
              >
                {current.recruiterInitials}
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-pink-600 dark:text-pink-400 flex items-center gap-1">
                  <MessageCircleHeart className="w-3 h-3" />
                  Hiring Recruiter
                </span>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {current.recruiterName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {current.recruiterTitle}
                </p>
              </div>
            </div>

            {/* Interactive Heart Like Toggle */}
            <button
              type="button"
              onClick={() => setLiked((prev) => !prev)}
              title="Love this role"
              className={`p-2.5 rounded-2xl border transition-all ${liked
                ? 'bg-rose-50 border-rose-200 text-rose-500 shadow-sm scale-105 dark:bg-rose-950/70 dark:border-rose-800'
                : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-500 dark:bg-slate-800 dark:border-slate-700'
                }`}
            >
              <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>
          </div>

          {/* Recruiter Love Note */}
          <div className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-rose-50/90 via-pink-50/80 to-violet-50/90 dark:from-rose-950/40 dark:via-pink-950/30 dark:to-violet-950/40 border border-pink-200/70 dark:border-pink-900/50 text-xs font-semibold text-slate-700 dark:text-slate-200">
            &ldquo;{current.recruiterNote}&rdquo;
          </div>

          {/* Matched Dream Job Box */}
          <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <p className="text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-white truncate">
                  {current.jobTitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
                  <IndianRupee className="w-2.5 h-2.5" />
                  {current.salaryText.replace('₹', '')}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <MapPin className="w-3 h-3 text-rose-500" />
                  {current.location}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/jobs/${current.jobId}`)}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-bold text-white bg-gradient-to-r from-rose-500 via-pink-600 to-violet-600 shadow-md hover:brightness-105 shrink-0 transition-all"
            >
              View Job
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Story Switcher Dots */}
          <div className="flex items-center justify-between pt-0.5">
            <span className="text-[10.5px] font-semibold text-slate-400">
              Live Candidate × Recruiter Matches
            </span>
            <div className="flex items-center gap-1.5">
              {stories.map((st, idx) => (
                <button
                  key={`${st.candidateName}-${idx}`}
                  type="button"
                  onClick={() => setStoryIdx(idx)}
                  aria-label={`Match story ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${idx === storyIdx
                    ? 'w-6 bg-gradient-to-r from-rose-500 to-violet-600'
                    : 'w-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-pink-300'
                    }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CareerHeroAndTracks({ stats, jobs = [] }) {
  const navigate = useNavigate();

  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('keyword', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    if (jobType) params.set('jobType', jobType);
    navigate(`/jobs?${params.toString()}`);
  };

  const goWithParams = (obj) => {
    const params = new URLSearchParams();
    Object.entries(obj).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <>
      {/* Asymmetric 2-Column Career Hero */}
      <section className="jm-hero-band relative pt-10 pb-16 lg:pt-14 lg:pb-24 px-4 sm:px-6 lg:px-8 border-b border-slate-200/70 dark:border-slate-800">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(99, 102, 241, 0.08) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* LEFT 7 COLUMNS — Headline + Search Dock + Metrics */}
          <div className="lg:col-span-7 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-white dark:border-slate-800 shadow-sm">
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {stats.activeJobs}+ Roles You&apos;ll Love · Direct Recruiter Matching
              </span>
            </div>

            <h1 className="jm-font-display mt-5 text-4xl sm:text-5xl xl:text-[3.7rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-slate-900 dark:text-white">
              Fall in love with your{' '}
              <span className="jm-gradient-text">next career match.</span>
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Where passionate engineers and responsive recruiters connect directly—with upfront ₹
              LPA salaries, instant skill-match sparks, and zero ghosting.
            </p>

            {/* Unified Multi-Field Search Dock with Custom Searchable Dropdowns */}
            <div className="mt-7">
              <JobSearchDock
                keyword={keyword}
                onKeywordChange={setKeyword}
                location={location}
                onLocationChange={setLocation}
                jobType={jobType}
                onJobTypeChange={setJobType}
                onSubmit={handleSearch}
                submitLabel="Find Jobs"
              />
            </div>

            {/* Quick Trending Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Popular:
              </span>
              {TRENDING_SEARCHES.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => goWithParams(item.params)}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-white/80 hover:bg-white dark:bg-slate-900/80 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-800 shadow-sm transition-all hover:-translate-y-0.5"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Live Trust Metrics Bar */}
            <div className="mt-8 pt-6 border-t border-slate-200/70 dark:border-slate-800/80 grid grid-cols-3 gap-4 max-w-lg">
              <div>
                <p className="jm-font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stats.activeJobs}+
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Verified Openings
                </p>
              </div>
              <div>
                <p className="jm-font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stats.totalCompanies}+
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Direct Employers
                </p>
              </div>
              <div>
                <p className="jm-font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  100%
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Salary Listed Roles
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT 5 COLUMNS — Love + Dream Job + Recruiter Mutual Match Visual */}
          <div className="lg:col-span-5">
            <HeroLoveMatchShowcase jobs={jobs} />
          </div>
        </div>
      </section>

      {/* Partner Companies Bar */}
      <section className="bg-white dark:bg-slate-950 border-b border-slate-200/70 dark:border-slate-800 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="shrink-0">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Direct Engineering Teams
              </p>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                Tap any company to view their open roles
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1 lg:max-w-4xl">
              {HIRING_COMPANIES.map((comp) => (
                <button
                  key={comp.name}
                  type="button"
                  onClick={() => goWithParams({ keyword: comp.name.split(' ')[0] })}
                  className="group flex items-center gap-3 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 hover:bg-white dark:bg-slate-900/70 dark:hover:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md transition-all text-left"
                >
                  <div
                    className={`w-10 h-10 rounded-xl ${comp.badgeColor} text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm`}
                  >
                    {comp.initial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      {comp.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {comp.domain}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Explore by High-Demand Career Tracks */}
      <section className="bg-white dark:bg-slate-950 py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-2.5">
                <Briefcase className="w-3.5 h-3.5" />
                Curated Career Tracks
              </span>
              <h2 className="jm-font-display text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white">
                Explore roles by engineering specialty
              </h2>
            </div>

            <button
              type="button"
              onClick={() => navigate('/jobs')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline self-start sm:self-auto"
            >
              View all specialties
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAREER_TRACKS.map((track) => {
              const Icon = track.icon;
              return (
                <button
                  key={track.title}
                  type="button"
                  onClick={() =>
                    goWithParams({
                      keyword: track.keyword,
                      jobType: track.jobType,
                    })
                  }
                  className="jm-bento-card !p-6 text-left group cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div
                        className={`w-11 h-11 rounded-2xl ${track.bg} flex items-center justify-center`}
                      >
                        <Icon className="w-5 h-5" style={{ color: track.color }} />
                      </div>
                      <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200/70 dark:border-emerald-800/70 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {track.pay}
                      </span>
                    </div>

                    <h3 className="jm-font-display text-lg font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {track.title}
                    </h3>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {track.skills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    <span>Explore open roles</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
