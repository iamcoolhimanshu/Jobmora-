import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import Card from '../components/Card';
import JobCard from '../components/JobCard';
import JobSearchDock from '../components/JobSearchDock';
import { JobCardSkeleton } from '../components/Skeleton';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';

const JOB_TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'REMOTE', label: 'Remote' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'PART_TIME', label: 'Part Time' },
];

const EXPERIENCE_PRESETS = [
  { value: '', label: 'Any Experience' },
  { value: '1', label: 'Fresher / Up to 1 yr' },
  { value: '3', label: 'Up to 3 years' },
  { value: '5', label: 'Up to 5 years' },
  { value: '8', label: 'Up to 8 years' },
];

const SALARY_PRESETS = [
  { value: '', label: 'Any Salary' },
  { value: '6', label: '₹6+ LPA' },
  { value: '12', label: '₹12+ LPA' },
  { value: '18', label: '₹18+ LPA' },
  { value: '25', label: '₹25+ LPA' },
];

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { role, isAuthenticated } = useAuth();

  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [jobType, setJobType] = useState(searchParams.get('jobType') || '');
  const [minSalary, setMinSalary] = useState(searchParams.get('minSalary') || '');
  const [maxExperience, setMaxExperience] = useState(searchParams.get('maxExperience') || '');
  const [page, setPage] = useState(Number(searchParams.get('page') || 0));
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const debouncedKeyword = useDebounce(keyword, 350);
  const debouncedLocation = useDebounce(location, 350);

  const [pageData, setPageData] = useState({
    content: [],
    page: 0,
    size: 8,
    totalElements: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params = {
        page,
        size: 8,
      };
      if (debouncedKeyword.trim()) params.keyword = debouncedKeyword.trim();
      if (debouncedLocation.trim()) params.location = debouncedLocation.trim();
      if (jobType) params.jobType = jobType;
      if (minSalary !== '') params.minSalary = Number(minSalary);
      if (maxExperience !== '') params.maxExperience = Number(maxExperience);

      const data = await jobApi.searchJobs(params);
      setPageData(data);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Unable to load job listings');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [debouncedKeyword, debouncedLocation, jobType, minSalary, maxExperience, page]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedKeyword.trim()) next.set('keyword', debouncedKeyword.trim());
    if (debouncedLocation.trim()) next.set('location', debouncedLocation.trim());
    if (jobType) next.set('jobType', jobType);
    if (minSalary !== '') next.set('minSalary', minSalary);
    if (maxExperience !== '') next.set('maxExperience', maxExperience);
    if (page > 0) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [debouncedKeyword, debouncedLocation, jobType, minSalary, maxExperience, page, setSearchParams]);

  const handleResetFilters = () => {
    setKeyword('');
    setLocation('');
    setJobType('');
    setMinSalary('');
    setMaxExperience('');
    setPage(0);
  };

  const handleToggleSave = async (job) => {
    if (!isAuthenticated || role !== 'JOB_SEEKER') {
      toast.error('Please sign in as a Job Seeker to save jobs');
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
      setPageData((prev) => ({
        ...prev,
        content: prev.content.map((item) =>
          item.id === job.id ? { ...item, saved: !item.saved } : item
        ),
      }));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  const hasActiveFilters = Boolean(keyword || location || jobType || minSalary || maxExperience);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Search Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Explore Open Roles
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Search by skill, title, company, or location to find your ideal next chapter.
        </p>

        <div className="mt-5">
          <JobSearchDock
            keyword={keyword}
            onKeywordChange={(val) => {
              setKeyword(val);
              setPage(0);
            }}
            location={location}
            onLocationChange={(val) => {
              setLocation(val);
              setPage(0);
            }}
            jobType={jobType}
            onJobTypeChange={(val) => {
              setJobType(val);
              setPage(0);
            }}
            showJobType
            hasActiveFilters={hasActiveFilters}
            onReset={handleResetFilters}
            onToggleMobileFilters={() => setMobileFiltersOpen((prev) => !prev)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar Filters */}
        <aside
          className={`lg:col-span-3 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <Card className="p-5 space-y-6 sticky top-24">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Filter className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Refine Results
              </h2>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            {/* Job Type */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                Employment Type
              </p>
              <div className="space-y-1.5">
                {JOB_TYPE_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm cursor-pointer transition-colors ${
                      jobType === opt.value
                        ? 'bg-indigo-50 text-indigo-700 font-semibold dark:bg-indigo-950/70 dark:text-indigo-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <input
                      type="radio"
                      name="jobType"
                      value={opt.value}
                      checked={jobType === opt.value}
                      onChange={() => {
                        setJobType(opt.value);
                        setPage(0);
                      }}
                      className="accent-indigo-600"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Experience */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                Experience Level
              </p>
              <select
                value={maxExperience}
                onChange={(e) => {
                  setMaxExperience(e.target.value);
                  setPage(0);
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                {EXPERIENCE_PRESETS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Minimum Salary */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                Minimum Annual Salary
              </p>
              <div className="grid grid-cols-2 gap-2">
                {SALARY_PRESETS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setMinSalary(opt.value);
                      setPage(0);
                    }}
                    className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      minSalary === opt.value
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </aside>

        {/* Right Results Column */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {loading ? (
                'Searching active roles...'
              ) : (
                <>
                  Found{' '}
                  <span className="font-bold text-slate-900 dark:text-white">
                    {pageData.totalElements}
                  </span>{' '}
                  {pageData.totalElements === 1 ? 'matching job' : 'matching jobs'}
                </>
              )}
            </p>
          </div>

          {error ? (
            <EmptyState
              title="Could not load jobs"
              description={error}
              actionLabel="Retry"
              onAction={fetchJobs}
            />
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <JobCardSkeleton key={idx} />
              ))}
            </div>
          ) : pageData.content.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching jobs found"
              description="Try broadening your keyword, choosing a different location, or clearing active filters."
              actionLabel="Reset All Filters"
              onAction={handleResetFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {pageData.content.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    showSaveButton={role === 'JOB_SEEKER'}
                    savingId={savingId}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>

              <Pagination
                page={pageData.page}
                totalPages={pageData.totalPages}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
