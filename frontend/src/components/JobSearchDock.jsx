import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  Globe,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { jobApi } from '../api/jobmoraApi';
import { parseSkillsList } from '../utils/formatters';

const CURATED_KEYWORDS = [
  { label: 'Java Backend Engineer', sub: 'Backend & Distributed Systems', kind: 'Role' },
  { label: 'Full-Stack Engineer', sub: 'Java + React / Node', kind: 'Role' },
  { label: 'Frontend Engineer', sub: 'React, Tailwind & UI', kind: 'Role' },
  { label: 'Product Designer', sub: 'Figma & Design Systems', kind: 'Role' },
  { label: 'DevOps Engineer', sub: 'Docker, Kubernetes & AWS', kind: 'Role' },
  { label: 'Data Analyst', sub: 'SQL, Python & BI', kind: 'Role' },
  { label: 'Software Engineering Intern', sub: 'Early Career & Grad', kind: 'Role' },
  { label: 'Java', sub: 'Core Backend Language', kind: 'Skill' },
  { label: 'Spring Boot', sub: 'Java Microservices Framework', kind: 'Skill' },
  { label: 'React', sub: 'Modern Frontend Library', kind: 'Skill' },
  { label: 'MySQL', sub: 'Relational Database', kind: 'Skill' },
  { label: 'Tailwind CSS', sub: 'Utility-First Styling', kind: 'Skill' },
  { label: 'Docker', sub: 'Containers & Cloud', kind: 'Skill' },
  { label: 'Kubernetes', sub: 'Container Orchestration', kind: 'Skill' },
  { label: 'Python', sub: 'Data, AI & Backend', kind: 'Skill' },
  { label: 'SQL', sub: 'Analytics & Queries', kind: 'Skill' },
  { label: 'Figma', sub: 'Product Design & UI/UX', kind: 'Skill' },
  { label: 'Automation Testing', sub: 'QA, Selenium & Playwright', kind: 'Skill' },
];

const CURATED_LOCATIONS = [
  { city: 'Remote', region: 'Work from Anywhere', tag: 'Flexible', isRemote: true },
  { city: 'Bengaluru, India', region: 'Karnataka', tag: 'Top Hub' },
  { city: 'Hyderabad, India', region: 'Telangana', tag: 'Tech Hub' },
  { city: 'Pune, India', region: 'Maharashtra', tag: 'IT Park' },
  { city: 'Mumbai, India', region: 'Maharashtra', tag: 'Fintech' },
  { city: 'Gurugram, India', region: 'Delhi NCR', tag: 'SaaS Hub' },
  { city: 'Noida, India', region: 'Uttar Pradesh · NCR', tag: 'IT Corridor' },
  { city: 'Chennai, India', region: 'Tamil Nadu', tag: 'Enterprise SaaS' },
  { city: 'Delhi NCR', region: 'National Capital Region', tag: 'Metro' },
  { city: 'Ahmedabad, India', region: 'Gujarat', tag: 'Growing Hub' },
  { city: 'Kolkata, India', region: 'West Bengal', tag: 'Metro' },
  { city: 'Kochi, India', region: 'Kerala', tag: 'Infopark' },
  { city: 'Jaipur, India', region: 'Rajasthan', tag: 'Emerging' },
  { city: 'Indore, India', region: 'Madhya Pradesh', tag: 'IT Hub' },
  { city: 'Varanasi, India', region: 'Uttar Pradesh', tag: 'Regional' },
  { city: 'Lucknow, India', region: 'Uttar Pradesh', tag: 'Regional' },
];

