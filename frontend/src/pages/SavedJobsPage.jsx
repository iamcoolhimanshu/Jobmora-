import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobApi, seekerApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import JobCard from '../components/JobCard';
import { JobCardSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';

export default function SavedJobsPage() {
  const navigate = useNavigate();
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadSaved() {
      try {
        setLoading(true);
        const list = await seekerApi.getSavedJobs();
        if (active) setSavedJobs(Array.isArray(list) ? list : []);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Failed to load saved jobs'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSaved();
    return () => {
      active = false;
    };
  }, []);

  const handleUnsave = async (job) => {
    try {
      setSavingId(job.id);
      await jobApi.unsaveJob(job.id);
      setSavedJobs((prev) => prev.filter((item) => item.id !== job.id));
      toast.success('Removed from saved jobs');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Saved Jobs
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Bookmarked openings you want to review or apply to soon.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
        </div>
      ) : savedJobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Tap the bookmark icon on any job card to keep track of roles that catch your eye."
          actionLabel="Explore Jobs"
          onAction={() => navigate('/jobs')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedJobs.map((job) => (
            <JobCard
              key={job.id}
              job={{ ...job, saved: true }}
              showSaveButton
              savingId={savingId}
              onToggleSave={handleUnsave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
