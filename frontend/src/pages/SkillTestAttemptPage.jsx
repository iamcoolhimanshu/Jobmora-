import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Send,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { skillTestApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { Skeleton } from '../components/Skeleton';

export default function SkillTestAttemptPage() {
  const { attemptId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [testData, setTestData] = useState(location.state?.startedData || null);
  const [loading, setLoading] = useState(!location.state?.startedData);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [tabWarnings, setTabWarnings] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  // Load attempt from backend if page was refreshed directly.
  useEffect(() => {
    if (testData) return;
    let active = true;
    async function loadAttempt() {
      try {
        setLoading(true);
        const detail = await skillTestApi.getAttemptById(attemptId);
        if (!active) return;
        if (detail.submittedAt) {
          navigate(`/skills/result/${attemptId}`, { replace: true });
          return;
        }
        setTestData(detail);
      } catch (err) {
        if (active) {
          toast.error(extractErrorMessage(err, 'Could not load skill test session'));
          navigate('/skills');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAttempt();
    return () => {
      active = false;
    };
  }, [attemptId, navigate, testData]);

  // Initialize countdown timer from backend expiresAt timestamp.
  useEffect(() => {
    if (!testData?.expiresAt) return;
    const expiryMs = new Date(testData.expiresAt).getTime();
    const updateRemaining = () => {
      const diff = Math.max(0, Math.floor((expiryMs - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [testData]);

  const handleSubmit = useCallback(
    async (isAutoTimeout = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      try {
        setSubmitting(true);
        if (isAutoTimeout) {
          toast('Time is up! Auto-submitting your answers...', { icon: '⏰' });
        }
        const result = await skillTestApi.submitAttempt(attemptId, answersRef.current);
        toast.success(
          result.passed
            ? `Passed with ${result.scorePercent}%! Verified badge unlocked.`
            : `Test submitted (${result.scorePercent}%). Review explanations below.`
        );
        navigate(`/skills/result/${attemptId}`, { state: { resultData: result }, replace: true });
      } catch (err) {
        submittedRef.current = false;
        toast.error(extractErrorMessage(err, 'Could not submit test answers'));
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, navigate]
  );

  // Auto-submit immediately when timer reaches 0.
  useEffect(() => {
    if (secondsLeft === 0 && testData && !submittedRef.current) {
      handleSubmit(true);
    }
  }, [secondsLeft, testData, handleSubmit]);

  // Track tab-switch / window blur warnings to maintain assessment integrity.
  useEffect(() => {
    const recordSwitch = () => {
      if (document.hidden && !submittedRef.current) {
        setTabWarnings((prev) => {
          const next = prev + 1;
          toast.error(`Tab switch warning #${next}: Keep this assessment window active.`);
          return next;
        });
      }
    };
    document.addEventListener('visibilitychange', recordSwitch);
    return () => document.removeEventListener('visibilitychange', recordSwitch);
  }, []);

  if (loading || !testData) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const questions = testData.questions || [];
  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const mins = secondsLeft != null ? String(Math.floor(secondsLeft / 60)).padStart(2, '0') : '--';
  const secs = secondsLeft != null ? String(secondsLeft % 60).padStart(2, '0') : '--';
  const isLowTime = secondsLeft != null && secondsLeft <= 60;

  const selectChoice = (qId, optionLetter) => {
    setAnswers((prev) => ({ ...prev, [qId]: optionLetter }));
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Assessment Status Bar */}
      <Card className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {testData.skill} Assessment
            </h1>
            <Badge variant="indigo">{testData.level}</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pass threshold: {testData.passPercent}% • {answeredCount} of {questions.length} answered
          </p>
        </div>

        <div className="flex items-center gap-3">
          {tabWarnings > 0 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              Tab Switches: {tabWarnings}
            </div>
          )}

          <div
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-mono text-sm font-extrabold border ${
              isLowTime
                ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800'
                : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            {mins}:{secs}
          </div>
        </div>
      </Card>

      {/* Linear Progress Bar */}
      <div className="w-full h-2 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-brand-gradient rounded-full transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Active Question Card */}
        <div className="lg:col-span-8">
          {currentQuestion && (
            <Card className="p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <span>
                  Question {currentIdx + 1} of {questions.length}
                </span>
                {answers[currentQuestion.id] && (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Option {answers[currentQuestion.id]} selected
                  </span>
                )}
              </div>

              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
                {currentQuestion.text}
              </h2>

              <div className="space-y-3">
                {[
                  { key: 'A', label: currentQuestion.optionA },
                  { key: 'B', label: currentQuestion.optionB },
                  { key: 'C', label: currentQuestion.optionC },
                  { key: 'D', label: currentQuestion.optionD },
                ].map((opt) => {
                  const selected = answers[currentQuestion.id] === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => selectChoice(currentQuestion.id, opt.key)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/70 dark:border-indigo-500 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-brand-gradient text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200 pt-0.5">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  icon={ArrowLeft}
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                >
                  Previous
                </Button>

                {currentIdx < questions.length - 1 ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  >
                    Next Question
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Send}
                    loading={submitting}
                    onClick={() => handleSubmit(false)}
                  >
                    Submit Final Answers
                  </Button>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Right Question Navigator Panel */}
        <aside className="lg:col-span-4 space-y-4">
          <Card className="p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Question Navigator
            </h3>

            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = Boolean(answers[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-xl text-xs font-extrabold border transition-all ${
                      isCurrent
                        ? 'ring-2 ring-indigo-500 border-indigo-600 bg-indigo-600 text-white'
                        : isAnswered
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p>• Green tiles indicate saved selections.</p>
              <p>• Auto-submits when the timer reaches 00:00.</p>
            </div>

            <Button
              variant="primary"
              icon={Send}
              loading={submitting}
              onClick={() => handleSubmit(false)}
              className="w-full"
            >
              Finish &amp; Submit ({answeredCount}/{questions.length})
            </Button>
          </Card>
        </aside>
      </div>
    </div>
  );
}
