import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search, Sparkles, X } from 'lucide-react';
import { jobApi } from '../api/jobmoraApi';
import { parseSkillsList } from '../utils/formatters';

const SKILL_CATALOG = [
  // Backend & Languages
  { name: 'Java', category: 'Backend' },
  { name: 'Java 17', category: 'Backend' },
  { name: 'Spring Boot', category: 'Backend' },
  { name: 'Spring Security', category: 'Backend' },
  { name: 'Spring Data JPA', category: 'Backend' },
  { name: 'Hibernate', category: 'Backend' },
  { name: 'Microservices', category: 'Backend' },
  { name: 'REST API', category: 'Backend' },
  { name: 'GraphQL', category: 'Backend' },
  { name: 'JWT', category: 'Backend' },
  { name: 'Maven', category: 'Backend' },
  { name: 'Gradle', category: 'Backend' },
  { name: 'Node.js', category: 'Backend' },
  { name: 'Express.js', category: 'Backend' },
  { name: 'NestJS', category: 'Backend' },
  { name: 'Python', category: 'Backend' },
  { name: 'Django', category: 'Backend' },
  { name: 'FastAPI', category: 'Backend' },
  { name: 'Flask', category: 'Backend' },
  { name: 'Go (Golang)', category: 'Backend' },
  { name: 'C#', category: 'Backend' },
  { name: '.NET Core', category: 'Backend' },
  { name: 'C++', category: 'Backend' },
  { name: 'Rust', category: 'Backend' },
  { name: 'PHP', category: 'Backend' },
  { name: 'Laravel', category: 'Backend' },

  // Frontend & UI
  { name: 'React', category: 'Frontend' },
  { name: 'React 18', category: 'Frontend' },
  { name: 'Next.js', category: 'Frontend' },
  { name: 'JavaScript', category: 'Frontend' },
  { name: 'TypeScript', category: 'Frontend' },
  { name: 'Tailwind CSS', category: 'Frontend' },
  { name: 'HTML5', category: 'Frontend' },
  { name: 'CSS3', category: 'Frontend' },
  { name: 'Redux Toolkit', category: 'Frontend' },
  { name: 'Vite', category: 'Frontend' },
  { name: 'Angular', category: 'Frontend' },
  { name: 'Vue.js', category: 'Frontend' },
  { name: 'Material UI', category: 'Frontend' },
  { name: 'Bootstrap', category: 'Frontend' },

  // Databases & Messaging
  { name: 'MySQL', category: 'Database' },
  { name: 'PostgreSQL', category: 'Database' },
  { name: 'SQL', category: 'Database' },
  { name: 'MongoDB', category: 'Database' },
  { name: 'Redis', category: 'Database' },
  { name: 'Oracle SQL', category: 'Database' },
  { name: 'Elasticsearch', category: 'Database' },
  { name: 'Apache Kafka', category: 'Messaging' },
  { name: 'RabbitMQ', category: 'Messaging' },

  // Cloud & DevOps
  { name: 'Docker', category: 'Cloud & DevOps' },
  { name: 'Kubernetes', category: 'Cloud & DevOps' },
  { name: 'AWS', category: 'Cloud & DevOps' },
  { name: 'Microsoft Azure', category: 'Cloud & DevOps' },
  { name: 'Google Cloud (GCP)', category: 'Cloud & DevOps' },
  { name: 'Terraform', category: 'Cloud & DevOps' },
  { name: 'CI/CD', category: 'Cloud & DevOps' },
  { name: 'GitHub Actions', category: 'Cloud & DevOps' },
  { name: 'Jenkins', category: 'Cloud & DevOps' },
  { name: 'Linux', category: 'Cloud & DevOps' },
  { name: 'Nginx', category: 'Cloud & DevOps' },
  { name: 'Git', category: 'Cloud & DevOps' },
  { name: 'Prometheus', category: 'Cloud & DevOps' },
  { name: 'Grafana', category: 'Cloud & DevOps' },

  // Testing & QA (Matches typing "Test..." immediately!)
  { name: 'Software Testing', category: 'Testing & QA' },
  { name: 'Automation Testing', category: 'Testing & QA' },
  { name: 'Manual Testing', category: 'Testing & QA' },
  { name: 'API Testing', category: 'Testing & QA' },
  { name: 'Unit Testing', category: 'Testing & QA' },
  { name: 'Performance Testing', category: 'Testing & QA' },
  { name: 'TestNG', category: 'Testing & QA' },
  { name: 'JUnit', category: 'Testing & QA' },
  { name: 'Mockito', category: 'Testing & QA' },
  { name: 'Selenium', category: 'Testing & QA' },
  { name: 'Playwright', category: 'Testing & QA' },
  { name: 'Cypress', category: 'Testing & QA' },
  { name: 'Jest', category: 'Testing & QA' },
  { name: 'Postman', category: 'Testing & QA' },
  { name: 'JMeter', category: 'Testing & QA' },

  // Data, Analytics & AI
  { name: 'Data Analysis', category: 'Data & AI' },
  { name: 'Data Structures', category: 'CS Core' },
  { name: 'Algorithms', category: 'CS Core' },
  { name: 'System Design', category: 'CS Core' },
  { name: 'Power BI', category: 'Data & AI' },
  { name: 'Tableau', category: 'Data & AI' },
  { name: 'Excel', category: 'Data & AI' },
  { name: 'Pandas', category: 'Data & AI' },
  { name: 'NumPy', category: 'Data & AI' },
  { name: 'Machine Learning', category: 'Data & AI' },
  { name: 'Deep Learning', category: 'Data & AI' },
  { name: 'PyTorch', category: 'Data & AI' },
  { name: 'TensorFlow', category: 'Data & AI' },
  { name: 'Generative AI / LLMs', category: 'Data & AI' },
  { name: 'Apache Spark', category: 'Data & AI' },

  // Mobile, Design & Product
  { name: 'Flutter', category: 'Mobile' },
  { name: 'Dart', category: 'Mobile' },
  { name: 'React Native', category: 'Mobile' },
  { name: 'Android', category: 'Mobile' },
  { name: 'Kotlin', category: 'Mobile' },
  { name: 'Swift / iOS', category: 'Mobile' },
  { name: 'Figma', category: 'Design' },
  { name: 'UI/UX', category: 'Design' },
  { name: 'Design Systems', category: 'Design' },
  { name: 'Prototyping', category: 'Design' },
  { name: 'Agile / Scrum', category: 'Product' },
  { name: 'Product Management', category: 'Product' },
  { name: 'Technical Writing', category: 'Product' },
];

