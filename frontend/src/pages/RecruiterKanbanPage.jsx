import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckSquare,
  ExternalLink,
  FileText,
  List,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { analyticsApi, chatApi, jobApi, recruiterApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge, { getStatusBadgeVariant } from '../components/Badge';
import Modal from '../components/Modal';
import { Skeleton } from '../components/Skeleton';
import {
  extractResumeDisplayName,
  formatRelativeTime,
  parseSkillsList,
  resolveResumeUrl,
} from '../utils/formatters';

const KANBAN_COLUMNS = [
  { id: 'APPLIED', title: 'Applied', accent: 'border-t-sky-500' },
  { id: 'VIEWED', title: 'Viewed', accent: 'border-t-indigo-500' },
  { id: 'SHORTLISTED', title: 'Shortlisted', accent: 'border-t-amber-500' },
  { id: 'INTERVIEW', title: 'Interview', accent: 'border-t-violet-500' },
  { id: 'HIRED', title: 'Hired', accent: 'border-t-emerald-500' },
  { id: 'REJECTED', title: 'Rejected', accent: 'border-t-rose-500' },
];

export default function RecruiterKanbanPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Bulk Selection
  const [skillQuery, setSkillQuery] = useState('');
  const [minMatch, setMinMatch] = useState(0);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);

  // Candidate Detail Side Drawer + Assessment Screening Snapshot
  const [drawerApp, setDrawerApp] = useState(null);
  const [screeningInfo, setScreeningInfo] = useState(null);

  // Video & Live Interview Modals from Drawer
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [videoQuestions, setVideoQuestions] = useState(
    'Walk us through a challenging feature you built.\nHow do you test and monitor your code in production?'
  );
  const [liveModalOpen, setLiveModalOpen] = useState(false);
  const [liveDateTime, setLiveDateTime] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadBoard() {
      try {
        setLoading(true);
        const [jobDetail, list] = await Promise.all([
          jobApi.getJobById(id),
          recruiterApi.getJobApplicants(id),
        ]);
        if (!active) return;
        setJob(jobDetail);
        setApplicants(Array.isArray(list) ? list : []);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Failed to load Kanban board'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBoard();
    return () => {
      active = false;
    };
  }, [id]);

  // Fetch candidate's test/mock scores whenever the side drawer opens
  useEffect(() => {
    if (!drawerApp) {
      setScreeningInfo(null);
      return;
    }
    let active = true;
    analyticsApi
      .getCandidateScreening(drawerApp.applicantId)
      .then((res) => {
        if (active) setScreeningInfo(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [drawerApp]);

  const filteredApplicants = useMemo(() => {
    const q = skillQuery.trim().toLowerCase();
    return applicants.filter((app) => {
      if ((app.matchPercent ?? 0) < minMatch) return false;
      if (verifiedOnly && (!app.verifiedBadges || app.verifiedBadges.length === 0)) {
        return false;
      }
      if (q) {
        const hay = `${app.applicantSkills || ''} ${app.applicantName || ''} ${
          app.applicantHeadline || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applicants, minMatch, skillQuery, verifiedOnly]);

  const onDragEnd = async (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;

    const appId = Number(draggableId);
    const newStatus = destination.droppableId;
    const previousList = applicants;

    // Optimistic UI move
    setApplicants((prev) =>
      prev.map((app) => (app.id === appId ? { ...app, status: newStatus } : app))
    );
    if (drawerApp?.id === appId) {
      setDrawerApp((prev) => (prev ? { ...prev, status: newStatus } : null));
    }

    try {
      const updated = await recruiterApi.updateApplicationStatus(appId, newStatus);
      setApplicants((prev) => prev.map((app) => (app.id === appId ? updated : app)));
      toast.success(`Moved to ${newStatus} (candidate notified)`);
    } catch (err) {
      // Rollback on failure
      setApplicants(previousList);
      toast.error(extractErrorMessage(err, 'Could not move card — rolled back'));
    }
  };

  const toggleSelect = (appId, e) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(appId) ? prev.filter((item) => item !== appId) : [...prev, appId]
    );
  };

  const handleBulkStatus = async (targetStatus) => {
    if (selectedIds.length === 0) return;
    const previousList = applicants;
    setApplicants((prev) =>
      prev.map((app) => (selectedIds.includes(app.id) ? { ...app, status: targetStatus } : app))
    );
    try {
      setBulkUpdating(true);
      await Promise.all(
        selectedIds.map((appId) => recruiterApi.updateApplicationStatus(appId, targetStatus))
      );
      toast.success(`Updated ${selectedIds.length} candidates to ${targetStatus}`);
      setSelectedIds([]);
    } catch (err) {
      setApplicants(previousList);
      toast.error(extractErrorMessage(err, 'Bulk update failed — rolled back'));
    } finally {
      setBulkUpdating(false);
    }
  };

  const handleOpenChat = async (app) => {
    try {
      const convo = await chatApi.startConversation({
        seekerId: app.applicantId,
        jobId: app.jobId,
      });
      navigate('/chat', { state: { activeConversationId: convo.id } });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not start chat'));
    }
  };

  const handleInviteVideo = async (e) => {
    e.preventDefault();
    if (!drawerApp) return;
    const questions = videoQuestions
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (questions.length === 0) return;
    try {
      setActionLoading(true);
      await recruiterApi.inviteVideoInterview(drawerApp.id, { questions });
      toast.success('Video interview invite sent!');
      setVideoModalOpen(false);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not send video invite'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleScheduleLive = async (e) => {
    e.preventDefault();
    if (!drawerApp || !liveDateTime) return;
    try {
      setActionLoading(true);
      const live = await recruiterApi.scheduleLiveInterview(drawerApp.id, {
        scheduledAt: liveDateTime.length === 16 ? `${liveDateTime}:00` : liveDateTime,
      });
      toast.success(`Live interview scheduled (Room: ${live.roomCode})`);
      setLiveModalOpen(false);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not schedule live call'));
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/recruiter"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Recruiter Dashboard
        </Link>

        <Link to={`/recruiter/jobs/${id}/applicants`}>
          <Button variant="outline" size="sm" icon={List}>
            Switch to List View
          </Button>
        </Link>
      </div>

      {/* Title + Filter Controls */}
      <Card className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Interactive ATS Kanban Pipeline
          </p>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {job?.title || 'Hiring Pipeline'} ({filteredApplicants.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={skillQuery}
            onChange={(e) => setSkillQuery(e.target.value)}
            placeholder="Filter by skill or name..."
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
          />

          <select
            value={minMatch}
            onChange={(e) => setMinMatch(Number(e.target.value))}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold px-3 py-2"
          >
            <option value={0}>Min Match: Any (0%+)</option>
            <option value={50}>Min Match: 50%+</option>
            <option value={75}>Min Match: 75%+</option>
          </select>

          <button
            type="button"
            onClick={() => setVerifiedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
              verifiedOnly
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Verified Badge Only
          </button>
        </div>
      </Card>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <Card className="p-3.5 px-5 flex flex-wrap items-center justify-between gap-3 border-indigo-300 dark:border-indigo-800">
          <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1.5">
            <CheckSquare className="w-4 h-4" />
            {selectedIds.length} candidate(s) selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              loading={bulkUpdating}
              onClick={() => handleBulkStatus('SHORTLISTED')}
            >
              Bulk Shortlist
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={bulkUpdating}
              onClick={() => handleBulkStatus('REJECTED')}
            >
              Bulk Reject
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        </Card>
      )}

      {/* 6-Column Kanban Board */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {KANBAN_COLUMNS.map((col) => (
            <Skeleton key={col.id} className="h-[480px] w-full" />
          ))}
        </div>
      ) : (
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 items-start overflow-x-auto pb-4">
            {KANBAN_COLUMNS.map((col) => {
              const colCards = filteredApplicants.filter((a) => a.status === col.id);
              return (
                <div
                  key={col.id}
                  className={`jm-glass-card rounded-2xl border-t-4 ${col.accent} p-3 flex flex-col min-h-[480px]`}
                >
                  <div className="flex items-center justify-between px-1 pb-3 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      {col.title}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {colCards.length}
                    </span>
                  </div>

                  <Droppable droppableId={col.id}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`flex-1 space-y-2.5 rounded-xl p-1 transition-colors ${
                          snapshot.isDraggingOver
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                            : ''
                        }`}
                      >
                        {colCards.map((app, index) => (
                          <Draggable
                            key={String(app.id)}
                            draggableId={String(app.id)}
                            index={index}
                          >
                            {(dragProvided, dragSnapshot) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                onClick={() => setDrawerApp(app)}
                                className={`p-3.5 rounded-xl bg-white dark:bg-slate-900 border transition-shadow cursor-pointer space-y-2.5 ${
                                  dragSnapshot.isDragging
                                    ? 'shadow-xl border-indigo-500 ring-2 ring-indigo-500/25'
                                    : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-400'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <div className="w-8 h-8 rounded-xl bg-brand-gradient text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                                      {app.applicantName?.charAt(0)?.toUpperCase() || 'C'}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                        {app.applicantName}
                                      </p>
                                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                        {app.applicantHeadline || 'Candidate'}
                                      </p>
                                    </div>
                                  </div>

                                  <input
                                    type="checkbox"
                                    checked={selectedIds.includes(app.id)}
                                    onChange={() => {}}
                                    onClick={(e) => toggleSelect(app.id, e)}
                                    className="rounded border-slate-300 text-indigo-600 cursor-pointer mt-1"
                                  />
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  {typeof app.matchPercent === 'number' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-extrabold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                      <Sparkles className="w-2.5 h-2.5" />
                                      {app.matchPercent}%
                                    </span>
                                  )}

                                  {(app.verifiedBadges || []).slice(0, 2).map((b) => (
                                    <span
                                      key={b.id}
                                      className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800"
                                    >
                                      <ShieldCheck className="w-2.5 h-2.5" />
                                      {b.skill}
                                    </span>
                                  ))}
                                </div>

                                <p className="text-[10.5px] text-slate-400">
                                  Applied {formatRelativeTime(app.appliedAt)}
                                </p>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              );
            })}
          </div>
        </DragDropContext>
      )}

      {/* Candidate Inspection Side Drawer */}
      {drawerApp && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm">
          <div className="w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-6 overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-brand-gradient text-white font-extrabold text-lg flex items-center justify-center">
                  {drawerApp.applicantName?.charAt(0)?.toUpperCase() || 'C'}
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {drawerApp.applicantName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {drawerApp.applicantHeadline || drawerApp.applicantEmail}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDrawerApp(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={getStatusBadgeVariant(drawerApp.status)}>{drawerApp.status}</Badge>
              {typeof drawerApp.matchPercent === 'number' && (
                <Badge variant="indigo">{drawerApp.matchPercent}% Skill Match</Badge>
              )}
            </div>

            {/* Action Buttons: Chat / Video Invite / Live Interview */}
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="primary"
                size="sm"
                icon={MessageSquare}
                onClick={() => handleOpenChat(drawerApp)}
              >
                Chat
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Video}
                onClick={() => setVideoModalOpen(true)}
              >
                Video Invite
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Calendar}
                onClick={() => setLiveModalOpen(true)}
              >
                Live Call
              </Button>
            </div>

            {/* Assessment & Verified Badges Summary */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                Assessment &amp; Verification Snapshot
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                  <p className="text-slate-500">Best Skill Test Score</p>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {screeningInfo?.bestSkillTestScore != null
                      ? `${screeningInfo.bestSkillTestScore}%`
                      : 'Not taken'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                  <p className="text-slate-500">Mock Readiness</p>
                  <p className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {screeningInfo?.bestMockInterviewScore != null
                      ? `${screeningInfo.bestMockInterviewScore}%`
                      : 'Private'}
                  </p>
                </div>
              </div>

              {drawerApp.verifiedBadges?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {drawerApp.verifiedBadges.map((b) => (
                    <Badge key={b.id} variant="emerald">
                      <ShieldCheck className="w-3 h-3" />
                      {b.skill} • {b.tierLabel} ({b.scorePercent}%)
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Resume Document */}
            {drawerApp.resumeUrl && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Resume Document
                </p>
                <a
                  href={resolveResumeUrl(drawerApp.resumeUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 text-xs font-bold text-indigo-700 dark:text-indigo-300"
                >
                  <FileText className="w-4 h-4" />
                  {extractResumeDisplayName(drawerApp.resumeUrl, drawerApp.resumeFileName)}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {/* Skills */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Profile Skills
              </p>
              <div className="flex flex-wrap gap-1.5">
                {parseSkillsList(drawerApp.applicantSkills).map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>

            {/* Cover Letter */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Cover Letter
              </p>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {drawerApp.coverLetter || 'No cover letter provided.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drawer Video Invite Modal */}
      <Modal
        isOpen={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
        title={`Invite ${drawerApp?.applicantName || 'Candidate'} to Video Interview`}
      >
        <form onSubmit={handleInviteVideo} className="space-y-4">
          <textarea
            rows={4}
            value={videoQuestions}
            onChange={(e) => setVideoQuestions(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm p-3"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setVideoModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={actionLoading}>
              Send Invite
            </Button>
          </div>
        </form>
      </Modal>

      {/* Drawer Schedule Live WebRTC Modal */}
      <Modal
        isOpen={liveModalOpen}
        onClose={() => setLiveModalOpen(false)}
        title={`Schedule Live WebRTC Call with ${drawerApp?.applicantName || 'Candidate'}`}
      >
        <form onSubmit={handleScheduleLive} className="space-y-4">
          <input
            type="datetime-local"
            required
            value={liveDateTime}
            onChange={(e) => setLiveDateTime(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm px-3 py-2.5"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setLiveModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={actionLoading}>
              Schedule Call
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
