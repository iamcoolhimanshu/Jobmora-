import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  IndianRupee,
  MapPin,
  Send,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { jobApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Badge, { getJobTypeBadgeVariant } from '../components/Badge';
import Button from '../components/Button';
import JobCard from '../components/JobCard';
import ResumeUploadBox from '../components/ResumeUploadBox';
import { Skeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import {
  formatExperience,
  formatJobType,
  formatRelativeTime,
  formatSalary,
  parseSkillsList,
} from '../utils/formatters';

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, role, isAuthenticated, updateUserState } = useAuth();

  const [job, setJob] = useState(null);
  const [matchInfo, setMatchInfo] = useState(null);
  const [similarJobs, setSimilarJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [coverLetter, setCoverLetter] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [applying, setApplying] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.resumeUrl) {
      setResumeUrl(user.resumeUrl);
      setResumeFileName(user.resumeFileName || '');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    async function loadJobDetails() {
      try {
        setLoading(true);
        setError('');
        const detail = await jobApi.getJobById(id);
        if (!active) return;
        setJob(detail);

        if (isAuthenticated && role === 'JOB_SEEKER') {
          jobApi
            .getJobMatch(id)
            .then((m) => {
              if (active) setMatchInfo(m);
            })
            .catch(() => {});
        } else {
          setMatchInfo(null);
        }

        // Fetch similar jobs using the first skill or jobType.
        const firstSkill = parseSkillsList(detail.skills)[0] || '';
        const relatedPage = await jobApi.searchJobs({
          keyword: firstSkill || undefined,
          page: 0,
          size: 4,
        });
        if (!active) return;
        const filtered = (relatedPage?.content || [])
          .filter((item) => item.id !== detail.id)
          .slice(0, 3);
        setSimilarJobs(filtered);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Job opening not found'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadJobDetails();
    return () => {
      active = false;
    };
  }, [id, isAuthenticated, role]);

  const validateApplyForm = () => {
    const nextErrors = {};
    if (!resumeUrl.trim()) {
      nextErrors.resumeUrl = 'Please upload your resume document (PDF, DOC, or DOCX) to apply';
    }
    if (coverLetter.trim().length > 3000) {
      nextErrors.coverLetter = 'Cover letter must be under 3000 characters';
    }
    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!validateApplyForm()) return;

    try {
      setApplying(true);
      await jobApi.applyToJob(job.id, {
        coverLetter: coverLetter.trim(),
        resumeUrl: resumeUrl.trim(),
        resumeFileName: resumeFileName.trim(),
      });
      setJob((prev) => ({
        ...prev,
        applied: true,
        applicationCount: (prev.applicationCount || 0) + 1,
      }));
      toast.success('Application submitted! The recruiter has been notified.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit application'));
    } finally {
      setApplying(false);
    }
  };

  const handleToggleSave = async () => {
    if (!isAuthenticated || role !== 'JOB_SEEKER') {
      toast.error('Log in as a Job Seeker to bookmark jobs');
      return;
    }
    try {
      setSaving(true);
      if (job.saved) {
        await jobApi.unsaveJob(job.id);
        toast.success('Removed from saved jobs');
      } else {
        await jobApi.saveJob(job.id);
        toast.success('Saved to your bookmarks');
      }
      setJob((prev) => ({ ...prev, saved: !prev.saved }));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <Skeleton className="h-6 w-32" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <Skeleton className="h-52 w-full" />
            <Skeleton className="h-80 w-full" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-72 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon={Briefcase}
          title="Job Posting Unavailable"
          description={error || 'This job may have been removed.'}
          actionLabel="Back to Jobs"
          onAction={() => navigate('/jobs')}
        />
      </div>
    );
  }

  const skills = parseSkillsList(job.skills);
  const companyName = job.company?.name || 'Hiring Company';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to job listings
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Main Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Company & Job Header */}
          <Card className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                {job.company?.logoUrl ? (
                  <img
                    src={job.company.logoUrl}
                    alt={companyName}
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-100 dark:border-slate-800 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-brand-gradient text-white font-extrabold text-2xl flex items-center justify-center shrink-0">
                    {companyName.charAt(0)}
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <Badge variant={getJobTypeBadgeVariant(job.jobType)}>
                      {formatJobType(job.jobType)}
                    </Badge>
                    {!job.active && <Badge variant="rose">Closed</Badge>}
                    {job.applied && (
                      <Badge variant="emerald">
                        <CheckCircle2 className="w-3 h-3" />
                        Applied
                      </Badge>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                    {job.title}
                  </h1>

                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {companyName}
                    </span>
                    {job.company?.website && (
                      <a
                        href={job.company.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Website
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {role === 'JOB_SEEKER' && (
                <Button
                  variant={job.saved ? 'secondary' : 'outline'}
                  size="sm"
                  loading={saving}
                  icon={job.saved ? BookmarkCheck : Bookmark}
                  onClick={handleToggleSave}
                >
                  {job.saved ? 'Saved' : 'Save Job'}
                </Button>
              )}
            </div>

            {/* Highlights Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <IndianRupee className="w-3.5 h-3.5 text-indigo-500" />
                  Compensation
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatSalary(job.salaryMin, job.salaryMax)}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-indigo-500" />
                  Experience
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatExperience(job.experienceMin, job.experienceMax)}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                  Location
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                  {job.location}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-indigo-500" />
                  Applicants
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {job.applicationCount} applied
                </p>
              </div>
            </div>

            {/* Required Skills */}
            {skills.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                  Required Skills
                </p>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Live Skill Match Ring + Missing Skill Chips for Job Seekers */}
            {role === 'JOB_SEEKER' && matchInfo && (
              <div className="mt-6 p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      strokeWidth="7"
                      className="stroke-slate-200 dark:stroke-slate-700"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      strokeWidth="7"
                      strokeLinecap="round"
                      stroke="currentColor"
                      strokeDasharray={2 * Math.PI * 32}
                      strokeDashoffset={
                        2 * Math.PI * 32 -
                        ((matchInfo.matchPercent || 0) / 100) * (2 * Math.PI * 32)
                      }
                      className={
                        matchInfo.matchPercent >= 75
                          ? 'text-emerald-500'
                          : matchInfo.matchPercent >= 50
                          ? 'text-indigo-500'
                          : 'text-amber-500'
                      }
                    />
                  </svg>
                  <span className="absolute text-sm font-extrabold text-slate-900 dark:text-white">
                    {matchInfo.matchPercent}%
                  </span>
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      Your Skill Match Breakdown
                    </p>
                    <Link
                      to="/skills"
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Verify Skills →
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(matchInfo.matchedSkills || []).map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {sk}
                      </span>
                    ))}
                    {(matchInfo.missingSkills || []).map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800"
                      >
                        <XCircle className="w-3 h-3" />
                        Missing: {sk}
                      </span>
                    ))}
                  </div>

                  {matchInfo.suggestion && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {matchInfo.suggestion}
                    </p>
                  )}
                </div>
              </div>
            )}
          </Card>

          {/* Role Description */}
          <Card className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                About the Role
              </h2>
              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                Posted {formatRelativeTime(job.createdAt)}
              </span>
            </div>

            <div className="text-sm sm:text-base text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {job.description}
            </div>
          </Card>

          {/* About Company */}
          {job.company?.about && (
            <Card className="p-6 sm:p-8 space-y-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-500" />
                About {companyName}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {job.company.about}
              </p>
            </Card>
          )}
        </div>

        {/* Right Sticky Apply Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <Card className="p-6 space-y-5">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Apply for this Position
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Send your profile directly to {job.postedByName || companyName}&apos;s hiring team.
              </p>
            </div>

            {!job.active ? (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-sm text-rose-700 dark:text-rose-300">
                This position is closed and no longer accepting new applications.
              </div>
            ) : !isAuthenticated ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Sign in with your Job Seeker account to submit an application or bookmark this role.
                </p>
                <Link to="/login" state={{ from: `/jobs/${job.id}` }} className="block">
                  <Button variant="primary" className="w-full">
                    Log in to Apply
                  </Button>
                </Link>
                <Link to="/register" className="block">
                  <Button variant="outline" className="w-full">
                    Create Candidate Account
                  </Button>
                </Link>
              </div>
            ) : role !== 'JOB_SEEKER' ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                You are signed in as <span className="font-bold">{role}</span>. Switch to a Job Seeker account to apply to openings.
              </div>
            ) : job.applied ? (
              <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <div>
                  <h4 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    Application Submitted
                  </h4>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                    Track real-time recruiter updates on your applications page.
                  </p>
                </div>
                <Link to="/applications" className="block pt-1">
                  <Button variant="outline" size="sm" className="w-full">
                    View My Applications
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleApply} className="space-y-4">
                <ResumeUploadBox
                  label="Resume Document"
                  required
                  compact
                  resumeUrl={resumeUrl}
                  resumeFileName={resumeFileName}
                  saveToProfile
                  error={formErrors.resumeUrl}
                  onUploaded={(uploaded) => {
                    setResumeUrl(uploaded.resumeUrl);
                    setResumeFileName(uploaded.resumeFileName);
                    setFormErrors((prev) => ({ ...prev, resumeUrl: '' }));
                    if (!user?.resumeUrl) {
                      updateUserState({
                        ...user,
                        resumeUrl: uploaded.resumeUrl,
                        resumeFileName: uploaded.resumeFileName,
                      });
                    }
                  }}
                />

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Cover Letter <span className="text-xs text-slate-400">(optional)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Highlight why your experience is a great match for this role..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 p-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                  />
                  {formErrors.coverLetter && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {formErrors.coverLetter}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  loading={applying}
                  icon={Send}
                  className="w-full"
                >
                  Submit Application
                </Button>
              </form>
            )}
          </Card>
        </aside>
      </div>

      {/* Similar Jobs Section */}
      {similarJobs.length > 0 && (
        <section className="mt-14">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mb-5">
            Similar Opportunities
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {similarJobs.map((item) => (
              <JobCard key={item.id} job={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
