import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Play,
  ShieldCheck,
  Sparkles,
  Target,
  UserCog,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { badgeApi, skillTestApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { JobCardSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { formatRelativeTime } from '../utils/formatters';

const LEVEL_META = {
  BEGINNER: {
    label: 'Beginner · Bronze Badge',
    variant: 'amber',
    ring: 'from-amber-500 to-orange-500',
  },
  INTERMEDIATE: {
    label: 'Intermediate · Silver Badge',
    variant: 'slate',
    ring: 'from-slate-400 to-indigo-500',
  },
  ADVANCED: {
    label: 'Advanced · Gold Badge',
    variant: 'violet',
    ring: 'from-yellow-400 via-amber-500 to-orange-500',
  },
};

export default function SkillTestsPage() {
  const navigate = useNavigate();

  const [cards, setCards] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startingKey, setStartingKey] = useState('');

  useEffect(() => {
    let active = true;
    async function loadSkillTests() {
      try {
        setLoading(true);
        const [skillCards, attemptHistory, myBadges] = await Promise.all([
          skillTestApi.getMySkills(),
          skillTestApi.getMyAttempts(),
          badgeApi.getMyBadges(),
        ]);
        if (!active) return;
        setCards(Array.isArray(skillCards) ? skillCards : []);
        setAttempts(Array.isArray(attemptHistory) ? attemptHistory : []);
        setBadges(Array.isArray(myBadges) ? myBadges : []);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Could not load skill assessments'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSkillTests();
    return () => {
      active = false;
    };
  }, []);

  const groupedBySkill = useMemo(() => {
    const map = new Map();
    cards.forEach((item) => {
      const list = map.get(item.skill) || [];
      list.push(item);
      map.set(item.skill, list);
    });
    return Array.from(map.entries());
  }, [cards]);

  const handleStartTest = async (skill, level) => {
    const key = `${skill}_${level}`;
    try {
      setStartingKey(key);
      const started = await skillTestApi.startTest({ skill, level });
      if (started.resumed) {
        toast('Resuming your active assessment session', { icon: '⏱️' });
      } else {
        toast.success(`Started ${skill} (${level}) assessment!`);
      }
      navigate(`/skills/test/${started.attemptId}`, { state: { startedData: started } });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not start skill test'));
    } finally {
      setStartingKey('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-3.5 h-3.5" />
            AI-Generated Skill Verification
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Skill Assessments &amp; Verified Badges
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pass timed 10-question MCQs to earn Bronze, Silver, and Gold Verified Badges visible to recruiters.
          </p>
        </div>

        <Link to="/profile">
          <Button variant="outline" size="sm" icon={UserCog}>
            Manage Profile Skills
          </Button>
        </Link>
      </div>

      {/* Earned Verified Badges Banner */}
      {badges.length > 0 && (
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Your Active Verified Badges ({badges.length})
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {badges.map((b) => {
              const gradient =
                b.level === 'ADVANCED'
                  ? 'from-amber-400 via-yellow-500 to-orange-500'
                  : b.level === 'INTERMEDIATE'
                  ? 'from-slate-400 via-indigo-500 to-blue-600'
                  : 'from-amber-600 via-orange-600 to-rose-600';
              return (
                <div
                  key={b.id}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-white text-xs font-bold bg-gradient-to-r ${gradient} shadow-sm`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {b.skill} · {b.tierLabel} ({b.scorePercent}%)
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Skill Test Cards Grouped by Profile Skill */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
        </div>
      ) : groupedBySkill.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Add skills to unlock assessments"
          description="Add technologies like Java, Spring Boot, React, or MySQL on your Profile page to unlock tailored skill tests."
          actionLabel="Go to My Profile"
          onAction={() => navigate('/profile')}
        />
      ) : (
        <div className="space-y-7">
          {groupedBySkill.map(([skillName, levelCards]) => (
            <div key={skillName} className="space-y-3">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {skillName}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {levelCards.map((card) => {
                  const meta = LEVEL_META[card.level] || LEVEL_META.BEGINNER;
                  const btnKey = `${card.skill}_${card.level}`;
                  return (
                    <Card key={btnKey} hoverLift className="p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                          {card.passed && (
                            <Badge variant="emerald">
                              <CheckCircle2 className="w-3 h-3" />
                              Verified
                            </Badge>
                          )}
                        </div>

                        <div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            {card.skill} ({card.level})
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-indigo-500" />
                              {card.durationMinutes} mins
                            </span>
                            <span>• {card.questionCount} MCQs</span>
                            <span>• Pass {card.passPercent}%</span>
                          </div>
                        </div>

                        {card.bestScorePercent != null && (
                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">
                              Best Score
                            </span>
                            <span
                              className={`font-extrabold ${
                                card.passed
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {card.bestScorePercent}%
                            </span>
                          </div>
                        )}
                      </div>

                      <Button
                        variant={card.activeAttemptId ? 'secondary' : 'primary'}
                        size="sm"
                        icon={Play}
                        loading={startingKey === btnKey}
                        onClick={() => handleStartTest(card.skill, card.level)}
                        className="w-full"
                      >
                        {card.activeAttemptId
                          ? 'Resume Active Test'
                          : card.passed
                          ? 'Retake for Higher Score'
                          : 'Start Assessment'}
                      </Button>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Attempt History */}
      {attempts.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Assessment History ({attempts.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/60">
                  <th className="px-6 py-3">Skill &amp; Tier</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Outcome</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {attempts.map((att) => (
                  <tr key={att.attemptId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-6 py-3.5 font-bold text-slate-900 dark:text-white">
                      {att.skill}{' '}
                      <span className="text-xs font-semibold text-slate-500">({att.level})</span>
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-slate-800 dark:text-slate-200">
                      {att.submittedAt ? `${att.scorePercent ?? 0}%` : 'In Progress'}
                    </td>
                    <td className="px-4 py-3.5">
                      {!att.submittedAt ? (
                        <Badge variant="amber">Active</Badge>
                      ) : att.passed ? (
                        <Badge variant="emerald">Passed</Badge>
                      ) : (
                        <Badge variant="rose">Needs Practice</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatRelativeTime(att.submittedAt || att.startedAt)}
                    </td>
                    <td className="px-6 py-3.5 text-right space-x-3">
                      {att.certificateCode && (
                        <Link
                          to={`/certificates/${att.certificateCode}`}
                          className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                        >
                          Certificate ↗
                        </Link>
                      )}
                      {att.submittedAt ? (
                        <Link
                          to={`/skills/result/${att.attemptId}`}
                          className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          View Explanations →
                        </Link>
                      ) : (
                        <Link
                          to={`/skills/test/${att.attemptId}`}
                          className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                        >
                          Continue Test →
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
