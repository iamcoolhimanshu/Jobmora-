import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Lightbulb,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { mockInterviewApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { Skeleton } from '../components/Skeleton';

export default function MockInterviewSessionPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [session, setSession] = useState(location.state?.sessionData || null);
  const [loading, setLoading] = useState(!location.state?.sessionData);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answerDraft, setAnswerDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (session) {
      const firstUnanswered = (session.answers || []).findIndex((a) => !a.answerText);
      if (firstUnanswered >= 0) setCurrentIdx(firstUnanswered);
      return;
    }
    let active = true;
    async function loadSession() {
      try {
        setLoading(true);
        const data = await mockInterviewApi.getById(id);
        if (!active) return;
        if (data.status === 'COMPLETED') {
          navigate(`/interview/mock/${id}/result`, { replace: true });
          return;
        }
        setSession(data);
        const firstUnanswered = (data.answers || []).findIndex((a) => !a.answerText);
        if (firstUnanswered >= 0) setCurrentIdx(firstUnanswered);
      } catch (err) {
        if (active) {
          toast.error(extractErrorMessage(err, 'Could not load mock interview'));
          navigate('/interview/mock');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSession();
    return () => {
      active = false;
    };
  }, [id, navigate, session]);

  useEffect(() => {
    return () => {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  if (loading || !session) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const questions = session.answers || [];
  const activeItem = questions[currentIdx];

  const toggleReadAloud = () => {
    if (!('speechSynthesis' in window)) {
      toast.error('Text-to-speech is not supported in this browser');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!activeItem?.questionText) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activeItem.questionText);
    utterance.rate = 1.0;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const toggleSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Browser voice dictation is not supported here — please type your answer.');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += `${event.results[i][0].transcript} `;
      }
      setAnswerDraft((prev) => `${prev ? `${prev.trim()} ` : ''}${transcript.trim()}`);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
    toast('Listening... speak your answer clearly', { icon: '🎙️' });
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    const text = (answerDraft || activeItem?.answerText || '').trim();
    if (!text) {
      toast.error('Please enter or dictate your response first');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }

    try {
      setSubmitting(true);
      const evaluated = await mockInterviewApi.submitAnswer(session.id, {
        questionIndex: activeItem.questionIndex,
        answerText: text,
      });
      setSession((prev) => ({
        ...prev,
        answers: prev.answers.map((item) =>
          item.questionIndex === evaluated.questionIndex ? evaluated : item
        ),
      }));
      setAnswerDraft('');
      toast.success(`Evaluated: ${evaluated.score}/10`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not score answer'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextOrFinish = async () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
    if (currentIdx < questions.length - 1) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      setAnswerDraft(questions[nextIdx]?.answerText || '');
      return;
    }

    try {
      setFinishing(true);
      const finished = await mockInterviewApi.finish(session.id);
      toast.success(`Interview complete! Overall score: ${finished.overallScore}%`);
      navigate(`/interview/mock/${session.id}/result`, {
        state: { sessionData: finished },
        replace: true,
      });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not finalize mock interview'));
    } finally {
      setFinishing(false);
    }
  };

  const hasFeedback = activeItem?.score != null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/interview/mock"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Exit Practice Studio
        </Link>

        <div className="flex items-center gap-2">
          <Badge variant="indigo">{session.role}</Badge>
          <Badge variant="violet">
            {session.skill} · {session.level}
          </Badge>
        </div>
      </div>

      {/* Stepper Pills */}
      <div className="flex items-center gap-2">
        {questions.map((q, idx) => (
          <button
            key={q.id || idx}
            type="button"
            onClick={() => {
              setCurrentIdx(idx);
              setAnswerDraft(q.answerText || '');
            }}
            className={`flex-1 h-2.5 rounded-full transition-all ${
              idx === currentIdx
                ? 'bg-brand-gradient'
                : q.score != null
                ? 'bg-emerald-500'
                : 'bg-slate-200 dark:bg-slate-800'
            }`}
            title={`Question ${idx + 1}`}
          />
        ))}
      </div>

      {activeItem && (
        <Card className="p-6 sm:p-8 space-y-6">
          {/* AI Interviewer Prompt Bubble */}
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-brand-gradient text-white flex items-center justify-center shrink-0 shadow-sm">
              <Bot className="w-5 h-5" />
            </div>
            <div className="flex-1 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  AI Technical Interviewer • Question {currentIdx + 1} of {questions.length}
                </span>
                <button
                  type="button"
                  onClick={toggleReadAloud}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400"
                >
                  {speaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                      Stop Audio
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
                      Read Aloud
                    </>
                  )}
                </button>
              </div>
              <p className="text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                {activeItem.questionText}
              </p>
            </div>
          </div>

          {/* Candidate Answer Input */}
          <form onSubmit={handleSubmitAnswer} className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Your Answer
              </label>

              <button
                type="button"
                onClick={toggleSpeechRecognition}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  listening
                    ? 'bg-rose-50 text-rose-700 border-rose-300 animate-pulse dark:bg-rose-950/70 dark:text-rose-300'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                {listening ? (
                  <>
                    <MicOff className="w-3.5 h-3.5" />
                    Stop Voice Dictation
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5 text-indigo-500" />
                    Answer with Voice
                  </>
                )}
              </button>
            </div>

            <textarea
              rows={5}
              value={answerDraft !== '' ? answerDraft : activeItem.answerText || ''}
              onChange={(e) => setAnswerDraft(e.target.value)}
              placeholder="Explain your technical reasoning, trade-offs, and a real example..."
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 p-4 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="submit"
                variant={hasFeedback ? 'outline' : 'primary'}
                size="sm"
                icon={Send}
                loading={submitting}
              >
                {hasFeedback ? 'Re-evaluate Answer' : 'Submit Answer for AI Feedback'}
              </Button>

              {hasFeedback && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={finishing}
                  onClick={handleNextOrFinish}
                >
                  {currentIdx < questions.length - 1 ? (
                    <>
                      Next Question
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </>
                  ) : (
                    'Finish & View Final Report'
                  )}
                </Button>
              )}
            </div>
          </form>

          {/* Per-Answer AI Feedback Card */}
          {hasFeedback && (
            <div className="p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-900 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  AI Answer Evaluation
                </span>
                <Badge variant={activeItem.score >= 7 ? 'emerald' : 'amber'}>
                  Score: {activeItem.score} / 10
                </Badge>
              </div>

              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {activeItem.feedback}
              </p>

              {activeItem.idealAnswerHint && (
                <div className="p-3.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-indigo-100 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      Ideal Answer Hint:{' '}
                    </span>
                    {activeItem.idealAnswerHint}
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
