import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bot,
  History,
  Mic,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { mockInterviewApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { JobCardSkeleton } from '../components/Skeleton';
import { formatRelativeTime, parseSkillsList } from '../utils/formatters';

export default function MockInterviewSetupPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const userSkills = parseSkillsList(user?.skills);

  const [roleTitle, setRoleTitle] = useState(
    user?.headline?.split('|')[0]?.trim() || 'Full-Stack Software Engineer'
  );
  const [skill, setSkill] = useState(userSkills[0] || 'Java');
  const [level, setLevel] = useState('INTERMEDIATE');
  const [questionCount, setQuestionCount] = useState(5);
  const [starting, setStarting] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      try {
        setLoading(true);
        const list = await mockInterviewApi.getAll();
        if (active) setSessions(Array.isArray(list) ? list : []);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Could not load mock interview history'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, []);

  const handleStart = async (e) => {
    e.preventDefault();
    if (!roleTitle.trim() || !skill.trim()) {
      toast.error('Please enter both target role and focus skill');
      return;
    }
    try {
      setStarting(true);
      const created = await mockInterviewApi.start({
        role: roleTitle.trim(),
        skill: skill.trim(),
        level,
        questionCount: Number(questionCount),
      });
      toast.success('AI Interviewer ready! Starting your session...');
      navigate(`/interview/mock/${created.id}`, { state: { sessionData: created } });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not start AI mock interview'));
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-3.5 h-3.5" />
            Private AI Interview Coach
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            AI Mock Interview Studio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Practice realistic technical questions by typing or speaking aloud, and get 0–10 scoring + ideal answer hints.
          </p>
        </div>

        <Link to="/interviews">
          <Button variant="outline" size="sm">
            Recruiter Video &amp; Live Invites →
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Setup Card */}
        <Card className="lg:col-span-7 p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-gradient text-white flex items-center justify-center shadow-sm">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Configure Your Practice Session
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                100% private — recruiters never see your practice sessions unless you share them.
              </p>
            </div>
          </div>

          <form onSubmit={handleStart} className="space-y-5">
            <Input
              label="Target Job Role"
              required
              placeholder="e.g. Backend Java Engineer, Frontend React Developer"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
            />

            <div>
              <Input
                label="Primary Focus Skill"
                required
                placeholder="e.g. Spring Boot, React, System Design, SQL"
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
              />
              {userSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {userSkills.map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => setSkill(sk)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        skill === sk
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      {sk}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Difficulty Tier
                </label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                >
                  <option value="BEGINNER">Beginner (0–1 yrs)</option>
                  <option value="INTERMEDIATE">Intermediate (2–4 yrs)</option>
                  <option value="ADVANCED">Advanced (5+ yrs)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Number of Questions
                </label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                >
                  <option value={3}>3 Quick Questions (~5 mins)</option>
                  <option value={5}>5 Standard Questions (~10 mins)</option>
                  <option value={8}>8 Deep-Dive Questions (~18 mins)</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Mic className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Voice dictation supported
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Volume2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                Interviewer read-aloud enabled
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              icon={Play}
              loading={starting}
              className="w-full"
            >
              Start AI Mock Interview
            </Button>
          </form>
        </Card>

        {/* Right Past Practice History */}
        <Card className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Past Practice Sessions ({sessions.length})
            </h2>
          </div>

          {loading ? (
            <JobCardSkeleton />
          ) : sessions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              No mock interviews practiced yet. Launch your first session on the left!
            </p>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {s.role}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {s.skill} ({s.level}) • {formatRelativeTime(s.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {s.status === 'COMPLETED' ? (
                      <>
                        <Badge variant={(s.overallScore || 0) >= 70 ? 'emerald' : 'indigo'}>
                          {s.overallScore ?? 0}%
                        </Badge>
                        <Link
                          to={`/interview/mock/${s.id}/result`}
                          className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Report →
                        </Link>
                      </>
                    ) : (
                      <Link
                        to={`/interview/mock/${s.id}`}
                        className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                      >
                        Resume →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
