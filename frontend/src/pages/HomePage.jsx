import { useEffect, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';

import CareerHeroAndTracks from './landing/CareerHeroAndTracks';
import FeaturedJobsAndValueSection from './landing/FeaturedJobsAndValueSection';
import './landing/landing.css';

export default function HomePage() {
  const { role, isAuthenticated } = useAuth();

  const [latestJobs, setLatestJobs] = useState([]);
  const [stats, setStats] = useState({
    activeJobs: 8,
    totalCompanies: 4,
    totalCandidates: 1,
  });
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setScrolled(y > 320);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchHomeData() {
      try {
        setLoading(true);
        const [jobsPage, publicStats] = await Promise.all([
          jobApi.searchJobs({ page: 0, size: 12 }),
          jobApi.getPublicStats().catch(() => ({
            activeJobs: 8,
            totalCompanies: 4,
            totalCandidates: 1,
          })),
        ]);
        if (!active) return;
        setLatestJobs(jobsPage?.content || []);
        setStats(publicStats);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Could not load featured jobs'));
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchHomeData();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleSave = async (job) => {
    if (!isAuthenticated || role !== 'JOB_SEEKER') {
      toast.error('Sign in as a Job Seeker to save jobs');
      return;
    }
    try {
      setSavingId(job.id);
      if (job.saved) {
        await jobApi.unsaveJob(job.id);
        toast.success('Removed from saved jobs');
      } else {
        await jobApi.saveJob(job.id);
        toast.success('Saved to your bookmarks');
      }
      setLatestJobs((prev) =>
        prev.map((item) => (item.id === job.id ? { ...item, saved: !item.saved } : item))
      );
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="jm-landing-root">
      <CareerHeroAndTracks stats={stats} jobs={latestJobs} />

      <FeaturedJobsAndValueSection
        jobs={latestJobs}
        loading={loading}
        role={role}
        savingId={savingId}
        onToggleSave={handleToggleSave}
      />

      {scrolled && (
        <button
          type="button"
          className="jm-back-to-top"
          aria-label="Scroll back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ChevronUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
