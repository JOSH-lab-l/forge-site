import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Layers,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AuthPanel } from '../components/AuthPanel';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_SITE_CONTENT, INNOVATION_AREAS } from '../data/forgeContent';
import {
  fetchMyMembershipApplication,
  fetchPublishedAnnouncements,
  updateMyUserProfile,
  validateUserProfileUpdate,
  VALIDATION_RULES,
} from '../services/forgeService';
import {
  AnnouncementRecord,
  ForgeProject,
  InnovationTrackName,
  MembershipRecord,
  PageRoute,
  SiteContentRecord,
  UserProfileUpdateInput,
} from '../types/forge';

interface DashboardPageProps {
  projects: ForgeProject[];
  siteContent: SiteContentRecord;
  onNavigate: (route: PageRoute, param?: string) => void;
}

function getAreaForTrack(track: InnovationTrackName) {
  if (track.includes('Artificial Intelligence')) {
    return INNOVATION_AREAS.find((a) => a.id === 'ai');
  }
  if (track.includes('Internet of Things')) {
    return INNOVATION_AREAS.find((a) => a.id === 'iot');
  }
  if (track.includes('Software')) {
    return INNOVATION_AREAS.find((a) => a.id === 'software');
  }
  return INNOVATION_AREAS.find((a) => a.id === 'research');
}