let cachedDynamicSkills = null;

function HighlightMatch({ text, query }) {
  if (!query.trim()) return <>{text}</>;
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

export default function SkillAutocompleteInput({
  label = 'Skills',
  required = false,
  skills = [],
  onChange,
  error = '',
  placeholder = 'Search & select skills (e.g. Java, React, Testing, SQL...)',
}) {
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [extraSkills, setExtraSkills] = useState(cachedDynamicSkills || []);

  // Merge live job skills from backend once so every platform job skill is searchable too.
  useEffect(() => {
    if (cachedDynamicSkills) return;
    let active = true;
    jobApi
      .searchJobs({ page: 0, size: 30 })
      .then((page) => {
        const discovered = [];
        (page?.content || []).forEach((job) => {
          parseSkillsList(job.skills).forEach((sk) => {
            discovered.push({ name: sk, category: 'Live Job Skill' });
          });
        });
        cachedDynamicSkills = discovered;
        if (active) setExtraSkills(discovered);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const allCatalog = useMemo(() => {
    const seen = new Set();
    const merged = [];
    [...SKILL_CATALOG, ...extraSkills].forEach((item) => {
      const key = item.name.trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      merged.push(item);
    });
    return merged;
  }, [extraSkills]);

  const selectedLowerSet = useMemo(
    () => new Set(skills.map((s) => s.toLowerCase())),
    [skills]
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const available = allCatalog.filter((item) => !selectedLowerSet.has(item.name.toLowerCase()));

    if (!q) {
      return available.slice(0, 10);
    }

    const startsWith = [];
    const contains = [];
    available.forEach((item) => {
      const lower = item.name.toLowerCase();
      const catLower = item.category.toLowerCase();
      if (lower.startsWith(q)) {
        startsWith.push(item);
      } else if (lower.includes(q) || catLower.includes(q)) {
        contains.push(item);
      }
    });

    return [...startsWith, ...contains].slice(0, 10);
  }, [allCatalog, selectedLowerSet, query]);

  const trimmedCustom = query.trim().replace(/,$/, '').trim();
  const exactExistsInCatalogOrSelected =
    !trimmedCustom ||
    selectedLowerSet.has(trimmedCustom.toLowerCase()) ||
    suggestions.some((s) => s.name.toLowerCase() === trimmedCustom.toLowerCase());

  const showCustomOption = Boolean(trimmedCustom && !exactExistsInCatalogOrSelected);
  const totalMenuRows = suggestions.length + (showCustomOption ? 1 : 0);

  useEffect(() => {
    setHighlightIdx(0);
  }, [query, open]);

  const addSkill = (rawName) => {
    const cleaned = rawName.trim().replace(/,$/, '').trim();
    if (!cleaned) return;
    if (!selectedLowerSet.has(cleaned.toLowerCase())) {
      onChange([...skills, cleaned]);
    }
    setQuery('');
    setOpen(true);
    inputRef.current?.focus();
  };

  const removeSkill = (target) => {
    onChange(skills.filter((s) => s !== target));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      if (totalMenuRows > 0) {
        setHighlightIdx((prev) => (prev + 1) % totalMenuRows);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (totalMenuRows > 0) {
        setHighlightIdx((prev) => (prev - 1 + totalMenuRows) % totalMenuRows);
      }
    } else if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (open && suggestions[highlightIdx]) {
        addSkill(suggestions[highlightIdx].name);
      } else if (trimmedCustom) {
        addSkill(trimmedCustom);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Backspace' && !query && skills.length > 0) {
      onChange(skills.slice(0, -1));
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {label && (
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}{' '}
          <span className="text-xs font-normal text-slate-400">
            (type to search dropdown or press Enter)
          </span>
        </label>
      )}

      {/* Selected Chips + Search Input Box */}
      <div
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
        className={`p-2.5 rounded-xl border bg-white dark:bg-slate-900 flex flex-wrap items-center gap-2 transition-all cursor-text ${
          error
            ? 'border-rose-400 focus-within:ring-2 focus-within:ring-rose-500/25'
            : open
            ? 'border-indigo-500 ring-2 ring-indigo-500/20'
            : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'
        }`}
      >
        {skills.map((skill) => (
          <span
            key={skill}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800"
          >
            {skill}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeSkill(skill);
              }}
              className="text-indigo-400 hover:text-rose-500 transition-colors"
              aria-label={`Remove ${skill}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
        ))}

        <div className="flex items-center gap-1.5 flex-1 min-w-[190px]">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={skills.length === 0 ? placeholder : 'Search to add another skill...'}
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none py-1"
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              setOpen((prev) => !prev);
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Toggle skill suggestions"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Floating Searchable Dropdown Menu */}
      {open && totalMenuRows > 0 && (
        <div className="absolute left-0 right-0 mt-2 z-50 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.22)] overflow-hidden">
          <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-indigo-500" />
              {query.trim() ? `Matching skills for "${query.trim()}"` : 'Popular Engineering Skills'}
            </span>
            <span>↑↓ Navigate · Enter Select</span>
          </div>

          <ul className="max-h-60 overflow-y-auto py-1 divide-y divide-slate-50 dark:divide-slate-800/60">
            {suggestions.map((item, idx) => {
              const isHighlighted = idx === highlightIdx;
              return (
                <li key={item.name}>
                  <button
                    type="button"
                    onMouseEnter={() => setHighlightIdx(idx)}
                    onClick={() => addSkill(item.name)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left text-sm transition-colors ${
                      isHighlighted
                        ? 'bg-indigo-50/90 dark:bg-indigo-950/70 text-indigo-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="font-semibold flex items-center gap-2">
                      <Plus
                        className={`w-3.5 h-3.5 ${
                          isHighlighted ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                        }`}
                      />
                      <HighlightMatch text={item.name} query={query} />
                    </span>

                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                      {item.category}
                    </span>
                  </button>
                </li>
              );
            })}

            {showCustomOption && (
              <li>
                <button
                  type="button"
                  onMouseEnter={() => setHighlightIdx(suggestions.length)}
                  onClick={() => addSkill(trimmedCustom)}
                  className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left text-sm transition-colors ${
                    highlightIdx === suggestions.length
                      ? 'bg-indigo-50/90 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
                      : 'text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="font-bold flex items-center gap-2">
                    <Check className="w-3.5 h-3.5" />
                    Add custom skill &ldquo;{trimmedCustom}&rdquo;
                  </span>
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider opacity-75">
                    Custom
                  </span>
                </button>
              </li>
            )}
          </ul>
        </div>
      )}

      {error && (
        <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </div>
  );
}
