import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { mockInterviewApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { Skeleton } from '../components/Skeleton';

export default function MockInterviewResultPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [session, setSession] = useState(location.state?.sessionData || null);
  const [loading, setLoading] = useState(!location.state?.sessionData);

  useEffect(() => {
    if (session && session.status === 'COMPLETED') return;
    let active = true;
    async function loadResult() {
      try {
        setLoading(true);
        let data = await mockInterviewApi.getById(id);
        if (data.status !== 'COMPLETED') {
          data = await mockInterviewApi.finish(id);
        }
        if (active) setSession(data);
      } catch (err) {
        if (active) {
          toast.error(extractErrorMessage(err, 'Could not load mock interview report'));
          navigate('/interview/mock');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadResult();
    return () => {
      active = false;
    };
  }, [id, navigate, session]);

  if (loading || !session) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const score = session.overallScore ?? 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link
        to="/interview/mock"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to AI Mock Interview Studio
      </Link>

      {/* Overall Score Ring Card */}
      <Card className="p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
        <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              strokeWidth="10"
              className="stroke-slate-200 dark:stroke-slate-800"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              stroke="currentColor"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className={`${
                score >= 70 ? 'text-emerald-500' : score >= 45 ? 'text-indigo-500' : 'text-amber-500'
              } transition-all duration-700`}
            />
          </svg>
          <div className="absolute text-center">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {score}%
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Readiness
            </span>
          </div>
        </div>

        <div className="flex-1 text-center sm:text-left space-y-2.5">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <Badge variant="indigo">{session.role}</Badge>
            <Badge variant="violet">
              {session.skill} · {session.level}
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Mock Interview Performance Summary
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Reviewed across {(session.answers || []).length} technical questions with personalized coaching notes.
          </p>
          <div className="pt-1">
            <Link to="/interview/mock">
              <Button variant="primary" size="sm" icon={RotateCcw}>
                Start Another Mock Interview
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Strengths, Weaknesses, and Coaching Tips */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Key Strengths
          </h2>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {(session.strengths || []).map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            Areas to Sharpen
          </h2>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {(session.weaknesses || []).map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-indigo-700 dark:text-indigo-400 flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4" />
            Actionable Coaching Tips
          </h2>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {(session.tips || []).map((t, i) => (
              <li key={i}>• {t}</li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Per-Question Transcript & Grading */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Per-Question Transcript &amp; Feedback
        </h2>

        {(session.answers || []).map((ans, idx) => (
          <Card key={ans.id || idx} className="p-6 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Q{idx + 1}. {ans.questionText}
              </h3>
              <Badge variant={(ans.score || 0) >= 7 ? 'emerald' : 'amber'}>
                {ans.score ?? 0} / 10
              </Badge>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line">
              <span className="font-bold block text-xs text-slate-500 mb-1">Your Response:</span>
              {ans.answerText || 'No response submitted.'}
            </div>

            {ans.feedback && (
              <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <p>
                  <span className="font-bold text-indigo-700 dark:text-indigo-300">Feedback: </span>
                  {ans.feedback}
                </p>
                {ans.idealAnswerHint && (
                  <p>
                    <span className="font-bold text-amber-700 dark:text-amber-300">Hint: </span>
                    {ans.idealAnswerHint}
                  </p>
                )}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
