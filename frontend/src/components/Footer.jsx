import { Link } from 'react-router-dom';
import JobmoraLogo from './JobmoraLogo';

export default function Footer() {
  return (
    <footer
      className="bg-white dark:bg-slate-950 pt-14 pb-10 px-4 sm:px-6 lg:px-8"
      style={{
        borderTop: '2px solid transparent',
        borderImage: 'linear-gradient(90deg, #bfdbfe, #ddd6fe, #fbcfe8, #a7f3d0) 1',
      }}
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-slate-200/80 dark:border-slate-800">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <JobmoraLogo size={32} className="rounded-xl shadow-sm" />
              <span className="jm-font-display text-xl font-extrabold text-slate-900 dark:text-white">
                Job<span className="text-indigo-600 dark:text-indigo-400">mora</span>
              </span>
            </Link>

            <p className="text-[13.8px] text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs">
              Unified career discovery, skill-match scoring, and applicant tracking workspace for
              modern technology teams.
            </p>

            <p className="jm-font-mono pt-2 text-[11px] tracking-[0.18em] uppercase text-slate-400">
              Discovery · Matching · Hiring
            </p>
          </div>

          <div>
            <h4 className="text-[13.5px] font-semibold text-slate-900 dark:text-white mb-3.5">
              Candidates
            </h4>
            <ul className="space-y-2.5 text-[13.5px] text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/jobs" className="hover:text-slate-900 dark:hover:text-white">
                  Browse All Jobs
                </Link>
              </li>
              <li>
                <Link
                  to="/jobs?jobType=REMOTE"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Remote Openings
                </Link>
              </li>
              <li>
                <Link to="/recommended" className="hover:text-slate-900 dark:hover:text-white">
                  Skill-Matched Roles
                </Link>
              </li>
              <li>
                <Link to="/applications" className="hover:text-slate-900 dark:hover:text-white">
                  Application Timeline
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[13.5px] font-semibold text-slate-900 dark:text-white mb-3.5">
              Employers
            </h4>
            <ul className="space-y-2.5 text-[13.5px] text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/recruiter" className="hover:text-slate-900 dark:hover:text-white">
                  Recruiter Dashboard
                </Link>
              </li>
              <li>
                <Link
                  to="/recruiter/jobs/new"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Publish a Job Opening
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-slate-900 dark:hover:text-white">
                  Admin Governance
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[13.5px] font-semibold text-slate-900 dark:text-white mb-3.5">
              Workspace
            </h4>
            <ul className="space-y-2.5 text-[13.5px] text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">
                  Sign in (Demo Ready)
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-slate-900 dark:hover:text-white">
                  Create Free Account
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-slate-900 dark:hover:text-white">
                  Skill &amp; Resume Profile
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} Jobmora. All rights reserved.</p>
          <p>Unified career discovery &amp; engineering hiring workspace</p>
        </div>
      </div>
    </footer>
  );
}
