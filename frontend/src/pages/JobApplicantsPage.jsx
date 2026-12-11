import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileText,
  Kanban,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { chatApi, jobApi, recruiterApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Badge, { getStatusBadgeVariant } from '../components/Badge';
import { JobCardSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import {
  extractResumeDisplayName,
  formatRelativeTime,
  parseSkillsList,
  resolveResumeUrl,
} from '../utils/formatters';

const STATUS_OPTIONS = [
  { value: 'APPLIED', label: 'Applied (Pending)' },
  { value: 'VIEWED', label: 'Viewed Resume' },
  { value: 'SHORTLISTED', label: 'Shortlist Candidate' },
  { value: 'INTERVIEW', label: 'Interview Stage' },
  { value: 'HIRED', label: 'Hire Candidate' },
  { value: 'REJECTED', label: 'Reject Candidate' },
];

export default function JobApplicantsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [verifiedSkillFilter, setVerifiedSkillFilter] = useState('ALL');

  // Video & Live Interview Modals
  const [videoModalApp, setVideoModalApp] = useState(null);
  const [videoQuestionsText, setVideoQuestionsText] = useState(
    'Tell us about a production system you built recently.\nHow do you debug latency or database bottlenecks?\nWhy are you excited about joining our engineering team?'
  );
  const [videoDeadline, setVideoDeadline] = useState('');
  const [sendingVideo, setSendingVideo] = useState(false);

  const [liveModalApp, setLiveModalApp] = useState(null);
  const [liveDateTime, setLiveDateTime] = useState('');
  const [schedulingLive, setSchedulingLive] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadApplicants() {
      try {
        setLoading(true);
        const [jobDetail, list] = await Promise.all([
          jobApi.getJobById(id),
          recruiterApi.getJobApplicants(id),
        ]);
        if (!active) return;
        setJob(jobDetail);
        const arr = Array.isArray(list) ? list : [];
        setApplicants(arr);
        if (arr.length > 0) setExpandedId(arr[0].id);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Failed to load applicants'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadApplicants();
    return () => {
      active = false;
    };
  }, [id]);

  // Distinct skills in which any applicant holds a Verified Badge
  const availableVerifiedSkills = useMemo(() => {
    const set = new Set();
    applicants.forEach((app) => {
      (app.verifiedBadges || []).forEach((b) => {
        if (b.skill) set.add(b.skill);
      });
    });
    return Array.from(set);
  }, [applicants]);

  const handleStatusChange = async (applicationId, newStatus) => {
    try {
      setUpdatingId(applicationId);
      const updated = await recruiterApi.updateApplicationStatus(applicationId, newStatus);
      setApplicants((prev) =>
        prev.map((app) => (app.id === applicationId ? updated : app))
      );
      toast.success(`Status updated to ${newStatus} (applicant notified)`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update status'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStartChat = async (app) => {
    if (!chatApi?.startConversation) {
      navigate('/chat');
      return;
    }
    try {
      const convo = await chatApi.startConversation({
        seekerId: app.applicantId,
        jobId: app.jobId,
      });
      navigate('/chat', { state: { activeConversationId: convo.id } });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not open chat conversation'));
    }
  };

  const handleSendVideoInvite = async (e) => {
    e.preventDefault();
    if (!videoModalApp) return;
    const lines = videoQuestionsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      toast.error('Enter at least one question');
      return;
    }
    try {
      setSendingVideo(true);
      await recruiterApi.inviteVideoInterview(videoModalApp.id, {
        questions: lines,
        deadline: videoDeadline ? `${videoDeadline}T23:59:00` : null,
      });
      toast.success(`Video interview invitation sent to ${videoModalApp.applicantName}!`);
      setVideoModalApp(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not send video interview invite'));
    } finally {
      setSendingVideo(false);
    }
  };

  const handleScheduleLive = async (e) => {
    e.preventDefault();
    if (!liveModalApp || !liveDateTime) {
      toast.error('Select a date and time slot');
      return;
    }
    try {
      setSchedulingLive(true);
      const created = await recruiterApi.scheduleLiveInterview(liveModalApp.id, {
        scheduledAt: liveDateTime.length === 16 ? `${liveDateTime}:00` : liveDateTime,
      });
      toast.success(`Live WebRTC room (${created.roomCode}) scheduled!`);
      setLiveModalApp(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not schedule live interview'));
    } finally {
      setSchedulingLive(false);
    }
  };

  const filtered = applicants.filter((item) => {
    if (filterStatus !== 'ALL' && item.status !== filterStatus) return false;
    if (verifiedSkillFilter !== 'ALL') {
      const hasBadge = (item.verifiedBadges || []).some(
        (b) => b.skill?.toLowerCase() === verifiedSkillFilter.toLowerCase()
      );
      if (!hasBadge) return false;
    }
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/recruiter"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Recruiter Dashboard
        </Link>

        <Link to={`/recruiter/jobs/${id}/board`}>
          <Button variant="secondary" size="sm" icon={Kanban}>
            Switch to Kanban Board View
          </Button>
        </Link>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Applicant Pipeline
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            {job?.title || 'Job Applicants'}
          </h1>
          {job && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {job.location} • {applicants.length} total{' '}
              {applicants.length === 1 ? 'application' : 'applications'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Recruiter Filter: Verified in: <skill> */}
          <select
            value={verifiedSkillFilter}
            onChange={(e) => setVerifiedSkillFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 px-3 py-1.5 focus:outline-none"
          >
            <option value="ALL">Verified in: Any Skill</option>
            {availableVerifiedSkills.map((sk) => (
              <option key={sk} value={sk}>
                Verified in: {sk}
              </option>
            ))}
          </select>

          {['ALL', 'APPLIED', 'VIEWED', 'SHORTLISTED', 'INTERVIEW', 'HIRED', 'REJECTED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filterStatus === st
                  ? 'bg-brand-gradient text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st === 'ALL' ? `All (${applicants.length})` : st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <JobCardSkeleton />
          <JobCardSkeleton />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={
            applicants.length === 0
              ? 'No applications received yet'
              : 'No candidates match the selected stage or badge filter'
          }
          description="Candidates who apply to this role will appear here with their verified skill badges, match score, and resume."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const isExpanded = expandedId === app.id;
            const candidateSkills = parseSkillsList(app.applicantSkills);

            return (
              <Card key={app.id} className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-brand-gradient text-white font-bold text-lg flex items-center justify-center shrink-0">
                      {app.applicantName?.charAt(0)?.toUpperCase() || 'C'}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {app.applicantName}
                        </h3>
                        <Badge variant={getStatusBadgeVariant(app.status)}>{app.status}</Badge>
                        {typeof app.matchPercent === 'number' && (
                          <Badge variant="indigo">
                            <Sparkles className="w-3 h-3" />
                            {app.matchPercent}% Match
                          </Badge>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                        {app.applicantHeadline || 'Candidate on Jobmora'}
                      </p>

                      {/* Verified Skill Badges on Applicant Card */}
                      {app.verifiedBadges?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {app.verifiedBadges.map((b) => {
                            const grad =
                              b.level === 'ADVANCED'
                                ? 'from-amber-400 via-yellow-500 to-orange-500'
                                : b.level === 'INTERMEDIATE'
                                ? 'from-slate-400 via-indigo-500 to-blue-600'
                                : 'from-amber-600 via-orange-600 to-rose-600';
                            return (
                              <span
                                key={b.id}
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white bg-gradient-to-r ${grad} shadow-sm`}
                              >
                                <ShieldCheck className="w-3 h-3" />
                                {b.skill} ({b.tierLabel})
                              </span>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5" />
                          {app.applicantEmail}
                        </span>
                        {app.applicantLocation && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {app.applicantLocation}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Applied {formatRelativeTime(app.appliedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleStartChat(app)}
                      title="Chat with candidate"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/80 dark:text-indigo-300 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Chat
                    </button>

                    <select
                      value={app.status}
                      disabled={updatingId === app.id}
                      onChange={(e) => handleStatusChange(app.id, e.target.value)}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : app.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    >
                      Details
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable Details Drawer */}
                {isExpanded && (
                  <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                        {app.applicantPhone && (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-indigo-500" />
                            {app.applicantPhone}
                          </span>
                        )}
                        {app.resumeUrl ? (
                          <a
                            href={resolveResumeUrl(app.resumeUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200/70 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-100 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            {extractResumeDisplayName(app.resumeUrl, app.resumeFileName)}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-slate-400">No resume file uploaded</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Video}
                          onClick={() => setVideoModalApp(app)}
                        >
                          Invite Video Screen
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={Calendar}
                          onClick={() => setLiveModalApp(app)}
                        >
                          Schedule Live Call
                        </Button>
                      </div>
                    </div>

                    {candidateSkills.length > 0 && (
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                          Candidate Skills
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {candidateSkills.map((sk) => (
                            <span
                              key={sk}
                              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        Cover Letter
                      </p>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                        {app.coverLetter || 'No cover letter provided.'}
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Invite Recorded Video Interview Modal */}
      <Modal
        isOpen={Boolean(videoModalApp)}
        onClose={() => setVideoModalApp(null)}
        title={`Invite ${videoModalApp?.applicantName || 'Candidate'} to Recorded Video Interview`}
      >
        <form onSubmit={handleSendVideoInvite} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Questions (One per line)
            </label>
            <textarea
              rows={4}
              value={videoQuestionsText}
              onChange={(e) => setVideoQuestionsText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Submission Deadline (Optional)
            </label>
            <input
              type="date"
              value={videoDeadline}
              onChange={(e) => setVideoDeadline(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setVideoModalApp(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={sendingVideo}>
              Send Video Invite
            </Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Live WebRTC Interview Modal */}
      <Modal
        isOpen={Boolean(liveModalApp)}
        onClose={() => setLiveModalApp(null)}
        title={`Schedule Live WebRTC Call with ${liveModalApp?.applicantName || 'Candidate'}`}
      >
        <form onSubmit={handleScheduleLive} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Date &amp; Time Slot
            </label>
            <input
              type="datetime-local"
              required
              value={liveDateTime}
              onChange={(e) => setLiveDateTime(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm px-3 py-2.5"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setLiveModalApp(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={schedulingLive}>
              Schedule &amp; Notify Candidate
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
