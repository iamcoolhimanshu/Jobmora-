import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
  MapPin,
  User,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../api/axiosClient';
import AuthSplitShell, { PasswordStrengthMeter } from '../components/AuthSplitShell';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('JOB_SEEKER');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [companyName, setCompanyName] = useState('');
  const [companyLocation, setCompanyLocation] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateField = (name, value) => {
    if (name === 'fullName') {
      if (!value.trim() || value.trim().length < 2) {
        return 'Full name must be at least 2 characters';
      }
    }
    if (name === 'email') {
      if (!value.trim()) return 'Email address is required';
      if (!/^\S+@\S+\.\S+$/.test(value.trim())) return 'Enter a valid email (e.g. priya@domain.com)';
    }
    if (name === 'password') {
      if (!value) return 'Password is required';
      if (value.length < 6) return 'Password must be at least 6 characters';
    }
    if (name === 'confirmPassword') {
      if (!value) return 'Please confirm your password';
      if (value !== password) return 'Passwords do not match';
    }
    if (name === 'companyName' && role === 'RECRUITER') {
      if (!value.trim()) return 'Company name is required for recruiter accounts';
    }
    return '';
  };

  const handleBlur = (name, value) => {
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {
      fullName: validateField('fullName', fullName),
      email: validateField('email', email),
      password: validateField('password', password),
      confirmPassword: validateField('confirmPassword', confirmPassword),
      companyName: role === 'RECRUITER' ? validateField('companyName', companyName) : '',
    };

    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');
      const payload = {
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
        companyName: role === 'RECRUITER' ? companyName.trim() : undefined,
        companyLocation: role === 'RECRUITER' ? companyLocation.trim() : undefined,
        companyWebsite: role === 'RECRUITER' ? companyWebsite.trim() : undefined,
      };
      const createdUser = await register(payload);
      toast.success(`Account created! Welcome to Jobmora, ${createdUser.fullName}`);

      if (createdUser.role === 'RECRUITER') {
        navigate('/recruiter', { replace: true });
      } else {
        navigate('/profile', { replace: true });
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not create account. Please try again.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (hasErr) =>
    `w-full rounded-xl border bg-slate-50/80 focus:bg-white dark:bg-slate-950/80 dark:focus:bg-slate-900 text-sm text-slate-900 dark:text-white pl-10 pr-3.5 py-2.5 transition-all focus:outline-none ${
      hasErr
        ? 'border-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10'
        : 'border-slate-200 dark:border-slate-800 hover:border-blue-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12'
    }`;

  return (
    <AuthSplitShell
      badgeText="Create Free Account"
      headlineStart={role === 'RECRUITER' ? 'Build your engineering team' : 'Launch your next career move'}
      headlineAccent="in minutes."
      subtitle={
        role === 'RECRUITER'
          ? 'Publish LPA-transparent job roles, inspect incoming candidate stacks, and move top applicants from shortlist to hired.'
          : 'Add your skill stack once to unlock personalized match scores, one-click applications, and live status timelines.'
      }
      pills={
        role === 'RECRUITER'
          ? ['Instant Company Profile', 'Applicant Triage Pipeline', 'Automated Candidate Alerts']
          : ['Free Forever for Talent', 'Live Match % Ring', 'Vertical Status Timeline']
      }
    >
      <div>
        <h1 className="jm-font-display text-[1.75rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white">
          Create your account
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Select how you want to use Jobmora to get started.
        </p>

        {/* Interactive Role Switcher Cards */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setRole('JOB_SEEKER');
              setErrors((p) => ({ ...p, companyName: '' }));
            }}
            className={`relative p-3.5 rounded-2xl border text-left transition-all ${
              role === 'JOB_SEEKER'
                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 ring-2 ring-blue-500/15'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 hover:border-blue-300'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  role === 'JOB_SEEKER'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <UserCheck className="w-4 h-4" />
              </div>
              {role === 'JOB_SEEKER' && (
                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              )}
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              Job Seeker
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Find &amp; apply to roles
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole('RECRUITER')}
            className={`relative p-3.5 rounded-2xl border text-left transition-all ${
              role === 'RECRUITER'
                ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/50 ring-2 ring-violet-500/15'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 hover:border-violet-300'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  role === 'RECRUITER'
                    ? 'bg-violet-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Building2 className="w-4 h-4" />
              </div>
              {role === 'RECRUITER' && (
                <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              )}
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              Recruiter
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Post jobs &amp; hire talent
            </p>
          </button>
        </div>

        {formError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 flex items-start gap-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
          {/* Full Name & Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Priya Nair"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
                  }}
                  onBlur={(e) => handleBlur('fullName', e.target.value)}
                  className={inputClass(Boolean(errors.fullName))}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Email <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  placeholder="priya@domain.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                  }}
                  onBlur={(e) => handleBlur('email', e.target.value)}
                  className={inputClass(Boolean(errors.email))}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          {/* Password + Strength Meter */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Create a strong password (min 6 chars)"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                }}
                onBlur={(e) => handleBlur('password', e.target.value)}
                className={`${inputClass(Boolean(errors.password))} !pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {errors.password}
              </p>
            )}
            <PasswordStrengthMeter password={password} />
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
              Confirm Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: '' }));
                }}
                onBlur={(e) => handleBlur('confirmPassword', e.target.value)}
                className={inputClass(Boolean(errors.confirmPassword))}
              />
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          {/* Conditional Recruiter Company Card */}
          {role === 'RECRUITER' && (
            <div className="p-3.5 rounded-2xl bg-violet-50/60 dark:bg-violet-950/25 border border-violet-200/80 dark:border-violet-800/70 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Employer Organization Profile
              </p>

              <div>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Company Name * (e.g. Acme Cloud Pvt Ltd)"
                    value={companyName}
                    onChange={(e) => {
                      setCompanyName(e.target.value);
                      if (errors.companyName) setErrors((p) => ({ ...p, companyName: '' }));
                    }}
                    onBlur={(e) => handleBlur('companyName', e.target.value)}
                    className={inputClass(Boolean(errors.companyName))}
                  />
                </div>
                {errors.companyName && (
                  <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    {errors.companyName}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="HQ City (Bengaluru)"
                    value={companyLocation}
                    onChange={(e) => setCompanyLocation(e.target.value)}
                    className={inputClass(false)}
                  />
                </div>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="https://company.com"
                    value={companyWebsite}
                    onChange={(e) => setCompanyWebsite(e.target.value)}
                    className={inputClass(false)}
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="jm-btn-brand w-full !py-3.5 !text-[15px] mt-1 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating workspace...
              </>
            ) : (
              <>
                Create {role === 'RECRUITER' ? 'Recruiter' : 'Job Seeker'} Account
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Sign in instead →
            </Link>
          </p>
        </div>
      </div>
    </AuthSplitShell>
  );
}
