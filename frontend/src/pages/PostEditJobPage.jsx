import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, IndianRupee, MapPin, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { jobApi, recruiterApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Button from '../components/Button';
import SkillAutocompleteInput from '../components/SkillAutocompleteInput';
import { Skeleton } from '../components/Skeleton';
import { parseSkillsList } from '../utils/formatters';

const JOB_TYPES = [
  { value: 'FULL_TIME', label: 'Full Time' },
  { value: 'REMOTE', label: 'Remote' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'PART_TIME', label: 'Part Time' },
];

export default function PostEditJobPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('FULL_TIME');
  const [experienceMin, setExperienceMin] = useState('0');
  const [experienceMax, setExperienceMax] = useState('3');
  const [salaryMin, setSalaryMin] = useState('8');
  const [salaryMax, setSalaryMax] = useState('15');
  const [skills, setSkills] = useState([]);
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);

  const [loadingInitial, setLoadingInitial] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isEditMode) return;
    let mounted = true;
    async function fetchExistingJob() {
      try {
        setLoadingInitial(true);
        const existing = await jobApi.getJobById(id);
        if (!mounted) return;
        setTitle(existing.title || '');
        setLocation(existing.location || '');
        setJobType(existing.jobType || 'FULL_TIME');
        setExperienceMin(String(existing.experienceMin ?? 0));
        setExperienceMax(String(existing.experienceMax ?? 3));
        setSalaryMin(String(existing.salaryMin ?? 6));
        setSalaryMax(String(existing.salaryMax ?? 12));
        setSkills(parseSkillsList(existing.skills));
        setDescription(existing.description || '');
        setActive(Boolean(existing.active));
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Could not load job details'));
        navigate('/recruiter');
      } finally {
        if (mounted) setLoadingInitial(false);
      }
    }
    fetchExistingJob();
    return () => {
      mounted = false;
    };
  }, [id, isEditMode, navigate]);

  const validateForm = (finalSkillsList) => {
    const next = {};
    if (!title.trim() || title.trim().length < 3) {
      next.title = 'Job title must be at least 3 characters';
    }
    if (!location.trim()) {
      next.location = 'Job location is required (e.g. Bengaluru or Remote)';
    }
    const expMinNum = Number(experienceMin);
    const expMaxNum = Number(experienceMax);
    if (Number.isNaN(expMinNum) || expMinNum < 0) {
      next.experienceMin = 'Enter a valid minimum experience (0+)';
    }
    if (Number.isNaN(expMaxNum) || expMaxNum < expMinNum) {
      next.experienceMax = 'Max experience must be >= min experience';
    }

    const salMinNum = Number(salaryMin);
    const salMaxNum = Number(salaryMax);
    if (Number.isNaN(salMinNum) || salMinNum < 0) {
      next.salaryMin = 'Enter a valid minimum salary in LPA';
    }
    if (Number.isNaN(salMaxNum) || salMaxNum < salMinNum) {
      next.salaryMax = 'Max salary must be >= min salary';
    }

    if (finalSkillsList.length === 0) {
      next.skills = 'Add at least one required skill';
    }
    if (!description.trim() || description.trim().length < 20) {
      next.description = 'Description must be at least 20 characters';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm(skills)) return;

    const payload = {
      title: title.trim(),
      location: location.trim(),
      jobType,
      experienceMin: Number(experienceMin),
      experienceMax: Number(experienceMax),
      salaryMin: Number(salaryMin),
      salaryMax: Number(salaryMax),
      skills: skills.join(', '),
      description: description.trim(),
      active,
    };

    try {
      setSubmitting(true);
      if (isEditMode) {
        await recruiterApi.updateJob(id, payload);
        toast.success('Job posting updated!');
      } else {
        await recruiterApi.createJob(payload);
        toast.success('New job opening published!');
      }
      navigate('/recruiter');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save job posting'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link
        to="/recruiter"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Recruiter Dashboard
      </Link>

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          {isEditMode ? 'Edit Job Posting' : 'Post a New Job Opening'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Clear role descriptions, skills, and LPA compensation attract higher-intent candidates.
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Job Title"
            required
            icon={Briefcase}
            placeholder="e.g. Senior Java Backend Engineer"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Location"
              required
              icon={MapPin}
              placeholder="Bengaluru, India or Remote"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              error={errors.location}
            />
            <Select
              label="Employment Type"
              required
              options={JOB_TYPES}
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Min Experience (Years)"
              type="number"
              min="0"
              required
              value={experienceMin}
              onChange={(e) => setExperienceMin(e.target.value)}
              error={errors.experienceMin}
            />
            <Input
              label="Max Experience (Years)"
              type="number"
              min="0"
              required
              value={experienceMax}
              onChange={(e) => setExperienceMax(e.target.value)}
              error={errors.experienceMax}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Min Annual Salary (₹ LPA)"
              type="number"
              min="0"
              required
              icon={IndianRupee}
              value={salaryMin}
              onChange={(e) => setSalaryMin(e.target.value)}
              error={errors.salaryMin}
            />
            <Input
              label="Max Annual Salary (₹ LPA)"
              type="number"
              min="0"
              required
              icon={IndianRupee}
              value={salaryMax}
              onChange={(e) => setSalaryMax(e.target.value)}
              error={errors.salaryMax}
            />
          </div>

          {/* Searchable Skill Autocomplete Dropdown */}
          <SkillAutocompleteInput
            label="Required Skills"
            required
            skills={skills}
            onChange={(next) => {
              setSkills(next);
              if (errors.skills) setErrors((p) => ({ ...p, skills: '' }));
            }}
            error={errors.skills}
          />

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Role Description &amp; Responsibilities <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={7}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what the candidate will build, team culture, key requirements, and perks..."
              className={`w-full rounded-xl border bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 p-3.5 focus:outline-none focus:ring-2 ${
                errors.description
                  ? 'border-rose-400 focus:ring-rose-500/25'
                  : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/25'
              }`}
            />
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.description}
              </p>
            )}
          </div>

          {isEditMode && (
            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 accent-indigo-600 rounded"
              />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Accepting Applications (Open)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Uncheck to close this posting without deleting existing applicants.
                </p>
              </div>
            </label>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <Link to="/recruiter">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button type="submit" variant="primary" icon={Save} loading={submitting}>
              {isEditMode ? 'Update Job Posting' : 'Publish Job Opening'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
