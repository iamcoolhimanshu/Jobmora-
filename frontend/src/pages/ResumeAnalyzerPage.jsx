import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileSearch,
  FileText,
  History,
  Lightbulb,
  Sparkles,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { jobApi, resumeAnalyzerApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { Skeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { formatRelativeTime, resolveResumeUrl } from '../utils/formatters';

export default function ResumeAnalyzerPage() {
  const { user, updateUserState } = useAuth();
  const fileInputRef = useRef(null);

  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  const [activeReport, setActiveReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        setLoadingHistory(true);
        const [hist, jobsPage] = await Promise.all([
          resumeAnalyzerApi.getHistory(),
          jobApi.searchJobs({ page: 0, size: 30 }),
        ]);
        if (!active) return;
        const list = Array.isArray(hist) ? hist : [];
        setHistory(list);
        if (list.length > 0) {
          setActiveReport(list[0]);
        }
        setJobs(jobsPage?.content || []);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Could not load resume analyzer history'));
      } finally {
        if (active) setLoadingHistory(false);
      }
    }
    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const processPdfFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      toast.error('Please upload a PDF document (.pdf)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Resume PDF must be 5 MB or smaller');
      return;
    }

    try {
      setAnalyzing(true);
      setUploadPct(0);
      const report = await resumeAnalyzerApi.analyze(file, {
        jobId: selectedJobId ? Number(selectedJobId) : null,
        onProgress: setUploadPct,
      });
      setActiveReport(report);
      setHistory((prev) => [report, ...prev]);
      if (user) {
        updateUserState({
          ...user,
          resumeUrl: report.resumeUrl,
          resumeFileName: report.fileName,
        });
      }
      toast.success(`ATS analysis complete: ${report.atsScore}/100!`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Resume analysis failed'));
    } finally {
      setAnalyzing(false);
      setUploadPct(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) processPdfFile(dropped);
  };

  const score = activeReport?.atsScore ?? 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const scoreColor =
    score >= 75 ? 'text-emerald-500' : score >= 50 ? 'text-indigo-500' : 'text-amber-500';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          <Sparkles className="w-3.5 h-3.5" />
          PDFBox + AI ATS Scanner
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
          ATS Resume Analyzer
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Upload your PDF resume (up to 5 MB) to audit section structure, missing job keywords, and tailored AI improvements.
        </p>
      </div>

      {/* Upload + Target Role Selector Card */}
      <Card className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Benchmark Against Target Opening (Optional)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Leave blank to score against your own profile skills, or pick an open job to check exact keyword alignment.
            </p>
          </div>

          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="w-full sm:w-80 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            <option value="">Match against My Profile Skills</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} — {j.company?.name}
              </option>
            ))}
          </select>
        </div>

        {/* Drag and Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !analyzing && fileInputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
            dragOver
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/50 hover:border-indigo-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => processPdfFile(e.target.files?.[0])}
          />

          <div className="w-12 h-12 rounded-2xl bg-brand-gradient text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
            <UploadCloud className="w-6 h-6" />
          </div>

          {analyzing ? (
            <div className="max-w-xs mx-auto space-y-2">
              <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                Extracting text &amp; running ATS evaluation... ({uploadPct}%)
              </p>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-brand-gradient rounded-full transition-all"
                  style={{ width: `${Math.max(15, uploadPct)}%` }}
                />
              </div>
            </div>
          ) : (
            <>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Drag &amp; drop your PDF resume here, or click to browse
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                PDF only • Max 5 MB • Automatically updates your profile resume
              </p>
              <div className="mt-4">
                <Button type="button" variant="primary" size="sm" icon={FileSearch}>
                  Select PDF &amp; Analyze
                </Button>
              </div>
            </>
          )}
        </div>
      </Card>

      {/* Active ATS Report */}
      {loadingHistory ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            <Skeleton className="h-80 w-full" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-80 w-full" />
          </div>
        </div>
      ) : !activeReport ? (
        <EmptyState
          icon={FileText}
          title="No resume analyzed yet"
          description="Upload your PDF resume above to receive an instant 0–100 ATS score, section checklist, and 5 tailored improvements."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Detailed Breakdown */}
          <div className="lg:col-span-8 space-y-6">
            {/* Score Ring Header */}
            <Card className="p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    strokeWidth="10"
                    className="stroke-slate-200 dark:stroke-slate-800"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    strokeWidth="10"
                    strokeLinecap="round"
                    stroke="currentColor"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    className={`${scoreColor} transition-all duration-700`}
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {score}
                  </span>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    ATS / 100
                  </span>
                </div>
              </div>

              <div className="flex-1 text-center sm:text-left space-y-2">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <Badge variant={score >= 75 ? 'emerald' : score >= 50 ? 'indigo' : 'amber'}>
                    {score >= 75
                      ? 'Strong ATS Fit'
                      : score >= 50
                      ? 'Moderate ATS Fit'
                      : 'Needs Optimization'}
                  </Badge>
                  {activeReport.targetJobTitle && (
                    <Badge variant="violet">Target: {activeReport.targetJobTitle}</Badge>
                  )}
                </div>

                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {activeReport.fileName || 'Uploaded_Resume.pdf'}
                </h2>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Analyzed {formatRelativeTime(activeReport.createdAt)}
                </p>

                {activeReport.resumeUrl && (
                  <a
                    href={resolveResumeUrl(activeReport.resumeUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline pt-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Preview Stored PDF
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </Card>

            {/* Found & Missing Keywords */}
            <Card className="p-6 space-y-5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-2.5">
                  Matched Keywords ({activeReport.foundKeywords?.length || 0})
                </h3>
                {activeReport.foundKeywords?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {activeReport.foundKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {kw}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No target keywords detected in this PDF.</p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-2.5">
                  Missing Target Keywords ({activeReport.missingKeywords?.length || 0})
                </h3>
                {activeReport.missingKeywords?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {activeReport.missingKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        {kw}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                    100% of target keywords were found in your resume!
                  </p>
                )}
              </div>
            </Card>

            {/* 6-Section Checklist */}
            <Card className="p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                ATS Section Structure Audit
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.entries(activeReport.sections || {}).map(([secName, present]) => (
                  <div
                    key={secName}
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs font-bold ${
                      present
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                        : 'bg-rose-50/70 border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-300'
                    }`}
                  >
                    <span>{secName}</span>
                    {present ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500" />
                    )}
                  </div>
                ))}
              </div>
            </Card>

            {/* 5 AI Improvement Suggestions */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  5 Tailored Improvement Suggestions
                </h3>
              </div>
              <div className="space-y-2.5">
                {(activeReport.suggestions || []).map((tip, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
                  >
                    <span className="w-5 h-5 rounded-full bg-brand-gradient text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{tip}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Right Past Analyses History Sidebar */}
          <aside className="lg:col-span-4">
            <Card className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Scan History ({history.length})
                </h3>
              </div>

              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {history.map((item) => {
                  const selected = activeReport?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveReport(item)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/70'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {item.fileName || 'Resume.pdf'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.targetJobTitle
                            ? `vs ${item.targetJobTitle}`
                            : 'vs Profile Skills'}{' '}
                          • {formatRelativeTime(item.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold shrink-0 ${
                          item.atsScore >= 75
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                        }`}
                      >
                        {item.atsScore}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
