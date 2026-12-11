import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  RotateCcw,
  Save,
  Square,
  Star,
  UploadCloud,
  Video,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { recruiterApi, videoInterviewApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';
import { Skeleton } from '../components/Skeleton';
import { resolveResumeUrl } from '../utils/formatters';

export default function VideoInterviewStudioPage() {
  const { id } = useParams();
  const { role } = useAuth();

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeQ, setActiveQ] = useState(0);

  // Candidate Camera & MediaRecorder State
  const [cameraReady, setCameraReady] = useState(false);
  const [permissionError, setPermissionError] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [retakeUsedMap, setRetakeUsedMap] = useState({});
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  // Recruiter Rating State
  const [rating, setRating] = useState(5);
  const [notes, setNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const liveVideoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      try {
        setLoading(true);
        const data = await videoInterviewApi.getById(id);
        if (!active) return;
        setInterview(data);
        if (data.recruiterRating) setRating(data.recruiterRating);
        if (data.recruiterNotes) setNotes(data.recruiterNotes);
      } catch (err) {
        if (active) toast.error(extractErrorMessage(err, 'Could not load video interview'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
      stopCameraStream();
    };
  }, [id]);

  const stopCameraStream = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  const enableCamera = async () => {
    setPermissionError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setCameraReady(true);
      setTimeout(() => {
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setPermissionError(
        'Camera and microphone permission denied or unavailable. Please enable camera access in your browser.'
      );
    }
  };

  const beginCountdownAndRecord = () => {
    if (!streamRef.current) {
      toast.error('Enable your camera preview first');
      return;
    }
    setCountdown(3);
    let c = 3;
    const cd = setInterval(() => {
      c -= 1;
      setCountdown(c);
      if (c <= 0) {
        clearInterval(cd);
        startMediaRecorder();
      }
    }, 1000);
  };

  const startMediaRecorder = () => {
    chunksRef.current = [];
    setRecordedBlob(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setElapsedSec(0);

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
      ? 'video/webm;codecs=vp8,opus'
      : 'video/webm';
    const recorder = new MediaRecorder(streamRef.current, { mimeType });

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setRecordedBlob(blob);
      setPreviewUrl(URL.createObjectURL(blob));
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    };

    recorderRef.current = recorder;
    recorder.start(500);
    setRecording(true);

    timerRef.current = setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= 120) {
          if (recorderRef.current && recorderRef.current.state === 'recording') {
            recorderRef.current.stop();
          }
          return 120;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const handleRetakeOnce = () => {
    if (retakeUsedMap[activeQ]) {
      toast.error('Retake already used for this question');
      return;
    }
    setRetakeUsedMap((prev) => ({ ...prev, [activeQ]: true }));
    setRecordedBlob(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setElapsedSec(0);
    toast('Retake unlocked (1 of 1). Click Start Recording when ready.');
  };

  const handleUploadAnswer = async () => {
    if (!recordedBlob) return;
    try {
      setUploading(true);
      setUploadPct(0);
      const updated = await videoInterviewApi.uploadAnswer(interview.id, {
        questionIndex: activeQ,
        durationSeconds: Math.max(1, elapsedSec),
        file: recordedBlob,
        onProgress: setUploadPct,
      });
      setInterview(updated);
      setRecordedBlob(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
      toast.success(`Uploaded video answer for Question ${activeQ + 1}!`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to upload video answer'));
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const handleSaveRecruiterReview = async (e) => {
    e.preventDefault();
    try {
      setSavingReview(true);
      const updated = await recruiterApi.reviewVideoInterview(interview.id, {
        rating,
        notes,
      });
      setInterview(updated);
      toast.success('Evaluation saved! Candidate has been notified.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not save review'));
    } finally {
      setSavingReview(false);
    }
  };

  if (loading || !interview) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 space-y-6">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const questions = interview.questions || [];
  const existingAnswerMap = {};
  (interview.answers || []).forEach((a) => {
    existingAnswerMap[a.questionIndex] = a;
  });
  const activeSavedClip = existingAnswerMap[activeQ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/interviews"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Video Interviews
      </Link>

      {/* Header */}
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {interview.jobTitle} — {interview.companyName}
            </h1>
            <Badge variant="indigo">{interview.status}</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Candidate: {interview.candidateName} • Max 2 mins (120s) per question
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Question List */}
        <Card className="lg:col-span-4 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Interview Prompts ({questions.length})
          </h2>
          <div className="space-y-2">
            {questions.map((q, idx) => {
              const answered = Boolean(existingAnswerMap[idx]);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveQ(idx);
                    setRecordedBlob(null);
                    setPreviewUrl('');
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start justify-between gap-2 ${
                    activeQ === idx
                      ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/70'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="text-xs">
                    <span className="font-extrabold text-indigo-600 dark:text-indigo-400 block">
                      Question {idx + 1}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 line-clamp-2 mt-0.5">
                      {q}
                    </span>
                  </div>
                  {answered && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Right Recording Studio (Candidate) or Playback & Review Studio (Recruiter) */}
        <div className="lg:col-span-8 space-y-6">
          <Card className="p-6 space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Question {activeQ + 1} of {questions.length}
              </span>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1">
                {questions[activeQ]}
              </h3>
            </div>

            {/* Uploaded Clip Player (if already uploaded) */}
            {activeSavedClip && !previewUrl && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Uploaded Clip ({activeSavedClip.durationSeconds}s)
                </p>
                <video
                  key={activeSavedClip.videoUrl}
                  src={resolveResumeUrl(activeSavedClip.videoUrl)}
                  controls
                  className="w-full rounded-2xl bg-slate-950 aspect-video"
                />
              </div>
            )}

            {/* Candidate Camera Recorder Controls */}
            {role === 'JOB_SEEKER' && interview.status !== 'REVIEWED' && (
              <div className="space-y-4">
                {permissionError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                    {permissionError}
                  </div>
                )}

                {previewUrl ? (
                  <div className="space-y-3">
                    <video
                      src={previewUrl}
                      controls
                      className="w-full rounded-2xl bg-slate-950 aspect-video"
                    />

                    {uploading && (
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-brand-gradient transition-all"
                          style={{ width: `${Math.max(10, uploadPct)}%` }}
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        variant="primary"
                        size="sm"
                        icon={UploadCloud}
                        loading={uploading}
                        onClick={handleUploadAnswer}
                      >
                        Upload Answer ({elapsedSec}s)
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        icon={RotateCcw}
                        disabled={Boolean(retakeUsedMap[activeQ]) || uploading}
                        onClick={handleRetakeOnce}
                      >
                        {retakeUsedMap[activeQ] ? 'Retake Used' : 'Retake Once'}
                      </Button>
                    </div>
                  </div>
                ) : !cameraReady ? (
                  <Button variant="primary" size="sm" icon={Camera} onClick={enableCamera}>
                    Enable Camera &amp; Microphone Preview
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video">
                      <video
                        ref={liveVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      {countdown > 0 && (
                        <div className="absolute inset-0 bg-slate-950/70 flex items-center justify-center text-5xl font-extrabold text-white">
                          {countdown}
                        </div>
                      )}
                      {recording && (
                        <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 animate-pulse">
                          <span className="w-2 h-2 rounded-full bg-white" />
                          REC {elapsedSec}s / 120s
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {!recording ? (
                        <Button
                          variant="primary"
                          size="sm"
                          icon={Video}
                          disabled={countdown > 0}
                          onClick={beginCountdownAndRecord}
                        >
                          {activeSavedClip ? 'Record Replacement Clip' : 'Start Recording (3-2-1)'}
                        </Button>
                      ) : (
                        <Button variant="danger" size="sm" icon={Square} onClick={stopRecording}>
                          Stop Recording
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {role === 'RECRUITER' && !activeSavedClip && (
              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-center text-xs text-slate-500">
                Candidate has not uploaded a video clip for Question {activeQ + 1} yet.
              </div>
            )}
          </Card>

          {/* Recruiter Rating & Notes Panel */}
          {role === 'RECRUITER' && (
            <Card className="p-6">
              <form onSubmit={handleSaveRecruiterReview} className="space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Recruiter Evaluation &amp; Rating
                </h3>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1.5 rounded-lg hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 ml-2">
                    {rating} out of 5 stars
                  </span>
                </div>

                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Write hiring team notes on communication, technical clarity, and culture fit..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm p-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />

                <Button type="submit" variant="primary" size="sm" icon={Save} loading={savingReview}>
                  Save Rating &amp; Notes
                </Button>
              </form>
            </Card>
          )}

          {/* Candidate View of Recruiter Feedback (once reviewed) */}
          {role === 'JOB_SEEKER' && interview.status === 'REVIEWED' && (
            <Card className="p-6 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Recruiter Evaluation
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-500">
                  <Star className="w-4 h-4 fill-amber-400" />
                  {interview.recruiterRating} / 5
                </span>
              </div>
              {interview.recruiterNotes && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {interview.recruiterNotes}
                </p>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
