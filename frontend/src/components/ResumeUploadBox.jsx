import { useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { fileApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { extractResumeDisplayName, resolveResumeUrl } from '../utils/formatters';

const ALLOWED_EXT = ['.pdf', '.doc', '.docx'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export default function ResumeUploadBox({
  label = 'Resume Document (PDF, DOC, DOCX)',
  required = false,
  resumeUrl = '',
  resumeFileName = '',
  saveToProfile = true,
  onUploaded,
  error = '',
  compact = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [localError, setLocalError] = useState('');

  const handleFileSelection = async (file) => {
    if (!file) return;
    setLocalError('');

    const lower = file.name.toLowerCase();
    const isAllowed = ALLOWED_EXT.some((ext) => lower.endsWith(ext));
    if (!isAllowed) {
      const msg = 'Only PDF, DOC, or DOCX resume files are supported.';
      setLocalError(msg);
      toast.error(msg);
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      const msg = 'File size exceeds 10 MB limit.';
      setLocalError(msg);
      toast.error(msg);
      return;
    }

    try {
      setUploading(true);
      setProgress(10);
      const result = await fileApi.uploadResume(file, {
        saveToProfile,
        onProgress: setProgress,
      });
      onUploaded?.(result);
      toast.success(`Uploaded "${result.resumeFileName}"`);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to upload resume document');
      setLocalError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) handleFileSelection(droppedFile);
  };

  const displayError = localError || error;
  const isLegacyPlaceholder = Boolean(resumeUrl && resumeUrl.includes('example.com/'));
  const hasResume = Boolean(resumeUrl?.trim()) && !isLegacyPlaceholder;
  const displayName = extractResumeDisplayName(resumeUrl, resumeFileName);
  const fullDownloadUrl = resolveResumeUrl(resumeUrl);

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => handleFileSelection(e.target.files?.[0])}
      />

      {hasResume && !uploading ? (
        <div className="p-3.5 rounded-2xl border border-emerald-200/90 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-sm">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                <span className="truncate">{displayName}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              </p>
              <a
                href={fullDownloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline mt-0.5"
              >
                Preview / Download Document
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Replace File
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center ${
            compact ? 'p-4' : 'p-6'
          } ${
            dragging
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
              : displayError
              ? 'border-rose-400 bg-rose-50/40 dark:bg-rose-950/20'
              : 'border-slate-300 dark:border-slate-700 bg-white/75 hover:bg-white dark:bg-slate-900/70 dark:hover:bg-slate-900 hover:border-indigo-400'
          }`}
        >
          {uploading ? (
            <div className="space-y-2.5 py-1">
              <Loader2 className="w-6 h-6 text-indigo-600 dark:text-indigo-400 animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Uploading resume... {progress}%
              </p>
              <div className="max-w-xs mx-auto h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-brand-gradient transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="w-10 h-10 mx-auto rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <UploadCloud className="w-5 h-5" />
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                Click to upload or drag &amp; drop your resume
              </p>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                PDF, DOC, or DOCX (Max 10 MB)
              </p>
            </div>
          )}
        </div>
      )}

      {displayError && (
        <p className="mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
          {displayError}
        </p>
      )}
    </div>
  );
}
