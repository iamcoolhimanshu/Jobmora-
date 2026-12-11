import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Film,
  Play,
  Radio,
  Star,
  Video,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { liveInterviewApi, videoInterviewApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { JobCardSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { formatRelativeTime } from '../utils/formatters';

export default function VideoInterviewsPage() {
  const { role } = useAuth();
  const [recordedList, setRecordedList] = useState([]);
  const [liveList, setLiveList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadInterviews() {
      try {
        setLoading(true);
        const [vids, lives] = await Promise.all([
          videoInterviewApi.getMy(),
          liveInterviewApi.getMy(),
        ]);
        if (!active) return;
        setRecordedList(Array.isArray(vids) ? vids : []);
        setLiveList(Array.isArray(lives) ? lives : []);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Could not load video interviews'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInterviews();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Video &amp; Live Interviews
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {role === 'RECRUITER'
              ? 'Review recorded candidate video responses and join scheduled WebRTC live interview rooms.'
              : 'Record async video responses at your pace or join scheduled live video calls with recruiters.'}
          </p>
        </div>

        {role === 'JOB_SEEKER' && (
          <Link to="/interview/mock">
            <Button variant="outline" size="sm">
              Practice with AI Mock Coach →
            </Button>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="space-y-4">
          <JobCardSkeleton />
          <JobCardSkeleton />
        </div>
      ) : (
        <>
          {/* Scheduled Live WebRTC Interviews */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-rose-500" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Live WebRTC Interview Rooms ({liveList.length})
              </h2>
            </div>

            {liveList.length === 0 ? (
              <Card className="p-6 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                No live WebRTC interview rooms scheduled yet.
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {liveList.map((live) => (
                  <Card key={live.id} className="p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            live.status === 'LIVE'
                              ? 'emerald'
                              : live.status === 'ENDED'
                              ? 'slate'
                              : 'indigo'
                          }
                        >
                          {live.status}
                        </Badge>
                        <span className="text-xs font-mono text-slate-400">
                          Room: {live.roomCode}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {live.jobTitle} — {live.companyName}
                      </h3>

                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {role === 'RECRUITER'
                          ? `Candidate: ${live.candidateName} (${live.candidateEmail})`
                          : `Interviewer: ${live.recruiterName}`}
                      </p>

                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        Scheduled: {new Date(live.scheduledAt).toLocaleString()}
                      </p>
                    </div>

                    {live.status !== 'ENDED' ? (
                      <Link to={`/live/${live.roomCode}`}>
                        <Button variant="primary" size="sm" icon={Video} className="w-full">
                          Join Live Video Room
                        </Button>
                      </Link>
                    ) : (
                      <Button variant="outline" size="sm" disabled className="w-full">
                        Session Ended
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Recorded Async Video Interviews */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Recorded Video Interviews ({recordedList.length})
              </h2>
            </div>

            {recordedList.length === 0 ? (
              <EmptyState
                icon={Video}
                title="No recorded video interviews yet"
                description={
                  role === 'RECRUITER'
                    ? 'Open any job’s Applicants list or Kanban board to invite candidates to a recorded video interview.'
                    : 'When a recruiter invites you to an asynchronous video screen, it will appear right here.'
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {recordedList.map((vi) => (
                  <Card key={vi.id} className="p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            vi.status === 'REVIEWED'
                              ? 'emerald'
                              : vi.status === 'SUBMITTED'
                              ? 'indigo'
                              : 'amber'
                          }
                        >
                          {vi.status}
                        </Badge>
                        {vi.recruiterRating && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                            <Star className="w-3.5 h-3.5 fill-amber-400" />
                            {vi.recruiterRating} / 5
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {vi.jobTitle} — {vi.companyName}
                      </h3>

                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {role === 'RECRUITER'
                          ? `Candidate: ${vi.candidateName}`
                          : `Invited by ${vi.recruiterName}`}{' '}
                        • {vi.answers?.length || 0} / {vi.questions?.length || 0} clips uploaded
                      </p>

                      {vi.deadline && (
                        <p className="text-xs text-slate-500 inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Deadline: {new Date(vi.deadline).toLocaleDateString()} • Created{' '}
                          {formatRelativeTime(vi.createdAt)}
                        </p>
                      )}
                    </div>

                    <Link to={`/video-interviews/${vi.id}`}>
                      <Button variant="primary" size="sm" icon={Play} className="w-full">
                        {role === 'RECRUITER'
                          ? 'Watch Clips & Rate Candidate'
                          : vi.status === 'REVIEWED' || vi.status === 'SUBMITTED'
                          ? 'View Submitted Clips'
                          : 'Open Recording Studio'}
                      </Button>
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