const JOB_TYPES = [
  { value: '', label: 'All Types', desc: 'Every employment model', dot: 'bg-indigo-500' },
  { value: 'FULL_TIME', label: 'Full Time', desc: 'Permanent salaried roles', dot: 'bg-blue-600' },
  { value: 'REMOTE', label: 'Remote', desc: '100% work from anywhere', dot: 'bg-emerald-500' },
  { value: 'INTERNSHIP', label: 'Internship', desc: 'Paid student & grad roles', dot: 'bg-violet-500' },
  { value: 'CONTRACT', label: 'Contract', desc: 'Fixed-term & consulting', dot: 'bg-amber-500' },
  { value: 'PART_TIME', label: 'Part Time', desc: 'Flexible weekly hours', dot: 'bg-sky-500' },
];

let cachedSearchMeta = null;

function HighlightText({ text, query }) {
  if (!query?.trim()) return <>{text}</>;
  const q = query.trim();
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <span className="text-indigo-600 dark:text-indigo-400 font-extrabold underline decoration-indigo-300 dark:decoration-indigo-600 underline-offset-2">
        {text.slice(idx, idx + q.length)}
      </span>
      {text.slice(idx + q.length)}
    </>
  );
}

export default function JobSearchDock({
  keyword,
  onKeywordChange,
  location,
  onLocationChange,
  jobType = '',
  onJobTypeChange = null,
  onSubmit = null,
  showJobType = true,
  submitLabel = 'Find Jobs',
  hasActiveFilters = false,
  onReset = null,
  onToggleMobileFilters = null,
}) {
  const dockRef = useRef(null);
  const locationInputRef = useRef(null);

  const [openMenu, setOpenMenu] = useState(null); // 'keyword' | 'location' | 'type' | null
  const [kwIdx, setKwIdx] = useState(0);
  const [locIdx, setLocIdx] = useState(0);
  const [liveMeta, setLiveMeta] = useState(
    cachedSearchMeta || { keywords: [], locations: [] }
  );

  // Pull live roles, companies, skills & locations once so real DB items appear in dropdowns.
  useEffect(() => {
    if (cachedSearchMeta) return;
    let mounted = true;
    jobApi
      .searchJobs({ page: 0, size: 30 })
      .then((page) => {
        const kwList = [];
        const locList = [];
        (page?.content || []).forEach((j) => {
          if (j.title) {
            kwList.push({
              label: j.title,
              sub: j.company?.name || 'Active Opening',
              kind: 'Role',
            });
          }
          if (j.company?.name) {
            kwList.push({
              label: j.company.name,
              sub: j.company.location || 'Verified Employer',
              kind: 'Company',
            });
          }
          parseSkillsList(j.skills).forEach((sk) => {
            kwList.push({ label: sk, sub: 'In-demand Tech Skill', kind: 'Skill' });
          });
          if (j.location) {
            locList.push({
              city: j.location,
              region: 'Active Hiring Location',
              tag: 'Live',
              isRemote: j.location.toLowerCase() === 'remote',
            });
          }
        });
        cachedSearchMeta = { keywords: kwList, locations: locList };
        if (mounted) setLiveMeta(cachedSearchMeta);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Close popovers when clicking outside the search dock.
  useEffect(() => {
    const handleOutside = (e) => {
      if (dockRef.current && !dockRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Deduplicated Keyword Catalog
  const allKeywords = useMemo(() => {
    const seen = new Set();
    const list = [];
    [...liveMeta.keywords, ...CURATED_KEYWORDS].forEach((item) => {
      const key = `${item.kind}:${item.label.trim().toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push(item);
    });
    return list;
  }, [liveMeta.keywords]);

  const filteredKeywords = useMemo(() => {
    const q = (keyword || '').trim().toLowerCase();
    if (!q) return allKeywords.slice(0, 8);
    const starts = [];
    const contains = [];
    allKeywords.forEach((item) => {
      const l = item.label.toLowerCase();
      const s = (item.sub || '').toLowerCase();
      if (l.startsWith(q)) starts.push(item);
      else if (l.includes(q) || s.includes(q)) contains.push(item);
    });
    return [...starts, ...contains].slice(0, 8);
  }, [allKeywords, keyword]);

  // Deduplicated Location Catalog
  const allLocations = useMemo(() => {
    const seen = new Set();
    const list = [];
    [...CURATED_LOCATIONS, ...liveMeta.locations].forEach((item) => {
      const key = item.city.trim().toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      list.push(item);
    });
    return list;
  }, [liveMeta.locations]);

  const filteredLocations = useMemo(() => {
    const q = (location || '').trim().toLowerCase();
    if (!q) return allLocations.slice(0, 9);
    const starts = [];
    const contains = [];
    allLocations.forEach((item) => {
      const c = item.city.toLowerCase();
      const r = (item.region || '').toLowerCase();
      if (c.startsWith(q)) starts.push(item);
      else if (c.includes(q) || r.includes(q)) contains.push(item);
    });
    return [...starts, ...contains].slice(0, 9);
  }, [allLocations, location]);

  useEffect(() => {
    setKwIdx(0);
  }, [keyword, openMenu]);

  useEffect(() => {
    setLocIdx(0);
  }, [location, openMenu]);

  const activeTypeObj = JOB_TYPES.find((t) => t.value === jobType) || JOB_TYPES[0];

  const handleKeywordKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (openMenu !== 'keyword') setOpenMenu('keyword');
      else if (filteredKeywords.length > 0) {
        setKwIdx((p) => (p + 1) % filteredKeywords.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredKeywords.length > 0) {
        setKwIdx((p) => (p - 1 + filteredKeywords.length) % filteredKeywords.length);
      }
    } else if (e.key === 'Enter' && openMenu === 'keyword' && filteredKeywords[kwIdx]) {
      e.preventDefault();
      onKeywordChange(filteredKeywords[kwIdx].label);
      setOpenMenu(null);
    } else if (e.key === 'Escape') {
      setOpenMenu(null);
    }
  };

  const handleLocationKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (openMenu !== 'location') setOpenMenu('location');
      else if (filteredLocations.length > 0) {
        setLocIdx((p) => (p + 1) % filteredLocations.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredLocations.length > 0) {
        setLocIdx((p) => (p - 1 + filteredLocations.length) % filteredLocations.length);
      }
    } else if (e.key === 'Enter' && openMenu === 'location' && filteredLocations[locIdx]) {
      e.preventDefault();
      // strip ", India" only if user prefers full city string — full city works cleanly with backend LIKE '%...%'
      const picked = filteredLocations[locIdx].city.split(',')[0].trim();
      onLocationChange(picked);
      setOpenMenu(null);
    } else if (e.key === 'Escape') {
      setOpenMenu(null);
    }
  };

  const getKindIcon = (kind) => {
    if (kind === 'Company') return Building2;
    if (kind === 'Skill') return Sparkles;
    return Briefcase;
  };

  const getKindBadgeStyle = (kind) => {
    if (kind === 'Company') {
      return 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300';
    }
    if (kind === 'Skill') {
      return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300';
    }
    return 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300';
  };

  const WrapperTag = onSubmit ? 'form' : 'div';

  return (
    <WrapperTag
      ref={dockRef}
      onSubmit={
        onSubmit
          ? (e) => {
              setOpenMenu(null);
              onSubmit(e);
            }
          : undefined
      }
      className="relative z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-2 rounded-2xl sm:rounded-3xl border border-white/95 dark:border-slate-800 shadow-[0_22px_50px_-18px_rgba(79,70,229,0.22)] grid grid-cols-1 sm:grid-cols-12 gap-2"
    >
      {/* 1. ROLE / SKILL / COMPANY AUTOCOMPLETE */}
      <div
        className={`relative ${
          showJobType ? 'sm:col-span-4' : 'sm:col-span-6'
        }`}
      >
        <div
          className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl transition-all border ${
            openMenu === 'keyword'
              ? 'bg-white dark:bg-slate-900 border-indigo-400 ring-2 ring-indigo-500/15'
              : 'bg-slate-50/85 dark:bg-slate-950/60 border-transparent hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
          }`}
        >
          <Search className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <input
            type="text"
            value={keyword}
            onFocus={() => setOpenMenu('keyword')}
            onChange={(e) => {
              onKeywordChange(e.target.value);
              setOpenMenu('keyword');
            }}
            onKeyDown={handleKeywordKeyDown}
            placeholder="Role, skill, or company..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          {keyword ? (
            <button
              type="button"
              onClick={() => {
                onKeywordChange('');
                setOpenMenu('keyword');
              }}
              className="p-0.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Clear keyword"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <ChevronDown
              onClick={() =>
                setOpenMenu((prev) => (prev === 'keyword' ? null : 'keyword'))
              }
              className={`w-3.5 h-3.5 text-slate-400 cursor-pointer shrink-0 transition-transform ${
                openMenu === 'keyword' ? 'rotate-180 text-indigo-500' : ''
              }`}
            />
          )}
        </div>

        {/* Floating Role / Skill / Company Dropdown */}
        {openMenu === 'keyword' && filteredKeywords.length > 0 && (
          <div className="absolute left-0 right-0 sm:w-[360px] mt-2 z-50 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-[0_24px_54px_-16px_rgba(15,23,42,0.24)] overflow-hidden text-left">
            <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>{keyword?.trim() ? 'Matching Suggestions' : 'Popular Roles, Skills & Teams'}</span>
              <span>↑↓ · Enter</span>
            </div>

            <ul className="max-h-64 overflow-y-auto py-1 divide-y divide-slate-50 dark:divide-slate-800/50">
              {filteredKeywords.map((item, idx) => {
                const Icon = getKindIcon(item.kind);
                const active = idx === kwIdx;
                return (
                  <li key={`${item.kind}-${item.label}`}>
                    <button
                      type="button"
                      onMouseEnter={() => setKwIdx(idx)}
                      onClick={() => {
                        onKeywordChange(item.label);
                        setOpenMenu(null);
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                        active
                          ? 'bg-indigo-50/90 dark:bg-indigo-950/70'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate">
                            <HighlightText text={item.label} query={keyword} />
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.sub}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${getKindBadgeStyle(
                          item.kind
                        )}`}
                      >
                        {item.kind}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* 2. CITY OR REMOTE SEARCHABLE DROPDOWN */}
      <div
        className={`relative ${
          showJobType ? 'sm:col-span-3' : 'sm:col-span-4'
        }`}
      >
        <div
          onClick={() => locationInputRef.current?.focus()}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl transition-all border cursor-text ${
            openMenu === 'location'
              ? 'bg-white dark:bg-slate-900 border-violet-400 ring-2 ring-violet-500/15'
              : 'bg-slate-50/85 dark:bg-slate-950/60 border-transparent hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
          }`}
        >
          <MapPin className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
          <input
            ref={locationInputRef}
            type="text"
            value={location}
            onFocus={() => setOpenMenu('location')}
            onChange={(e) => {
              onLocationChange(e.target.value);
              setOpenMenu('location');
            }}
            onKeyDown={handleLocationKeyDown}
            placeholder="City or Remote"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          {location ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onLocationChange('');
                setOpenMenu('location');
                locationInputRef.current?.focus();
              }}
              className="p-0.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Clear location"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <ChevronDown
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu((prev) => (prev === 'location' ? null : 'location'));
              }}
              className={`w-3.5 h-3.5 text-slate-400 cursor-pointer shrink-0 transition-transform ${
                openMenu === 'location' ? 'rotate-180 text-violet-500' : ''
              }`}
            />
          )}
        </div>

        {/* Floating City / Remote Dropdown Menu */}
        {openMenu === 'location' && (
          <div className="absolute left-0 right-0 sm:w-[320px] mt-2 z-50 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-[0_24px_54px_-16px_rgba(15,23,42,0.24)] overflow-hidden text-left">
            <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>{location?.trim() ? 'Matching Locations' : 'Tech Hubs & Remote'}</span>
              <span>Select City</span>
            </div>

            {filteredLocations.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                Press Enter to search in{' '}
                <span className="font-bold text-slate-900 dark:text-white">
                  &ldquo;{location}&rdquo;
                </span>
              </div>
            ) : (
              <ul className="max-h-64 overflow-y-auto py-1 divide-y divide-slate-50 dark:divide-slate-800/50">
                {filteredLocations.map((loc, idx) => {
                  const shortCity = loc.city.split(',')[0].trim();
                  const isSelected =
                    location?.trim().toLowerCase() === shortCity.toLowerCase() ||
                    location?.trim().toLowerCase() === loc.city.toLowerCase();
                  const active = idx === locIdx;

                  return (
                    <li key={loc.city}>
                      <button
                        type="button"
                        onMouseEnter={() => setLocIdx(idx)}
                        onClick={() => {
                          onLocationChange(shortCity);
                          setOpenMenu(null);
                        }}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition-colors ${
                          active
                            ? 'bg-violet-50/90 dark:bg-violet-950/60'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                              loc.isRemote
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'
                                : 'bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400'
                            }`}
                          >
                            {loc.isRemote ? (
                              <Globe className="w-4 h-4" />
                            ) : (
                              <MapPin className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate">
                              <HighlightText text={loc.city} query={location} />
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {loc.region}
                            </p>
                          </div>
                        </div>

                        {isSelected ? (
                          <Check className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                        ) : (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                              loc.isRemote
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {loc.tag}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* 3. CUSTOM EMPLOYMENT TYPE POPOVER DROPDOWN */}
      {showJobType && onJobTypeChange && (
        <div className="relative sm:col-span-3">
          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === 'type' ? null : 'type'))
            }
            className={`w-full h-full flex items-center justify-between gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all border ${
              openMenu === 'type'
                ? 'bg-white dark:bg-slate-900 border-indigo-400 ring-2 ring-indigo-500/15 text-slate-900 dark:text-white'
                : 'bg-slate-50/85 dark:bg-slate-950/60 border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
            }`}
          >
            <span className="flex items-center gap-2 truncate">
              <span className={`w-2 h-2 rounded-full shrink-0 ${activeTypeObj.dot}`} />
              <span className="truncate">{activeTypeObj.label}</span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                openMenu === 'type' ? 'rotate-180 text-indigo-500' : ''
              }`}
            />
          </button>

          {openMenu === 'type' && (
            <div className="absolute right-0 left-0 sm:left-auto sm:w-64 mt-2 z-50 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-[0_24px_54px_-16px_rgba(15,23,42,0.24)] overflow-hidden text-left">
              <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Employment Model
              </div>
              <ul className="py-1">
                {JOB_TYPES.map((t) => {
                  const selected = t.value === jobType;
                  return (
                    <li key={t.label}>
                      <button
                        type="button"
                        onClick={() => {
                          onJobTypeChange(t.value);
                          setOpenMenu(null);
                        }}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition-colors ${
                          selected
                            ? 'bg-indigo-50/90 dark:bg-indigo-950/70'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${t.dot}`} />
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {t.label}
                            </p>
                            <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                              {t.desc}
                            </p>
                          </div>
                        </div>
                        {selected && (
                          <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* 4. SUBMIT BUTTON OR FILTER ACTIONS */}
      <div className="sm:col-span-2 flex items-center gap-2">
        {onSubmit ? (
          <button
            type="submit"
            className="w-full h-full py-3 px-4 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:brightness-105 shadow-md hover:shadow-lg transition-all"
          >
            {submitLabel}
          </button>
        ) : (
          <>
            {onToggleMobileFilters && (
              <button
                type="button"
                onClick={onToggleMobileFilters}
                className="w-full lg:hidden inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
              </button>
            )}
            {hasActiveFilters && onReset && (
              <button
                type="button"
                onClick={onReset}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </>
        )}
      </div>
    </WrapperTag>
  );
}
