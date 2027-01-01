import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Copy,
  Download,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { certificateApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import Button from '../components/Button';
import Card from '../components/Card';
import JobmoraLogo from '../components/JobmoraLogo';
import { Skeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';

export default function CertificatePage() {
  const { code } = useParams();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadCert() {
      try {
        setLoading(true);
        setError('');
        const data = await certificateApi.verifyByCode(code);
        if (active) setCert(data);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Certificate not found or invalid ID'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCert();
    return () => {
      active = false;
    };
  }, [code]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Verification link copied to clipboard!');
    } catch {
      toast.error('Could not copy link');
    }
  };

  const handleDownloadPng = () => {
    if (!cert) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1050;
    const ctx = canvas.getContext('2d');

    // Crisp off-white paper background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 1600, 1050);

    // Subtle top accent bar (HackerRank-inspired emerald -> indigo)
    const topGrad = ctx.createLinearGradient(0, 0, 1600, 0);
    topGrad.addColorStop(0, '#10B981');
    topGrad.addColorStop(0.5, '#4F46E5');
    topGrad.addColorStop(1, '#7C3AED');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, 1600, 22);

    // Outer & inner classic certificate frames
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 56, 1504, 940);
    ctx.strokeStyle = '#4F46E5';
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 72, 1472, 908);

    // Brand Header
    ctx.fillStyle = '#4F46E5';
    ctx.font = 'bold 34px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JOBMORA', 800, 165);

    ctx.fillStyle = '#0F172A';
    ctx.font = '800 50px Georgia, serif';
    ctx.fillText('CERTIFICATE OF ACCOMPLISHMENT', 800, 245);

    // Divider line
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(540, 282);
    ctx.lineTo(1060, 282);
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '26px Inter, sans-serif';
    ctx.fillText('This is to certify that', 800, 360);

    // Candidate Name
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 68px Georgia, serif';
    ctx.fillText(cert.candidateName || 'Candidate', 800, 455);

    ctx.fillStyle = '#475569';
    ctx.font = '26px Inter, sans-serif';
    ctx.fillText('has successfully completed the Jobmora Skill Certification Test with a', 800, 530);

    // Score & Skill Highlight
    ctx.fillStyle = '#059669';
    ctx.font = 'bold 34px Inter, sans-serif';
    ctx.fillText(`${cert.scorePercent}% PERFECT SCORE IN ${cert.skill.toUpperCase()} (${cert.level})`, 800, 605);

    // Gold/Emerald Verification Seal Circle
    ctx.beginPath();
    ctx.arc(800, 745, 62, 0, Math.PI * 2);
    ctx.fillStyle = '#FEF3C7';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#D97706';
    ctx.stroke();

    ctx.fillStyle = '#B45309';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillText('100%', 800, 742);
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText('VERIFIED', 800, 768);

    // Footer Metadata
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '20px Inter, sans-serif';
    ctx.fillText(`Issued: ${new Date(cert.issuedAt).toLocaleDateString()}`, 130, 860);
    ctx.fillText(`Certificate ID: ${cert.certificateCode}`, 130, 895);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.font = 'italic bold 28px Georgia, serif';
    ctx.fillText('Jobmora Assessment Board', 1470, 860);
    ctx.fillStyle = '#64748B';
    ctx.font = '18px Inter, sans-serif';
    ctx.fillText('Verified Technical Credential', 1470, 895);

    const link = document.createElement('a');
    link.download = `Jobmora_Certificate_${cert.skill.replace(/\s+/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    toast.success('Certificate PNG downloaded!');
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-[520px] w-full" />
      </div>
    );
  }

  if (error || !cert) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon={Award}
          title="Certificate Not Found"
          description={error || 'This certificate verification ID could not be found.'}
          actionLabel="Back to Skill Tests"
          onAction={() => (window.location.href = '/skills')}
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Top Action Bar (hidden when printing to PDF) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to="/skills"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Skill Assessments
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" icon={Copy} onClick={handleCopyLink}>
            Copy Share Link
          </Button>
          <Button variant="outline" size="sm" icon={Printer} onClick={() => window.print()}>
            Print / Save PDF
          </Button>
          <Button variant="primary" size="sm" icon={Download} onClick={handleDownloadPng}>
            Download PNG
          </Button>
        </div>
      </div>

      {/* HackerRank-Style Certificate Card */}
      <Card className="overflow-hidden bg-white dark:bg-slate-950 border-2 border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Top Emerald -> Indigo -> Violet Ribbon */}
        <div className="h-3 w-full bg-gradient-to-r from-emerald-500 via-indigo-600 to-violet-600" />

        <div className="p-6 sm:p-12">
          <div className="relative border-2 border-indigo-200/80 dark:border-indigo-900/70 rounded-2xl p-6 sm:p-12 text-center space-y-6 overflow-hidden">
            {/* Subtle Corner Accents */}
            <div className="absolute top-0 left-0 w-16 h-16 border-t-4 border-l-4 border-emerald-500 rounded-tl-xl pointer-events-none" />
            <div className="absolute top-0 right-0 w-16 h-16 border-t-4 border-r-4 border-indigo-600 rounded-tr-xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-16 h-16 border-b-4 border-l-4 border-indigo-600 rounded-bl-xl pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-16 h-16 border-b-4 border-r-4 border-emerald-500 rounded-br-xl pointer-events-none" />

            {/* Brand Crest */}
            <div className="flex items-center justify-center gap-2.5">
              <JobmoraLogo size={38} className="rounded-xl shadow-md" />
              <span className="jm-font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Job<span className="text-indigo-600 dark:text-indigo-400">mora</span>
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-[0.28em] text-emerald-600 dark:text-emerald-400">
                Verified Technical Credential
              </p>
              <h1 className="text-2xl sm:text-4xl font-serif font-extrabold tracking-wide text-slate-900 dark:text-white">
                CERTIFICATE OF ACCOMPLISHMENT
              </h1>
            </div>

            <div className="w-40 h-0.5 bg-slate-200 dark:bg-slate-800 mx-auto" />

            <div className="space-y-3 py-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                This is to certify that
              </p>
              <h2 className="text-3xl sm:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight">
                {cert.candidateName}
              </h2>
              {cert.candidateHeadline && (
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {cert.candidateHeadline}
                </p>
              )}
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 pt-2">
                has successfully passed the Jobmora Skill Certification Assessment in
              </p>
              <div className="inline-flex flex-wrap items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800">
                <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-lg sm:text-xl font-extrabold text-emerald-800 dark:text-emerald-200">
                  {cert.skill} ({cert.level})
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-600 text-white">
                  {cert.scorePercent}% Score
                </span>
              </div>
            </div>

            {/* Gold Seal + Verification Metadata Footer */}
            <div className="pt-8 mt-6 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 items-center gap-6 text-left">
              <div className="text-center sm:text-left space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Certificate ID
                </p>
                <p className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                  {cert.certificateCode}
                </p>
                <p className="text-[11px] text-slate-500">
                  Issued {new Date(cert.issuedAt).toLocaleDateString()}
                </p>
              </div>

              {/* Center Gold Medallion Seal */}
              <div className="flex flex-col items-center justify-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 p-1 shadow-lg">
                  <div className="w-full h-full rounded-full bg-amber-50 dark:bg-slate-900 flex flex-col items-center justify-center border-2 border-amber-500">
                    <ShieldCheck className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      100%
                    </span>
                  </div>
                </div>
                <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {cert.valid ? 'Authentic & Active' : 'Expired'}
                </span>
              </div>

              <div className="text-center sm:text-right space-y-1">
                <p className="text-lg font-serif italic font-bold text-slate-900 dark:text-white">
                  Jobmora Assessment Board
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Authorized Verification
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
