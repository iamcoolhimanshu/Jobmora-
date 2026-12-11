import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import JobmoraLogo from './JobmoraLogo';

export function getPasswordStrength(pw = '') {
  const checks = [
    { label: '6+ chars', ok: pw.length >= 6 },
    { label: 'A-Z', ok: /[A-Z]/.test(pw) },
    { label: 'a-z', ok: /[a-z]/.test(pw) },
    { label: '0-9', ok: /[0-9]/.test(pw) },
    { label: '!@#', ok: /[^A-Za-z0-9]/.test(pw) },
  ];
  const passed = checks.filter((c) => c.ok).length;

  const meta =
    passed <= 2
      ? { label: 'Weak', color: '#ef4444', textClass: 'text-rose-500' }
      : passed === 3
      ? { label: 'Fair', color: '#f59e0b', textClass: 'text-amber-500' }
      : passed === 4
      ? { label: 'Good', color: '#3b82f6', textClass: 'text-blue-500' }
      : { label: 'Strong', color: '#10b981', textClass: 'text-emerald-500' };

  return { checks, passed, meta };
}

export function PasswordStrengthMeter({ password }) {
  if (!password) return null;
  const { checks, passed, meta } = getPasswordStrength(password);

  return (
    <div className="pt-1.5 space-y-1.5">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-1 flex-1 rounded-full transition-colors duration-300 bg-slate-200 dark:bg-slate-800"
            style={idx < passed ? { backgroundColor: meta.color } : undefined}
          />
        ))}
      </div>
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className={`text-[11.5px] font-bold ${meta.textClass}`}>
          Strength: {meta.label}
        </span>
        <div className="flex items-center gap-2.5 flex-wrap">
          {checks.map((item) => (
            <span
              key={item.label}
              className={`text-[11px] font-semibold ${
                item.ok
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {item.ok ? '✓' : '○'} {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function BrandMark() {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate('/')}
      className="inline-flex items-center gap-2.5 text-left group"
    >
      <JobmoraLogo
        size={36}
        className="shadow-[0_8px_18px_-4px_rgba(79,70,229,0.48)] rounded-xl group-hover:scale-105 transition-transform"
      />
      <span className="jm-font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Job<span className="text-indigo-600 dark:text-indigo-400">mora</span>
      </span>
    </button>
  );
}

function CareerKineticMosaic() {
  return (
    <div className="relative mx-auto w-full max-w-[490px] py-3 flex items-center justify-center">
      {/* Ambient Breathing Halo Rings */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full border border-white/80 dark:border-indigo-500/20 bg-white/30 dark:bg-indigo-500/5 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="jm-spin-slow absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[275px] h-[275px] rounded-full border border-dashed border-indigo-400/35 pointer-events-none"
      />

      {/* 4 Career Glass Bento Tiles */}
      <div className="relative z-10 w-full grid grid-cols-2 gap-4 px-1">
        {/* Tile 1: 94% Skill Match Ring */}
        <div
          className="jm-float-chip rounded-[22px] bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-white/95 dark:border-slate-800 p-4 shadow-[0_20px_44px_-18px_rgba(37,99,235,0.22)]"
          style={{ animationDelay: '0s' }}
        >
          <div className="flex items-center justify-between mb-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/70 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/80 text-[10.5px] font-bold text-blue-600 dark:text-blue-300">
              Smart Fit
            </span>
          </div>

          <div className="flex items-center gap-3 py-1">
            <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  strokeWidth="4.5"
                  className="stroke-slate-200 dark:stroke-slate-800"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  stroke="#2563EB"
                  strokeDasharray="119.4"
                  strokeDashoffset="9.5"
                />
              </svg>
              <span className="absolute text-xs font-extrabold text-slate-900 dark:text-white">
                92%
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Java + React</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">6/6 core skills</p>
            </div>
          </div>

          <p className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            Instant Skill Matching
          </p>
        </div>

        {/* Tile 2: Transparent LPA Compensation Trend */}
        <div
          className="jm-float-chip rounded-[22px] bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-white/95 dark:border-slate-800 p-4 shadow-[0_20px_44px_-18px_rgba(124,58,237,0.22)]"
          style={{ animationDelay: '0.8s' }}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/70 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-300">
              ₹18–28 LPA
            </span>
          </div>

          <svg width="100%" height="56" viewBox="0 0 180 56" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="jmAuthArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M6 46 C36 42, 56 26, 86 28 C116 30, 136 12, 174 8 L174 54 L6 54 Z"
              fill="url(#jmAuthArea)"
            />
            <path
              d="M6 46 C36 42, 56 26, 86 28 C116 30, 136 12, 174 8"
              stroke="#7C3AED"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <circle r="4" fill="#EC4899">
              <animateMotion
                dur="3.2s"
                repeatCount="indefinite"
                path="M6,46 C36,42 56,26 86,28 C116,30 136,12 174,8"
              />
            </circle>
          </svg>

          <p className="mt-1 text-xs font-bold text-slate-800 dark:text-slate-200 text-right">
            Transparent Salaries
          </p>
        </div>

        {/* Tile 3: Live Shortlist & Bell Alerts */}
        <div
          className="jm-float-chip rounded-[22px] bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-white/95 dark:border-slate-800 p-4 shadow-[0_20px_44px_-18px_rgba(219,39,119,0.2)]"
          style={{ animationDelay: '1.5s' }}
        >
          <div className="flex items-center justify-between mb-2.5">
            <div className="w-8 h-8 rounded-xl bg-pink-50 dark:bg-pink-950/70 flex items-center justify-center">
              <BellRing className="w-4 h-4 text-pink-600 dark:text-pink-400" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-pink-50 dark:bg-pink-950/80 text-[10.5px] font-bold text-pink-600 dark:text-pink-300">
              Live Sync
            </span>
          </div>

          <div className="space-y-1.5 py-0.5">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 text-[11px]">
              <span className="font-semibold text-slate-700 dark:text-slate-200">Shortlisted</span>
              <span className="w-2 h-2 rounded-full bg-amber-400" />
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/40 text-[11px]">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">Offer Sent</span>
              <span className="jm-pulse-dot w-2 h-2 rounded-full bg-emerald-500" />
            </div>
          </div>

          <p className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            Zero-Ghosting Alerts
          </p>
        </div>

        {/* Tile 4: Verified Employers & RBAC */}
        <div
          className="jm-float-chip rounded-[22px] bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-white/95 dark:border-slate-800 p-4 shadow-[0_20px_44px_-18px_rgba(5,150,105,0.22)]"
          style={{ animationDelay: '2.1s' }}
        >
          <div className="flex items-center justify-between mb-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/80 text-[10.5px] font-bold text-emerald-600 dark:text-emerald-300">
              Verified
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 flex items-center gap-2.5 my-1">
            <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="h-2 w-20 rounded-full bg-emerald-300 dark:bg-emerald-700" />
              <div className="h-1.5 w-24 rounded-full bg-emerald-200 dark:bg-emerald-800" />
            </div>
          </div>

          <p className="mt-2 text-xs font-bold text-slate-800 dark:text-slate-200 text-right">
            Direct Hiring Teams
          </p>
        </div>
      </div>

      {/* Center Floating Medallion */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 rounded-2xl shadow-[0_14px_30px_-8px_rgba(79,70,229,0.55),0_0_0_5px_rgba(255,255,255,0.9)] dark:shadow-[0_14px_30px_-8px_rgba(79,70,229,0.6),0_0_0_5px_rgba(15,23,42,0.9)]">
        <JobmoraLogo size={50} className="rounded-2xl" />
      </div>
    </div>
  );
}

export default function AuthSplitShell({
  badgeText,
  headlineStart,
  headlineAccent,
  subtitle,
  pills = ['100% Salary Clarity', 'Skill-Match Scoring', 'Instant Status Alerts'],
  children,
}) {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen w-full flex bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* LEFT 50% — Luminous Pastel / Dark Glass Showcase */}
      <div className="hidden lg:flex lg:w-1/2 min-h-screen relative flex-col justify-between px-10 xl:px-14 py-8 border-r border-slate-200/80 dark:border-slate-800 jm-hero-band overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(99, 102, 241, 0.09) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between">
          <BrandMark />
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-white/90 dark:border-slate-700 hover:text-indigo-600 dark:hover:text-indigo-400 shadow-sm transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </button>
        </div>

        {/* Center Mosaic + Copy */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-7 py-6">
          <CareerKineticMosaic />

          <div className="text-center max-w-md mx-auto">
            <h2 className="jm-font-display text-2xl xl:text-[1.85rem] font-bold leading-tight tracking-[-0.025em] text-slate-900 dark:text-white">
              {headlineStart}{' '}
              <span className="jm-gradient-text font-extrabold">{headlineAccent}</span>
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {subtitle}
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {pills.map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 dark:bg-slate-900/85 border border-white dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-sm"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Footnote */}
        <div className="relative z-10 text-center text-xs text-slate-500 dark:text-slate-400">
          Trusted by fast-growing engineering &amp; product teams across India
        </div>
      </div>

      {/* RIGHT 50% — Crisp Form Surface with Gradient-Bordered Card */}
      <div className="w-full lg:w-1/2 min-h-screen relative flex flex-col justify-between px-4 sm:px-8 lg:px-10 xl:px-14 py-6">
        {/* Mobile Ambient Backdrop */}
        <div className="lg:hidden fixed inset-0 -z-10 jm-hero-band" />

        {/* Top Controls (Mobile Brand + Back + Theme Toggle) */}
        <div className="flex items-center justify-between lg:justify-end gap-2">
          <div className="lg:hidden">
            <BrandMark />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/85 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Centered 510px Gradient-Bordered Auth Card */}
        <div className="flex-1 flex items-center justify-center py-6">
          <div className="w-full max-w-[510px]">
            <div className="p-[1.5px] rounded-[26px] bg-gradient-to-br from-blue-200 via-violet-200 to-pink-200 dark:from-indigo-500/40 dark:via-violet-500/35 dark:to-pink-500/35 shadow-[0_24px_60px_-20px_rgba(79,70,229,0.2),0_6px_20px_-6px_rgba(15,23,42,0.06)]">
              <div className="bg-white dark:bg-slate-900 rounded-[24.5px] px-6 py-7 sm:px-10 sm:py-9">
                {badgeText && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200/70 dark:border-indigo-800/70 mb-3.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                    <span className="text-[11.5px] font-bold text-indigo-700 dark:text-indigo-300">
                      {badgeText}
                    </span>
                  </div>
                )}
                {children}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} Jobmora Career Platform · Protected by BCrypt &amp; Stateless JWT
        </p>
      </div>
    </div>
  );
}
