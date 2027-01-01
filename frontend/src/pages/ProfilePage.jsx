import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { badgeApi, certificateApi, userApi } from '../api/jobmoraApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Badge from '../components/Badge';
import ResumeUploadBox from '../components/ResumeUploadBox';
import SkillAutocompleteInput from '../components/SkillAutocompleteInput';
import { calculateProfileCompleteness, parseSkillsList } from '../utils/formatters';

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();

  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [skills, setSkills] = useState([]);
  const [badges, setBadges] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.role === 'JOB_SEEKER') {
      badgeApi
        .getMyBadges()
        .then((list) => setBadges(Array.isArray(list) ? list : []))
        .catch(() => {});
      certificateApi
        .getMy()
        .then((list) => setCertificates(Array.isArray(list) ? list : []))
        .catch(() => {});
    }
  }, [user?.role]);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setHeadline(user.headline || '');
      setLocation(user.location || '');
      setPhone(user.phone || '');
      setResumeUrl(user.resumeUrl || '');
      setResumeFileName(user.resumeFileName || '');
      setSkills(parseSkillsList(user.skills));
    }
  }, [user]);

  const liveDraftUser = {
    ...user,
    fullName,
    headline,
    location,
    phone,
    resumeUrl: resumeUrl && !resumeUrl.includes('example.com/') ? resumeUrl : '',
    skills: skills.join(', '),
  };
  const completeness = calculateProfileCompleteness(liveDraftUser);

  const validate = () => {
    const next = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setSaving(true);
      const updated = await userApi.updateMe({
        fullName: fullName.trim(),
        headline: headline.trim(),
        location: location.trim(),
        phone: phone.trim(),
        resumeUrl: resumeUrl && !resumeUrl.includes('example.com/') ? resumeUrl.trim() : '',
        resumeFileName: resumeFileName.trim(),
        skills: skills.join(', '),
      });
      updateUserState(updated);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save profile'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            My Profile
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Keep your skills and resume fresh to unlock accurate job recommendations.
          </p>
        </div>
        <Badge variant="indigo">{user?.role?.replace('_', ' ')}</Badge>
      </div>

      {/* Profile Completeness Bar */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-4 mb-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Profile Completeness
            </h2>
          </div>
          <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
            {completeness.percent}%
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-brand-gradient rounded-full transition-all duration-500"
            style={{ width: `${completeness.percent}%` }}
          />
        </div>

        {completeness.missing.length > 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
            Add{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {completeness.missing.join(', ')}
            </span>{' '}
            to reach 100%.
          </p>
        ) : (
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-3 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Your profile is 100% complete and ready for top opportunities!
          </p>
        )}
      </Card>

      {/* Verified Skill Badges Shelf (Bronze / Silver / Gold) */}
      {user?.role === 'JOB_SEEKER' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Verified Skill Badges ({badges.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Earned by passing timed assessments • Valid for 12 months • Visible to recruiters
                </p>
              </div>
            </div>

            <Link to="/skills">
              <Button variant="outline" size="sm">
                Take Skill Test →
              </Button>
            </Link>
          </div>

          {badges.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No verified badges yet. Pass a Beginner (Bronze), Intermediate (Silver), or Advanced (Gold) skill test to earn your first badge!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {badges.map((b) => {
                const grad =
                  b.level === 'ADVANCED'
                    ? 'from-amber-400 via-yellow-500 to-orange-500'
                    : b.level === 'INTERMEDIATE'
                    ? 'from-slate-400 via-indigo-500 to-blue-600'
                    : 'from-amber-600 via-orange-600 to-rose-600';
                return (
                  <div
                    key={b.id}
                    className={`p-3.5 rounded-2xl text-white bg-gradient-to-r ${grad} shadow-sm flex items-center justify-between gap-3`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ShieldCheck className="w-5 h-5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold truncate">
                          {b.skill} • {b.tierLabel} Verified
                        </p>
                        <p className="text-[11px] opacity-90">
                          Score {b.scorePercent}% • Expires{' '}
                          {new Date(b.expiresAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  </div>
                );
              })}
            </div>
          )}

          {certificates.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                100% Score Verified Certificates ({certificates.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {certificates.map((cert) => (
                  <Link
                    key={cert.id}
                    to={`/certificates/${cert.certificateCode}`}
                    className="p-3.5 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 flex items-center justify-between gap-3 hover:border-emerald-400 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 truncate">
                        {cert.skill} ({cert.level}) — 100%
                      </p>
                      <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                        {cert.certificateCode}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                      View ↗
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Edit Profile Form */}
      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              required
              icon={User}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={errors.fullName}
            />
            <Input
              label="Email Address"
              value={user?.email || ''}
              disabled
              helperText="Email cannot be changed"
            />
          </div>

          <Input
            label="Professional Headline"
            placeholder="e.g. Full-Stack Java & React Developer | 3 Years Experience"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Location"
              icon={MapPin}
              placeholder="Bengaluru, India"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <Input
              label="Phone Number"
              icon={Phone}
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          {/* Searchable Autocomplete Dropdown for Skills */}
          <SkillAutocompleteInput
            label="Skills"
            skills={skills}
            onChange={setSkills}
          />

          {user?.role === 'JOB_SEEKER' && (
            <ResumeUploadBox
              label="Resume Document (PDF, DOC, DOCX)"
              resumeUrl={resumeUrl}
              resumeFileName={resumeFileName}
              saveToProfile
              onUploaded={(uploaded) => {
                setResumeUrl(uploaded.resumeUrl);
                setResumeFileName(uploaded.resumeFileName);
                updateUserState({
                  ...user,
                  resumeUrl: uploaded.resumeUrl,
                  resumeFileName: uploaded.resumeFileName,
                });
              }}
            />
          )}

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="primary" icon={Save} loading={saving}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