export function DashboardPage({
  projects,
  siteContent,
  onNavigate,
}: DashboardPageProps) {
  const {
    user,
    profile,
    authReady,
    isAdmin,
    setProfileState,
    resendVerificationEmail,
    refreshUserState,
    signOutUser,
  } = useAuth();

  const [application, setApplication] = useState<MembershipRecord | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [profileForm, setProfileForm] = useState<UserProfileUpdateInput>({
    fullName: '',
    phone: '',
    organization: '',
    background: '',
    yearOfStudy: '',
    skills: '',
    bio: '',
  });
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [busyVerify, setBusyVerify] = useState(false);

  useEffect(() => {
    if (!user) {
      setApplication(null);
      setAnnouncements([]);
      return;
    }

    let cancelled = false;
    async function load() {
      if (!user) return;
      setLoadingDashboard(true);
      setDashboardError(null);
      try {
        const [appResult, annResult] = await Promise.allSettled([
          fetchMyMembershipApplication(user.uid),
          fetchPublishedAnnouncements(),
        ]);
        if (!cancelled) {
          if (appResult.status === 'fulfilled') {
            setApplication(appResult.value);
          } else {
            setApplication(null);
            setDashboardError(
              appResult.reason instanceof Error
                ? appResult.reason.message
                : 'Unable to load your membership application record.'
            );
          }
          if (annResult.status === 'fulfilled') {
            setAnnouncements(annResult.value);
          } else {
            setAnnouncements([]);
          }
        }
      } finally {
        if (!cancelled) setLoadingDashboard(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        fullName: profile.fullName,
        phone: profile.phone,
        organization: profile.organization,
        background: profile.background,
        yearOfStudy: profile.yearOfStudy,
        skills: profile.skills,
        bio: profile.bio,
      });
    }
  }, [profile]);

  const isSuspended = profile?.memberStatus === 'SUSPENDED';
  const isRejected = application?.status === 'REJECTED';
  const isActiveMember =
    !isSuspended &&
    !isRejected &&
    (profile?.memberStatus === 'ACTIVE' || application?.status === 'APPROVED');

  const assignedTracks = useMemo(() => {
    if (profile?.assignedTracks && profile.assignedTracks.length > 0) {
      return profile.assignedTracks;
    }
    return application?.assignedTracks || [];
  }, [profile?.assignedTracks, application?.assignedTracks]);

  const publishedProjects = useMemo(
    () =>
      projects
        .filter((p) => p.isPublished !== false && !p.isPlaceholder)
        .slice(0, 6),
    [projects]
  );

  useEffect(() => {
    if (!isProfileModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !savingProfile) {
        setIsProfileModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isProfileModalOpen, savingProfile]);

  const openProfileModal = () => {
    if (profile) {
      setProfileForm({
        fullName: profile.fullName,
        phone: profile.phone,
        organization: profile.organization,
        background: profile.background,
        yearOfStudy: profile.yearOfStudy,
        skills: profile.skills,
        bio: profile.bio,
      });
    }
    setProfileErrors({});
    setProfileMessage(null);
    setProfileErrorMsg(null);
    setIsProfileModalOpen(true);
  };

  const closeProfileModal = () => {
    if (savingProfile) return;
    setIsProfileModalOpen(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const errs = validateUserProfileUpdate(profileForm);
    setProfileErrors(errs);
    setProfileMessage(null);
    setProfileErrorMsg(null);
    if (Object.keys(errs).length > 0) return;

    setSavingProfile(true);
    try {
      const updated = await updateMyUserProfile(user.uid, profileForm);
      setProfileState(updated);
      setProfileMessage('Your profile and contact information has been updated.');
    } catch (err) {
      setProfileErrorMsg(
        err instanceof Error ? err.message : 'Unable to save profile updates.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyMsg(null);
    setBusyVerify(true);
    try {
      await resendVerificationEmail();
      setVerifyMsg('Verification email sent. Please check your inbox.');
    } catch (err) {
      setVerifyMsg(
        err instanceof Error ? err.message : 'Unable to send verification email.'
      );
    } finally {
      setBusyVerify(false);
    }
  };

  const handleRefreshSession = async () => {
    setVerifyMsg(null);
    setBusyVerify(true);
    try {
      await refreshUserState();
      setVerifyMsg('Account state refreshed.');
    } finally {
      setBusyVerify(false);
    }
  };

  if (!authReady) {
    return (
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-20">
        <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-8 text-sm text-slate-400">
          Loading Member Dashboard...
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
        <AuthPanel
          initialMode="login"
          allowRegister={true}
          title="Sign In to View Your Member Dashboard"
          subtitle="Your dashboard is private to your account. Log in with your email and password or Google account."
        />
      </section>
    );
  }

  return (
    <div>
      {/* Header */}
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <p className="font-mono text-xs text-[#FF6B00]">
                INNOVATION FORGE · MEMBER DASHBOARD
              </p>
              <h1 className="text-[clamp(1.75rem,3.4vw,2.75rem)] font-bold tracking-tight text-white">
                Welcome, {profile?.fullName || user.displayName || 'Innovator'}
              </h1>
              <p className="text-sm text-slate-300">
                {user.email} · Account Status:{' '}
                <span className="font-semibold text-white">
                  {profile?.memberStatus || 'PENDING'}
                </span>
                {' · '}Application:{' '}
                <span className="font-semibold text-white">
                  {application?.status || 'NOT SUBMITTED'}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openProfileModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] text-xs font-semibold text-white hover:bg-[#3B82F6] transition-colors cursor-pointer"
              >
                <UserCheck className="h-4 w-4" />
                View / Edit My Information
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('portal')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#3B82F6]/70 bg-[#050A14] text-xs font-semibold text-[#3B82F6] hover:text-white cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Portal
                </button>
              )}
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-slate-500 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* Email Verification Banner */}
        {!user.emailVerified && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-[#FF6B00] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-white">
                  Email Verification Pending
                </p>
                <p className="text-amber-100/85">
                  Check your inbox for a Firebase verification email sent to{' '}
                  <span className="font-mono">{user.email}</span>.
                </p>
                {verifyMsg && (
                  <p className="text-emerald-300 pt-1">{verifyMsg}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                disabled={busyVerify}
                onClick={() => void handleResendVerification()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] cursor-pointer"
              >
                <MailCheck className="h-3.5 w-3.5" />
                Resend Verification
              </button>
              <button
                type="button"
                disabled={busyVerify}
                onClick={() => void handleRefreshSession()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-[#3B82F6] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh Status
              </button>
            </div>
          </div>
        )}

        {/* Membership Status Notice */}
        {dashboardError && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/50 bg-red-950/30 p-4 flex items-start gap-3 text-xs text-red-200"
          >
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            <span>{dashboardError}</span>
          </div>
        )}

        {loadingDashboard ? (
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 text-sm text-slate-400">
            Synchronizing membership record...
          </div>
        ) : dashboardError && !application ? null : isSuspended ? (
          <div className="rounded-xl border border-red-500/40 bg-red-950/20 p-6 flex items-start gap-4">
            <ShieldAlert className="h-6 w-6 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-white">
                Membership Currently Suspended
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Your member privileges have been paused by an administrator. You
                may still review or update your personal contact details via the
                View / Edit My Information button or contact organization
                leadership for assistance.
              </p>
            </div>
          </div>
        ) : isRejected ? (
          <div className="rounded-xl border border-red-500/40 bg-red-950/20 p-6 space-y-3">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-6 w-6 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-white">
                  Membership Application Status: Not Approved
                </h2>
                <p className="text-sm text-slate-300">
                  Reviewed by {application?.reviewedByEmail || 'INNOVATION FORGE Administration'}.
                  Full member workspace privileges remain restricted.
                </p>
              </div>
            </div>
            {application?.adminFeedback && (
              <div className="rounded-lg border border-slate-800 bg-[#050A14] p-4 space-y-1">
                <p className="text-xs font-semibold text-white">
                  Administrator Feedback
                </p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {application.adminFeedback}
                </p>
              </div>
            )}
          </div>
        ) : !application ? (
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-white">
                Complete Your Membership Application
              </h2>
              <p className="text-sm text-slate-300">
                Your account is active, but you have not yet submitted your
                INNOVATION FORGE membership application for track assignment.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('join')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Complete Application
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : !isActiveMember ? (
          <div className="rounded-xl border border-[#FF6B00]/40 bg-[#0B1221] p-6 flex items-start gap-4">
            <Clock className="h-6 w-6 text-[#FF6B00] shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-white">
                Application Under Review (PENDING)
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Thank you for applying to INNOVATION FORGE. Once an
                administrator approves your application and assigns your
                innovation tracks, track activities and member announcements
                will unlock here automatically.
              </p>
              <p className="text-xs text-slate-400 pt-1">
                Preferred Tracks Requested: {application.preferredTracks.join(' · ')}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-500/35 bg-[#0B1221] p-6 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              <span>ACTIVE MEMBER WORKSPACE</span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              {siteContent.memberWelcomeNote ||
                DEFAULT_SITE_CONTENT.memberWelcomeNote}
            </p>
            {application.adminFeedback && (
              <p className="text-xs text-slate-400 pt-1">
                Review Note: {application.adminFeedback}
              </p>
            )}
          </div>
        )}

        {/* Active Member Track Activities, Announcements & Projects */}
        {isActiveMember && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Assigned Tracks & Track Activities */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#3B82F6]" />
                    <h2 className="text-lg font-semibold text-white">
                      Assigned Innovation Tracks &amp; Activities
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {assignedTracks.length} assigned
                  </span>
                </div>

                {assignedTracks.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No official tracks assigned yet. An administrator can assign
                    tracks from the Portal.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {assignedTracks.map((track) => {
                      const area = getAreaForTrack(track);
                      return (
                        <div
                          key={track}
                          className="rounded-lg border border-slate-800 bg-[#050A14] p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-semibold text-white">
                              {track}
                            </h3>
                            <span className="font-mono text-xs text-[#FF6B00]">
                              {area?.shortLabel || 'Active Track'}
                            </span>
                          </div>
                          {area && (
                            <>
                              <p className="text-xs text-slate-300 leading-relaxed">
                                {area.tagline}
                              </p>
                              <div className="border-t border-slate-800/80 pt-3">
                                <p className="text-[11px] font-semibold text-slate-400 mb-2">
                                  Core Track Activities
                                </p>
                                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-300">
                                  {area.workflowSteps.map((step) => (
                                    <li key={step} className="flex items-start gap-1.5">
                                      <span className="text-[#3B82F6]">·</span>
                                      <span>{step}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Available Published Projects */}
              <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-lg font-semibold text-white">
                    Available Innovation Projects
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('projects')}
                    className="text-xs font-semibold text-[#3B82F6] hover:text-white cursor-pointer"
                  >
                    View All Projects
                  </button>
                </div>

                {publishedProjects.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No projects published yet. INNOVATION FORGE is working on practical solutions. Check back soon.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {publishedProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="rounded-lg border border-slate-800 bg-[#050A14] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-[11px] font-mono text-[#3B82F6]">
                            {proj.area} · {proj.status}
                          </p>
                          <h3 className="text-sm font-semibold text-white">
                            {proj.title}
                          </h3>
                          <p className="text-xs text-slate-400 line-clamp-2">
                            {proj.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('project-detail', proj.slug)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-[#FF6B00] self-start cursor-pointer"
                        >
                          Open Project
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Official Announcements */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#FF6B00]" />
                    <h2 className="text-lg font-semibold text-white">
                      Community Announcements
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {announcements.length}
                  </span>
                </div>

                {announcements.length === 0 ? (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    No published announcements yet. Check back for upcoming
                    workshops, research calls, and track updates.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {announcements.map((item) => (
                      <article
                        key={item.id}
                        className="rounded-lg border border-slate-800 bg-[#050A14] p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                          <span className="text-[#3B82F6]">{item.category}</span>
                          <span>
                            {item.createdAtIso
                              ? new Date(item.createdAtIso).toLocaleDateString()
                              : 'Recent'}
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-white">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {item.content}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </section>

      {isProfileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-info-modal-title"
          onClick={closeProfileModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-xl border border-slate-700 bg-[#0B1221] p-6 sm:p-8 my-8 max-h-[92vh] overflow-y-auto space-y-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#3B82F6]" />
                  <h2
                    id="member-info-modal-title"
                    className="text-lg font-semibold text-white"
                  >
                    My Member Information
                  </h2>
                </div>
                <p className="text-xs text-slate-400">
                  Review your account details and keep your profile and contact
                  information up to date.
                </p>
              </div>
              <button
                type="button"
                disabled={savingProfile}
                aria-label="Close member information dialog"
                onClick={closeProfileModal}
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-slate-800 bg-[#050A14] p-4 text-xs">
              <div className="min-w-0">
                <p className="text-[11px] text-slate-400">Account Email</p>
                <p className="font-mono text-slate-200 truncate mt-0.5">
                  {profile?.email || user.email}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Membership Status</p>
                <p className="font-semibold text-white mt-0.5">
                  {profile?.memberStatus || 'PENDING'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Assigned Tracks</p>
                <p className="text-slate-200 mt-0.5">
                  {assignedTracks.length > 0
                    ? assignedTracks.join(', ')
                    : 'Not yet assigned'}
                </p>
              </div>
            </div>

            {profileMessage && (
              <div
                role="status"
                className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-3.5 flex items-start gap-2.5 text-xs text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{profileMessage}</span>
              </div>
            )}
            {profileErrorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/50 bg-red-950/30 p-3.5 flex items-start gap-2.5 text-xs text-red-200"
              >
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                <span>{profileErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="member-info-fullname"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="member-info-fullname"
                    type="text"
                    maxLength={VALIDATION_RULES.profile.fullNameMax}
                    value={profileForm.fullName}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {profileErrors.fullName && (
                    <p className="mt-1 text-xs text-red-400">
                      {profileErrors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="member-info-phone"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Phone Number
                  </label>
                  <input
                    id="member-info-phone"
                    type="text"
                    maxLength={VALIDATION_RULES.profile.phoneMax}
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {profileErrors.phone && (
                    <p className="mt-1 text-xs text-red-400">
                      {profileErrors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="member-info-org"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    University / Organisation
                  </label>
                  <input
                    id="member-info-org"
                    type="text"
                    maxLength={VALIDATION_RULES.profile.orgMax}
                    value={profileForm.organization}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        organization: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {profileErrors.organization && (
                    <p className="mt-1 text-xs text-red-400">
                      {profileErrors.organization}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="member-info-background"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Course / Professional Background
                  </label>
                  <input
                    id="member-info-background"
                    type="text"
                    maxLength={VALIDATION_RULES.profile.backgroundMax}
                    value={profileForm.background}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        background: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {profileErrors.background && (
                    <p className="mt-1 text-xs text-red-400">
                      {profileErrors.background}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="member-info-year"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Current Year of Study
                  </label>
                  <input
                    id="member-info-year"
                    type="text"
                    maxLength={VALIDATION_RULES.profile.yearMax}
                    value={profileForm.yearOfStudy}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        yearOfStudy: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {profileErrors.yearOfStudy && (
                    <p className="mt-1 text-xs text-red-400">
                      {profileErrors.yearOfStudy}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="member-info-skills"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Skills &amp; Experience
                  </label>
                  <input
                    id="member-info-skills"
                    type="text"
                    maxLength={VALIDATION_RULES.profile.skillsMax}
                    value={profileForm.skills}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, skills: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {profileErrors.skills && (
                    <p className="mt-1 text-xs text-red-400">
                      {profileErrors.skills}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="member-info-bio"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Personal Introduction / Bio
                </label>
                <textarea
                  id="member-info-bio"
                  rows={3}
                  maxLength={VALIDATION_RULES.profile.bioMax}
                  value={profileForm.bio}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, bio: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
                {profileErrors.bio && (
                  <p className="mt-1 text-xs text-red-400">
                    {profileErrors.bio}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={closeProfileModal}
                  className="px-4 py-2.5 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {savingProfile ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
