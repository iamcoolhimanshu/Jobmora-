import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { skillTestApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { Skeleton } from '../components/Skeleton';

export default function SkillTestResultPage() {
  const { attemptId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [result, setResult] = useState(location.state?.resultData || null);
  const [loading, setLoading] = useState(!location.state?.resultData);

  useEffect(() => {
    if (result) return;
    let active = true;
    async function loadResult() {
      try {
        setLoading(true);
        const data = await skillTestApi.getAttemptById(attemptId);
        if (!active) return;
        if (!data.submittedAt) {
          navigate(`/skills/test/${attemptId}`, { replace: true });
          return;
        }
        setResult(data);
      } catch (err) {
        if (active) {
          toast.error(extractErrorMessage(err, 'Could not load test result'));
          navigate('/skills');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadResult();
    return () => {
      active = false;
    };
  }, [attemptId, navigate, result]);

  if (loading || !result) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const score = result.scorePercent ?? 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link
        to="/skills"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Skill Assessments
      </Link>

      {/* Score Ring Summary Card */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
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
                  result.passed ? 'text-emerald-500' : 'text-rose-500'
                } transition-all duration-700`}
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {score}%
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Score
              </span>
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2.5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <Badge variant={result.passed ? 'emerald' : 'rose'}>
                {result.passed ? 'PASSED' : 'NOT PASSED'}
              </Badge>
              <Badge variant="indigo">
                {result.skill} · {result.level}
              </Badge>
              {result.passed && (
                <Badge variant="amber">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Skill Badge Active
                </Badge>
              )}
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {result.passed
                ? `Great work! You verified your ${result.skill} skills.`
                : `You scored ${result.correctCount} of ${result.totalQuestions} (${result.passPercent}% required).`}
            </h1>

            <p className="text-sm text-slate-600 dark:text-slate-400">
              {result.passed
                ? 'Your Verified Skill Badge is now displayed on your profile and recruiter applicant cards.'
                : 'Review the detailed answer explanations and focus areas below before retaking.'}
            </p>

            <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-2.5">
              {result.certificateCode && (
                <Link to={`/certificates/${result.certificateCode}`}>
                  <Button variant="primary" size="sm" icon={Award}>
                    View Official Certificate
                  </Button>
                </Link>
              )}
              <Link to="/skills">
                <Button variant={result.certificateCode ? 'outline' : 'primary'} size="sm" icon={RotateCcw}>
                  Take Another Assessment
                </Button>
              </Link>
              <Link to="/profile">
                <Button variant="outline" size="sm">
                  View Profile Badges
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* Weak Areas / Study Recommendations */}
      {result.weakTopics?.length > 0 && (
        <Card className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Recommended Focus Areas ({result.weakTopics.length})
            </h2>
          </div>
          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {result.weakTopics.map((topic) => (
              <li key={topic} className="flex items-start gap-2">
                <span className="text-amber-500 font-bold">•</span>
                <span>{topic}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Per-Question Answer Review */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Question-by-Question Review
        </h2>

        {(result.reviews || []).map((rev, idx) => (
          <Card key={rev.questionId} className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Q{idx + 1}. {rev.text}
              </h3>
              {rev.correct ? (
                <Badge variant="emerald">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Correct
                </Badge>
              ) : (
                <Badge variant="rose">
                  <XCircle className="w-3.5 h-3.5" />
                  Incorrect
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
              {[
                { key: 'A', val: rev.optionA },
                { key: 'B', val: rev.optionB },
                { key: 'C', val: rev.optionC },
                { key: 'D', val: rev.optionD },
              ].map((opt) => {
                const isCorrect = rev.correctOption === opt.key;
                const isSelected = rev.selectedOption === opt.key;
                let boxClass =
                  'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900 text-slate-700 dark:text-slate-300';
                if (isCorrect) {
                  boxClass =
                    'border-emerald-400 bg-emerald-50/80 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700 font-semibold';
                } else if (isSelected && !isCorrect) {
                  boxClass =
                    'border-rose-400 bg-rose-50/80 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700';
                }

                return (
                  <div key={opt.key} className={`p-3 rounded-xl border ${boxClass}`}>
                    <span className="font-extrabold mr-2">{opt.key}.</span>
                    {opt.val}
                  </div>
                );
              })}
            </div>

            {rev.explanation && (
              <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <span className="font-bold text-indigo-700 dark:text-indigo-300">Explanation: </span>
                {rev.explanation}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
