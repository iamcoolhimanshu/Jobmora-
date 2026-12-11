import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, UserCog } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Button from '../components/Button';
import JobCard from '../components/JobCard';
import { JobCardSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { parseSkillsList } from '../utils/formatters';

export default function RecommendedJobsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const userSkills = parseSkillsList(user?.skills);

  useEffect(() => {
    let active = true;
    async function loadRecommended() {
      try {
        setLoading(true);
        const list = await jobApi.getRecommended();
        if (active) setJobs(Array.isArray(list) ? list : []);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Could not load recommendations'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadRecommended();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleSave = async (job) => {
    try {
      setSavingId(job.id);
      if (job.saved) {
        await jobApi.unsaveJob(job.id);
        toast.success('Removed from saved jobs');
      } else {
        await jobApi.saveJob(job.id);
        toast.success('Saved to your bookmarks');
      }
      setJobs((prev) =>
        prev.map((item) => (item.id === job.id ? { ...item, saved: !item.saved } : item))
      );
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-3.5 h-3.5" />
            Personalized Matching Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Recommended For Your Skills
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Ranked by how closely each job&apos;s required skills match your profile stack.
          </p>
        </div>

        <Link to="/profile">
          <Button variant="outline" size="sm" icon={UserCog}>
            Update My Skills
          </Button>
        </Link>
      </div>

      {/* User's Current Skill Strip */}
      <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
            Matching against:
          </span>
          {userSkills.length === 0 ? (
            <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
              No skills added to your profile yet.
            </span>
          ) : (
            userSkills.map((skill) => (
              <span
                key={skill}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900"
              >
                {skill}
              </span>
            ))
          )}
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
        </div>
      ) : userSkills.length === 0 ? (
        <EmptyState
          icon={UserCog}
          title="Add skills to unlock recommendations"
          description="Add skills like Java, Spring Boot, React, or SQL to your profile so Jobmora can compute your match score."
          actionLabel="Complete My Profile"
          onAction={() => navigate('/profile')}
        />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No direct skill matches yet"
          description="Try adding broader technologies to your profile or browse all open jobs directly."
          actionLabel="Browse All Jobs"
          onAction={() => navigate('/jobs')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {jobs.map((job) => (
            <div key={job.id} className="space-y-2">
              <JobCard
                job={job}
                showSaveButton
                savingId={savingId}
                onToggleSave={handleToggleSave}
              />
              {/* Linear Match Bar complement */}
              <div className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                  Match Score
                </span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-brand-gradient rounded-full transition-all duration-500"
                    style={{ width: `${job.matchPercent || 0}%` }}
                  />
                </div>
                <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 shrink-0">
                  {job.matchPercent}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
