// Formatting helpers for salary (INR LPA), experience, relative timestamps, and profile completeness.

export function formatSalary(min, max) {
  if (min == null && max == null) return 'Not Disclosed';
  if (min != null && max != null) {
    if (min === max) return `₹${min} LPA`;
    return `₹${min} – ${max} LPA`;
  }
  if (min != null) return `₹${min}+ LPA`;
  return `Up to ₹${max} LPA`;
}

export function formatExperience(min, max) {
  if (min == null && max == null) return 'Any Experience';
  if (min === 0 && (max === 0 || max === 1)) return `Fresher (0 – ${max} yr)`;
  if (min != null && max != null) {
    if (min === max) return `${min} ${min === 1 ? 'yr' : 'yrs'}`;
    return `${min} – ${max} yrs`;
  }
  if (min != null) return `${min}+ yrs`;
  return `0 – ${max} yrs`;
}

export function formatJobType(jobType) {
  const labels = {
    FULL_TIME: 'Full Time',
    PART_TIME: 'Part Time',
    INTERNSHIP: 'Internship',
    CONTRACT: 'Contract',
    REMOTE: 'Remote',
  };
  return labels[jobType] || jobType || 'Full Time';
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return 'Recently';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const now = new Date();
  const diffSeconds = Math.max(0, Math.floor((now - date) / 1000));

  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} ${diffMinutes === 1 ? 'min' : 'mins'} ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} ${diffMonths === 1 ? 'month' : 'months'} ago`;
  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears} ${diffYears === 1 ? 'year' : 'years'} ago`;
}

export function parseSkillsList(skillsCsv) {
  if (!skillsCsv || typeof skillsCsv !== 'string') return [];
  return skillsCsv
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function calculateProfileCompleteness(user) {
  if (!user) return { percent: 0, missing: [] };

  const checks = [
    { key: 'fullName', label: 'Full name', filled: Boolean(user.fullName?.trim()) },
    { key: 'headline', label: 'Professional headline', filled: Boolean(user.headline?.trim()) },
    { key: 'location', label: 'Current city / location', filled: Boolean(user.location?.trim()) },
    { key: 'phone', label: 'Phone number', filled: Boolean(user.phone?.trim()) },
    { key: 'skills', label: 'Key skills', filled: parseSkillsList(user.skills).length > 0 },
    { key: 'resumeUrl', label: 'Uploaded resume document', filled: Boolean(user.resumeUrl?.trim()) },
  ];

  // For recruiters, resume is optional so we only check the first 5 profile items.
  const applicable = user.role === 'RECRUITER' ? checks.slice(0, 5) : checks;
  const completedCount = applicable.filter((c) => c.filled).length;
  const percent = Math.round((completedCount / applicable.length) * 100);
  const missing = applicable.filter((c) => !c.filled).map((c) => c.label);

  return { percent, missing };
}

export function resolveResumeUrl(resumeUrl) {
  if (!resumeUrl) return '';
  if (/^https?:\/\//i.test(resumeUrl)) return resumeUrl;
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
  const backendOrigin = apiBase.replace(/\/api\/?$/, '');
  return resumeUrl.startsWith('/') ? `${backendOrigin}${resumeUrl}` : `${backendOrigin}/${resumeUrl}`;
}

export function extractResumeDisplayName(resumeUrl, resumeFileName) {
  if (resumeFileName && resumeFileName.trim()) return resumeFileName.trim();
  if (!resumeUrl) return 'Candidate_Resume.pdf';
  const lastSegment = resumeUrl.split('/').pop() || 'Candidate_Resume.pdf';
  return lastSegment.length > 9 && lastSegment[8] === '_'
    ? lastSegment.slice(9)
    : lastSegment;
}
