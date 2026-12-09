import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  LogOut,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AuthPanel } from '../components/AuthPanel';
import { useAuth } from '../context/AuthContext';
import {
  fetchMyMembershipApplication,
  submitMembershipApplication,
  validateMembershipApplicationInput,
  VALIDATION_RULES,
} from '../services/forgeService';
import {
  INNOVATION_TRACK_OPTIONS,
  InnovationTrackName,
  MembershipApplicationInput,
  MembershipRecord,
  PageRoute,
} from '../types/forge';

interface JoinPageProps {
  preselectedInterest?: string;
  onNavigate: (route: PageRoute, param?: string) => void;
}

function mapAreaToTrack(area?: string): InnovationTrackName | null {
  if (!area) return null;
  if (area.includes('Artificial Intelligence')) return 'Artificial Intelligence (AI)';
  if (area.includes('Internet of Things')) return 'Internet of Things (IoT)';
  if (area.includes('Software')) return 'Software Engineering';
  if (area.includes('Research')) return 'Research and Innovation';
  return null;
}

export function JoinPage({ preselectedInterest, onNavigate }: JoinPageProps) {
  const {
    user,
    profile,
    authReady,
    resendVerificationEmail,
    refreshUserState,
    signOutUser,
  } = useAuth();

  const [existingApp, setExistingApp] = useState<MembershipRecord | null>(null);
  const [loadingApp, setLoadingApp] = useState(false);
  const [loadAppError, setLoadAppError] = useState<string | null>(null);
  const [reloadAppTick, setReloadAppTick] = useState(0);

  const initialTrack = mapAreaToTrack(preselectedInterest);
  const [form, setForm] = useState<MembershipApplicationInput>({
    fullName: '',
    phone: '',
    organization: '',
    background: '',
    yearOfStudy: '',
    skills: '',
    introduction: '',
    motivation: '',
    preferredTracks: initialTrack ? [initialTrack] : ['Artificial Intelligence (AI)'],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [busyVerify, setBusyVerify] = useState(false);

  useEffect(() => {
    const matched = mapAreaToTrack(preselectedInterest);
    if (matched) {
      setForm((prev) => ({
        ...prev,
        preferredTracks: prev.preferredTracks.includes(matched)
          ? prev.preferredTracks
          : [matched, ...prev.preferredTracks],
      }));
    }
  }, [preselectedInterest]);

  useEffect(() => {
    if (!user) {
      setExistingApp(null);
      return;
    }

    setForm((prev) => ({
      ...prev,
      fullName:
        prev.fullName ||
        profile?.fullName ||
        user.displayName ||
        '',
      phone: prev.phone || profile?.phone || '',
      organization: prev.organization || profile?.organization || '',
      background: prev.background || profile?.background || '',
      yearOfStudy: prev.yearOfStudy || profile?.yearOfStudy || '',
      skills: prev.skills || profile?.skills || '',
    }));

    let cancelled = false;
    async function loadApp() {
      if (!user) return;
      setLoadingApp(true);
      setLoadAppError(null);
      try {
        const record = await fetchMyMembershipApplication(user.uid);
        if (!cancelled) {
          setExistingApp(record);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadAppError(
            err instanceof Error
              ? err.message
              : 'Unable to check existing membership application status.'
          );
        }
      } finally {
        if (!cancelled) setLoadingApp(false);
      }
    }
    void loadApp();
    return () => {
      cancelled = true;
    };
  }, [user, profile, reloadAppTick]);

  const toggleTrack = (track: InnovationTrackName) => {
    setForm((prev) => {
      const exists = prev.preferredTracks.includes(track);
      const nextTracks = exists
        ? prev.preferredTracks.filter((t) => t !== track)
        : [...prev.preferredTracks, track];
      return { ...prev, preferredTracks: nextTracks };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const validationErrors = validateMembershipApplicationInput(form);
    setErrors(validationErrors);
    setSubmitError(null);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitMembershipApplication(form);
      setExistingApp(created);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your application right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyNotice(null);
    setBusyVerify(true);
    try {
      await resendVerificationEmail();
      setVerifyNotice('Verification email sent. Check your inbox and spam folder.');
    } catch (err) {
      setVerifyNotice(
        err instanceof Error ? err.message : 'Unable to send verification email.'
      );
    } finally {
      setBusyVerify(false);
    }
  };

  const handleRefreshVerification = async () => {
    setVerifyNotice(null);
    setBusyVerify(true);
    try {
      await refreshUserState();
      setVerifyNotice('Account verification status refreshed.');
    } finally {
      setBusyVerify(false);
    }
  };

  const currentStep = !user ? 1 : existingApp ? 3 : 2;

  return (
    <div>
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="text-xs font-semibold tracking-wider text-[#FF6B00] mb-3">
            Membership &amp; Collaboration
          </p>
          <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold tracking-tight text-white max-w-3xl leading-[1.12]">
            Join INNOVATION FORGE
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-[68ch]">
            Create an authenticated account, submit your membership application,
            and track administrator review and innovation track assignment from
            your dashboard.
          </p>

          {/* 3-Step Flow Indicator */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl">
            <div
              className={`rounded-lg border px-4 py-3 text-xs ${
                currentStep === 1
                  ? 'border-[#FF6B00] bg-[#0B1221] text-white'
                  : 'border-slate-800 bg-[#050A14] text-slate-400'
              }`}
            >
              <span className="font-mono text-[#FF6B00] block">01</span>
              <span className="font-semibold">Account Sign-In / Registration</span>
            </div>
            <div
              className={`rounded-lg border px-4 py-3 text-xs ${
                currentStep === 2
                  ? 'border-[#FF6B00] bg-[#0B1221] text-white'
                  : 'border-slate-800 bg-[#050A14] text-slate-400'
              }`}
            >
              <span className="font-mono text-[#3B82F6] block">02</span>
              <span className="font-semibold">Membership Application</span>
            </div>
            <div
              className={`rounded-lg border px-4 py-3 text-xs ${
                currentStep === 3
                  ? 'border-emerald-500/70 bg-[#0B1221] text-white'
                  : 'border-slate-800 bg-[#050A14] text-slate-400'
              }`}
            >
              <span className="font-mono text-emerald-400 block">03</span>
              <span className="font-semibold">Administrator Review</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="mx-auto max-w-4xl">
          {/* Step 1 (Auth) -> Step 2 (Form) -> Step 3 (Confirmation) */}
          <div>
            {!authReady ? (
              <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-8 text-sm text-slate-400">
                Checking account status...
              </div>
            ) : !user ? (
              <AuthPanel
                initialMode="register"
                allowRegister={true}
                title="Step 1: Create an Account or Sign In"
                subtitle="To submit a membership application and track review progress, create an account or sign into your existing INNOVATION FORGE account."
              />
            ) : loadingApp ? (
              <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-8 text-sm text-slate-400">
                Loading your application status...
              </div>
            ) : (
              <div className="space-y-6">
                {/* Signed-in Session Strip */}
                <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400">Signed in as</p>
                    <p className="text-sm font-semibold text-white">{user.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('dashboard')}
                      className="px-3.5 py-2 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-[#3B82F6] cursor-pointer"
                    >
                      Member Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Switch Account
                    </button>
                  </div>
                </div>

                {/* Email Verification Reminder if unverified */}
                {!user.emailVerified && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 space-y-3">
                    <div className="flex items-start gap-2.5 text-xs text-amber-100">
                      <AlertCircle className="h-4 w-4 text-[#FF6B00] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-white">
                          Please verify your email address
                        </p>
                        <p className="text-amber-100/80 mt-0.5">
                          You can submit your application now, and we recommend verifying{' '}
                          <span className="font-mono">{user.email}</span> so your account stays recoverable.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={busyVerify}
                        onClick={() => void handleResendVerification()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] cursor-pointer"
                      >
                        <MailCheck className="h-3.5 w-3.5" />
                        Resend Verification Email
                      </button>
                      <button
                        type="button"
                        disabled={busyVerify}
                        onClick={() => void handleRefreshVerification()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-[#3B82F6] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Refresh Status
                      </button>
                    </div>
                    {verifyNotice && (
                      <p className="text-xs text-emerald-300">{verifyNotice}</p>
                    )}
                  </div>
                )}

                {loadAppError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-500/50 bg-red-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-200"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                      <span>{loadAppError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReloadAppTick((n) => n + 1)}
                      className="px-3 py-1.5 rounded-lg border border-red-400/50 bg-[#050A14] text-xs font-semibold text-white hover:border-red-300 shrink-0 self-start sm:self-auto cursor-pointer"
                    >
                      Retry Check
                    </button>
                  </div>
                )}

                {existingApp ? (
                  /* Step 3: Confirmation / Existing Application Guard */
                  <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-7 sm:p-9 space-y-6">
                    <div className="flex items-start gap-4">
                      <div
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${
                          existingApp.status === 'APPROVED'
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                            : existingApp.status === 'REJECTED'
                              ? 'bg-red-500/15 border-red-500/30 text-red-400'
                              : 'bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF6B00]'
                        }`}
                      >
                        {existingApp.status === 'APPROVED' ? (
                          <CheckCircle2 className="h-6 w-6" />
                        ) : existingApp.status === 'REJECTED' ? (
                          <AlertCircle className="h-6 w-6" />
                        ) : (
                          <Clock className="h-6 w-6" />
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <p className="font-mono text-xs text-slate-400">
                          Status: {existingApp.status}
                        </p>
                        <h2 className="text-2xl font-bold text-white">
                          {existingApp.status === 'PENDING'
                            ? 'Application Received — Awaiting Administrator Review'
                            : existingApp.status === 'APPROVED'
                              ? 'Membership Approved'
                              : 'Application Decision Recorded'}
                        </h2>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {existingApp.status === 'PENDING'
                            ? 'Your INNOVATION FORGE membership application has been submitted with status PENDING. An administrator will review your profile and assign your innovation tracks. Duplicate submissions are locked while an application is on file.'
                            : existingApp.status === 'APPROVED'
                              ? 'Your membership application has been approved. Visit your Member Dashboard to view your assigned tracks and announcements.'
                              : 'An administrator has reviewed your application. Check your decision details and feedback below.'}
                        </p>
                      </div>
                    </div>

                    {existingApp.adminFeedback && (
                      <div className="rounded-lg border border-slate-700 bg-[#050A14] p-4 space-y-1">
                        <p className="text-xs font-semibold text-white">
                          Administrator Feedback
                        </p>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {existingApp.adminFeedback}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-800 pt-5 text-xs">
                      <div>
                        <p className="text-slate-500">Full Name</p>
                        <p className="text-white font-medium mt-0.5">
                          {existingApp.fullName}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Account Email</p>
                        <p className="text-white font-medium mt-0.5">
                          {existingApp.email}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">University / Organisation</p>
                        <p className="text-white font-medium mt-0.5">
                          {existingApp.organization}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Preferred Innovation Tracks</p>
                        <p className="text-white font-medium mt-0.5">
                          {existingApp.preferredTracks.join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('dashboard')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] transition-colors cursor-pointer"
                      >
                        Go to Member Dashboard
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('projects')}
                        className="px-5 py-2.5 rounded-lg border border-slate-700 bg-[#050A14] text-sm font-semibold text-white hover:border-[#3B82F6] transition-colors cursor-pointer"
                      >
                        Explore Projects
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Step 2: Membership Application Form */
                  <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-7 sm:p-9">
                    <form onSubmit={handleSubmit} noValidate className="space-y-5">
                      <div className="space-y-1">
                        <p className="font-mono text-xs text-[#3B82F6]">Step 2 of 2</p>
                        <h2 className="text-xl font-bold text-white">
                          Membership Application Form
                        </h2>
                        <p className="text-xs text-slate-400">
                          Applications are stored with status PENDING and reviewed by
                          INNOVATION FORGE administrators before track assignment.
                        </p>
                      </div>

                      {submitError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-red-500/50 bg-red-950/30 p-4 flex items-start gap-3 text-xs text-red-200"
                        >
                          <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                          <span>{submitError}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label
                            htmlFor="join-fullName"
                            className="block text-xs font-medium text-slate-200 mb-1.5"
                          >
                            Full Name
                          </label>
                          <input
                            id="join-fullName"
                            type="text"
                            required
                            maxLength={VALIDATION_RULES.membership.fullNameMax}
                            value={form.fullName}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                fullName: e.target.value,
                              }))
                            }
                            placeholder="Your full name"
                            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                          />
                          {errors.fullName && (
                            <p className="mt-1.5 text-xs text-red-400">
                              {errors.fullName}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="join-email"
                            className="block text-xs font-medium text-slate-200 mb-1.5"
                          >
                            Email Address (Authenticated Account)
                          </label>
                          <input
                            id="join-email"
                            type="email"
                            readOnly
                            value={user.email || ''}
                            className="w-full rounded-lg border border-slate-800 bg-[#070D1A] px-3.5 py-2.5 text-sm text-slate-400 focus:outline-none cursor-not-allowed"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label
                            htmlFor="join-phone"
                            className="block text-xs font-medium text-slate-200 mb-1.5"
                          >
                            Phone Number
                          </label>
                          <input
                            id="join-phone"
                            type="tel"
                            required
                            maxLength={VALIDATION_RULES.membership.phoneMax}
                            value={form.phone}
                            onChange={(e) =>
                              setForm((prev) => ({ ...prev, phone: e.target.value }))
                            }
                            placeholder="+256 700 000000"
                            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                          />
                          {errors.phone && (
                            <p className="mt-1.5 text-xs text-red-400">
                              {errors.phone}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="join-org"
                            className="block text-xs font-medium text-slate-200 mb-1.5"
                          >
                            University or Organisation
                          </label>
                          <input
                            id="join-org"
                            type="text"
                            required
                            maxLength={VALIDATION_RULES.membership.orgMax}
                            value={form.organization}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                organization: e.target.value,
                              }))
                            }
                            placeholder="University, institute, or company"
                            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                          />
                          {errors.organization && (
                            <p className="mt-1.5 text-xs text-red-400">
                              {errors.organization}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label
                            htmlFor="join-background"
                            className="block text-xs font-medium text-slate-200 mb-1.5"
                          >
                            Course or Professional Background
                          </label>
                          <input
                            id="join-background"
                            type="text"
                            required
                            maxLength={VALIDATION_RULES.membership.backgroundMax}
                            value={form.background}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                background: e.target.value,
                              }))
                            }
                            placeholder="e.g., BSc Computer Science / Software Developer"
                            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                          />
                          {errors.background && (
                            <p className="mt-1.5 text-xs text-red-400">
                              {errors.background}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="join-year"
                            className="block text-xs font-medium text-slate-200 mb-1.5"
                          >
                            Current Year of Study (Where Applicable)
                          </label>
                          <input
                            id="join-year"
                            type="text"
                            maxLength={VALIDATION_RULES.membership.yearMax}
                            value={form.yearOfStudy}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                yearOfStudy: e.target.value,
                              }))
                            }
                            placeholder="e.g., Year 3, Postgraduate, or N/A"
                            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-slate-200 mb-2">
                          Preferred Innovation Tracks (Select one or more)
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {INNOVATION_TRACK_OPTIONS.map((track) => {
                            const selected = form.preferredTracks.includes(track);
                            return (
                              <label
                                key={track}
                                className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                                  selected
                                    ? 'border-[#3B82F6] bg-[#101A2E] text-white'
                                    : 'border-slate-700 bg-[#050A14] text-slate-300 hover:border-slate-600'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={() => toggleTrack(track)}
                                  className="h-4 w-4 rounded border-slate-600 bg-[#050A14]"
                                />
                                <span>{track}</span>
                              </label>
                            );
                          })}
                        </div>
                        {errors.preferredTracks && (
                          <p className="mt-1.5 text-xs text-red-400">
                            {errors.preferredTracks}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="join-skills"
                          className="block text-xs font-medium text-slate-200 mb-1.5"
                        >
                          Skills and Experience
                        </label>
                        <input
                          id="join-skills"
                          type="text"
                          required
                          maxLength={VALIDATION_RULES.membership.skillsMax}
                          value={form.skills}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, skills: e.target.value }))
                          }
                          placeholder="e.g., Python, Embedded C++, React, UI Research, Data Analysis"
                          className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                        />
                        {errors.skills && (
                          <p className="mt-1.5 text-xs text-red-400">
                            {errors.skills}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="join-intro"
                          className="block text-xs font-medium text-slate-200 mb-1.5"
                        >
                          Short Personal Introduction
                        </label>
                        <textarea
                          id="join-intro"
                          rows={3}
                          required
                          maxLength={VALIDATION_RULES.membership.introMax}
                          value={form.introduction}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              introduction: e.target.value,
                            }))
                          }
                          placeholder="Introduce your background, interests, and technical work..."
                          className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                        />
                        {errors.introduction && (
                          <p className="mt-1.5 text-xs text-red-400">
                            {errors.introduction}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="join-motivation"
                          className="block text-xs font-medium text-slate-200 mb-1.5"
                        >
                          Motivation for Joining INNOVATION FORGE
                        </label>
                        <textarea
                          id="join-motivation"
                          rows={3}
                          required
                          maxLength={VALIDATION_RULES.membership.motivationMax}
                          value={form.motivation}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              motivation: e.target.value,
                            }))
                          }
                          placeholder="What practical problems do you want to solve and contribute to?"
                          className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                        />
                        {errors.motivation && (
                          <p className="mt-1.5 text-xs text-red-400">
                            {errors.motivation}
                          </p>
                        )}
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          {submitting
                            ? 'Submitting Application...'
                            : 'Submit Membership Application'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
