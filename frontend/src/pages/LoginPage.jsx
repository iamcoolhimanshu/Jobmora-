import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../api/axiosClient';
import AuthSplitShell from '../components/AuthSplitShell';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateField = (name, val) => {
    if (name === 'email') {
      if (!val.trim()) return 'Email address is required';
      if (!/^\S+@\S+\.\S+$/.test(val.trim())) return 'Please enter a valid email address';
    }
    if (name === 'password') {
      if (!val) return 'Password is required';
    }
    return '';
  };

  const handleBlur = (name, val) => {
    setErrors((prev) => ({ ...prev, [name]: validateField(name, val) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors = {
      email: validateField('email', email),
      password: validateField('password', password),
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');
      const loggedInUser = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${loggedInUser.fullName}!`);

      const redirectFrom = location.state?.from;
      if (redirectFrom) {
        navigate(redirectFrom, { replace: true });
      } else if (loggedInUser.role === 'RECRUITER') {
        navigate('/recruiter', { replace: true });
      } else if (loggedInUser.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/jobs', { replace: true });
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Invalid email or password. Please try again.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitShell
      badgeText="Sign In to Jobmora"
      headlineStart="One sign-in for your"
      headlineAccent="entire career journey."
      subtitle="Explore transparent ₹ LPA roles, check your exact skill-match score, or manage incoming engineering applicants in real time."
      pills={['92% Skill-Match Engine', 'Transparent ₹ LPA', 'Real-Time Bell Alerts']}
    >
      <div>
        <h1 className="jm-font-display text-[1.75rem] font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white">
          Welcome back
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Enter your email and password to access your workspace.
        </p>

        {formError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 flex items-start gap-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* Email Field */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                }}
                onBlur={(e) => handleBlur('email', e.target.value)}
                className={`w-full rounded-xl border bg-slate-50/80 focus:bg-white dark:bg-slate-950/80 dark:focus:bg-slate-900 text-sm text-slate-900 dark:text-white pl-10 pr-3.5 py-2.5 transition-all focus:outline-none ${
                  errors.email
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-blue-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12'
                }`}
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {errors.email}
              </p>
            )}
          </div>

          {/* Password Field with Visibility Toggle */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                }}
                onBlur={(e) => handleBlur('password', e.target.value)}
                className={`w-full rounded-xl border bg-slate-50/80 focus:bg-white dark:bg-slate-950/80 dark:focus:bg-slate-900 text-sm text-slate-900 dark:text-white pl-10 pr-11 py-2.5 transition-all focus:outline-none ${
                  errors.password
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-blue-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="jm-btn-brand w-full !py-3.5 !text-[15px] mt-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In to Workspace
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Don&apos;t have a Jobmora account?{' '}
            <Link
              to="/register"
              className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Create free account →
            </Link>
          </p>
        </div>
      </div>
    </AuthSplitShell>
  );
}
