import {
  AlertCircle,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AuthPanel } from '../components/AuthPanel';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { OrganizationBrandingPanel } from '../components/OrganizationBrandingPanel';
import { ProjectEditorModal } from '../components/ProjectEditorModal';
import { SocialMediaManagementPanel } from '../components/SocialMediaManagementPanel';
import { TeamManagementPanel } from '../components/TeamManagementPanel';
import { WebsiteImagesPanel } from '../components/WebsiteImagesPanel';
import { useAuth } from '../context/AuthContext';
import {
  createAnnouncement,
  deleteAnnouncement,
  deleteFirestoreProject,
  fetchAdminAnnouncements,
  fetchAdminApplications,
  fetchAdminEnquiries,
  fetchAdminProjects,
  fetchAdminTeamLeaders,
  fetchAdminTeamMembers,
  fetchAdminUsers,
  reviewMembershipApplication,
  saveSiteContent,
  toggleProjectPublished,
  updateAnnouncement,
  updateEnquiryStatus,
  updateMemberStatusAdmin,
  validateAnnouncementInput,
  VALIDATION_RULES,
} from '../services/forgeService';
import {
  AnnouncementCategory,
  AnnouncementInput,
  AnnouncementRecord,
  ApplicationStatus,
  ContactRecord,
  ForgeProject,
  INNOVATION_TRACK_OPTIONS,
  InnovationTrackName,
  MemberStatus,
  MembershipRecord,
  PageRoute,
  SiteContentRecord,
  TeamLeaderProfile,
  TeamMemberProfile,
  UserProfile,
} from '../types/forge';

interface PortalPageProps {
  siteContent: SiteContentRecord;
  onSiteContentUpdated: (next: SiteContentRecord) => void;
  onProjectsRefresh: () => Promise<void>;
  onNavigate: (route: PageRoute, param?: string) => void;
}

type AdminTab =
  | 'overview'
  | 'members'
  | 'applications'
  | 'projects'
  | 'team'
  | 'branding'
  | 'social'
  | 'content'
  | 'enquiries';

const ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  'General',
  'Workshop',
  'Research',
  'Track Update',
  'Community',
];

const EMPTY_ANNOUNCEMENT_FORM: AnnouncementInput = {
  title: '',
  category: 'General',
  content: '',
  isPublished: true,
};

export function PortalPage({
  siteContent,
  onSiteContentUpdated,
  onProjectsRefresh,
  onNavigate,
}: PortalPageProps) {
  const { user, authReady, isAdmin, signOutUser, refreshUserState } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [applications, setApplications] = useState<MembershipRecord[]>([]);
  const [adminProjects, setAdminProjects] = useState<ForgeProject[]>([]);
  const [teamLeaders, setTeamLeaders] = useState<TeamLeaderProfile[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberProfile[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [enquiries, setEnquiries] = useState<ContactRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);

  // Member filters & track editor
  const [memberSearch, setMemberSearch] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState<MemberStatus | 'ALL'>('ALL');
  const [editingMemberTracksUid, setEditingMemberTracksUid] = useState<string | null>(null);
  const [memberTracksDraft, setMemberTracksDraft] = useState<InnovationTrackName[]>([]);

  // Application review drafts keyed by application UID
  const [appFilter, setAppFilter] = useState<ApplicationStatus | 'ALL'>('ALL');
  const [reviewTracksMap, setReviewTracksMap] = useState<
    Record<string, InnovationTrackName[]>
  >({});
  const [reviewFeedbackMap, setReviewFeedbackMap] = useState<Record<string, string>>({});
  const [reviewBusyUid, setReviewBusyUid] = useState<string | null>(null);

  // Project modal & delete confirmation
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ForgeProject | null>(null);
  const [projectPendingDelete, setProjectPendingDelete] = useState<ForgeProject | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);

  // Announcements & Site Content
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null);
  const [announcementForm, setAnnouncementForm] = useState<AnnouncementInput>(
    EMPTY_ANNOUNCEMENT_FORM
  );
  const [announcementErrors, setAnnouncementErrors] = useState<Record<string, string>>({});
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);

  const [contentForm, setContentForm] = useState({
    communityNotice: siteContent.communityNotice,
    contactEmailDisplay: siteContent.contactEmailDisplay,
    hubLocationDisplay: siteContent.hubLocationDisplay,
    memberWelcomeNote: siteContent.memberWelcomeNote,
  });
  const [savingSiteContent, setSavingSiteContent] = useState(false);

  useEffect(() => {
    setContentForm({
      communityNotice: siteContent.communityNotice,
      contactEmailDisplay: siteContent.contactEmailDisplay,
      hubLocationDisplay: siteContent.hubLocationDisplay,
      memberWelcomeNote: siteContent.memberWelcomeNote,
    });
  }, [siteContent]);

  useEffect(() => {
    if (!authReady || !isAdmin || !user) return;
    let cancelled = false;
    async function loadAll() {
      setLoadingAdminData(true);
      setAdminError(null);
      try {
        const [uList, aList, pList, lList, mList, annList, eList] = await Promise.all([
          fetchAdminUsers(),
          fetchAdminApplications(),
          fetchAdminProjects(),
          fetchAdminTeamLeaders(),
          fetchAdminTeamMembers(),
          fetchAdminAnnouncements(),
          fetchAdminEnquiries(),
        ]);
        if (!cancelled) {
          setUsers(uList);
          setApplications(aList);
          setAdminProjects(pList);
          setTeamLeaders(lList);
          setTeamMembers(mList);
          setAnnouncements(annList);
          setEnquiries(eList);

          const initialTracks: Record<string, InnovationTrackName[]> = {};
          const initialFeedback: Record<string, string> = {};
          for (const app of aList) {
            initialTracks[app.uid] =
              app.assignedTracks.length > 0
                ? app.assignedTracks
                : app.preferredTracks;
            initialFeedback[app.uid] = app.adminFeedback || '';
          }
          setReviewTracksMap(initialTracks);
          setReviewFeedbackMap(initialFeedback);
        }
      } catch (err) {
        if (!cancelled) {
          setAdminError(
            err instanceof Error ? err.message : 'Unable to load administrator records.'
          );
        }
      } finally {
        if (!cancelled) setLoadingAdminData(false);
      }
    }
    void loadAll();
    return () => {
      cancelled = true;
    };
  }, [authReady, isAdmin, user]);

  // Overview stats
  const overviewStats = useMemo(() => {
    const totalUsers = users.length;
    const approvedMembers = users.filter((u) => u.memberStatus === 'ACTIVE').length;
    const pendingApps = applications.filter((a) => a.status === 'PENDING').length;
    const rejectedApps = applications.filter((a) => a.status === 'REJECTED').length;
    const publishedProjectsCount = adminProjects.filter(
      (p) => p.isPublished && !p.isPlaceholder
    ).length;
    const publishedLeadersCount = teamLeaders.filter(
      (l) => l.isVisible && l.isActive
    ).length;
    const publishedTeamMembersCount = teamMembers.filter(
      (m) => m.isVisible && m.isActive
    ).length;

    const perTrack = INNOVATION_TRACK_OPTIONS.map((track) => ({
      track,
      count: users.filter(
        (u) => u.memberStatus === 'ACTIVE' && u.assignedTracks.includes(track)
      ).length,
    }));

    return {
      totalUsers,
      approvedMembers,
      pendingApps,
      rejectedApps,
      publishedProjectsCount,
      publishedLeadersCount,
      publishedTeamMembersCount,
      perTrack,
    };
  }, [users, applications, adminProjects, teamLeaders, teamMembers]);

  const filteredUsers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return users.filter((u) => {
      const statusOk =
        memberStatusFilter === 'ALL' || u.memberStatus === memberStatusFilter;
      const queryOk =
        q.length === 0 ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.organization.toLowerCase().includes(q);
      return statusOk && queryOk;
    });
  }, [users, memberSearch, memberStatusFilter]);

  const filteredApplications = useMemo(() => {
    if (appFilter === 'ALL') return applications;
    return applications.filter((a) => a.status === appFilter);
  }, [applications, appFilter]);

  // Member actions
  const handleUpdateMemberStatus = async (
    uid: string,
    nextStatus: MemberStatus,
    tracks?: InnovationTrackName[]
  ) => {
    if (!authReady || !isAdmin || !user) return;
    setAdminError(null);
    setAdminNotice(null);
    try {
      await updateMemberStatusAdmin(uid, nextStatus, tracks);
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === uid
            ? {
                ...u,
                memberStatus: nextStatus,
                assignedTracks: tracks !== undefined ? tracks : u.assignedTracks,
              }
            : u
        )
      );
      setEditingMemberTracksUid(null);
      setAdminNotice(`Updated member account status to ${nextStatus}.`);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to update member status.'
      );
    }
  };

  // Application review actions
  const toggleReviewTrack = (appUid: string, track: InnovationTrackName) => {
    setReviewTracksMap((prev) => {
      const current = prev[appUid] || [];
      const next = current.includes(track)
        ? current.filter((t) => t !== track)
        : [...current, track];
      return { ...prev, [appUid]: next };
    });
  };

  const handleApplicationDecision = async (
    app: MembershipRecord,
    decision: 'APPROVED' | 'REJECTED'
  ) => {
    if (!authReady || !isAdmin || !user) return;
    const tracks = reviewTracksMap[app.uid] || app.preferredTracks;
    const feedback = reviewFeedbackMap[app.uid] || '';

    if (decision === 'APPROVED' && tracks.length === 0) {
      setAdminError('Assign at least one innovation track before approving.');
      return;
    }

    setReviewBusyUid(app.uid);
    setAdminError(null);
    setAdminNotice(null);

    try {
      await reviewMembershipApplication(app.uid, decision, feedback, tracks);
      const nowIso = new Date().toISOString();
      const finalTracks = decision === 'APPROVED' ? tracks : [];
      setApplications((prev) =>
        prev.map((a) =>
          a.uid === app.uid
            ? {
                ...a,
                status: decision,
                adminFeedback: feedback.trim(),
                assignedTracks: finalTracks,
                reviewedByUid: user.uid,
                reviewedByEmail: user.email || undefined,
                reviewedAtIso: nowIso,
              }
            : a
        )
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === app.uid
            ? {
                ...u,
                memberStatus: decision === 'APPROVED' ? 'ACTIVE' : 'PENDING',
                assignedTracks: finalTracks,
              }
            : u
        )
      );
      setAdminNotice(
        `${app.fullName}'s application marked as ${decision}.`
      );
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to save review decision.'
      );
    } finally {
      setReviewBusyUid(null);
    }
  };

  // Project management actions
  const handleOpenNewProject = () => {
    if (!authReady || !isAdmin || !user) return;
    setEditingProject(null);
    setAdminError(null);
    setProjectModalOpen(true);
  };

  const handleOpenEditProject = (proj: ForgeProject) => {
    if (!authReady || !isAdmin || !user) return;
    setEditingProject(proj);
    setAdminError(null);
    setProjectModalOpen(true);
  };

  const handleProjectSaved = async (saved: ForgeProject, isEdit: boolean) => {
    if (isEdit) {
      setAdminProjects((prev) =>
        prev.map((p) => (p.id === saved.id ? saved : p))
      );
      setAdminNotice(`Updated project "${saved.title}".`);
    } else {
      setAdminProjects((prev) => [saved, ...prev]);
      setAdminNotice(`Created project "${saved.title}".`);
    }
    await onProjectsRefresh();
  };

  const handleToggleProjectPublish = async (proj: ForgeProject) => {
    if (!authReady || !isAdmin || !user) return;
    const nextState = !proj.isPublished;
    setAdminError(null);
    try {
      await toggleProjectPublished(proj.id, nextState);
      setAdminProjects((prev) =>
        prev.map((p) => (p.id === proj.id ? { ...p, isPublished: nextState } : p))
      );
      await onProjectsRefresh();
      setAdminNotice(
        `${proj.title} is now ${nextState ? 'published publicly' : 'unpublished (draft)'}.`
      );
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Failed to toggle visibility.'
      );
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!projectPendingDelete || !authReady || !isAdmin || !user) return;
    setDeletingProject(true);
    setAdminError(null);
    try {
      await deleteFirestoreProject(projectPendingDelete.id, projectPendingDelete);
      setAdminProjects((prev) =>
        prev.filter((p) => p.id !== projectPendingDelete.id)
      );
      await onProjectsRefresh();
      setAdminNotice(`Deleted project "${projectPendingDelete.title}".`);
      setProjectPendingDelete(null);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Failed to delete project.'
      );
    } finally {
      setDeletingProject(false);
    }
  };

  // Announcements & Site Content
  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authReady || !isAdmin || !user) return;
    const errs = validateAnnouncementInput(announcementForm);
    setAnnouncementErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingAnnouncement(true);
    setAdminError(null);
    setAdminNotice(null);
    try {
      if (editingAnnouncementId) {
        const updated = await updateAnnouncement(
          editingAnnouncementId,
          announcementForm
        );
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === updated.id ? updated : a))
        );
        setAdminNotice('Announcement updated.');
      } else {
        const created = await createAnnouncement(announcementForm);
        setAnnouncements((prev) => [created, ...prev]);
        setAdminNotice('Announcement created.');
      }
      setEditingAnnouncementId(null);
      setAnnouncementForm(EMPTY_ANNOUNCEMENT_FORM);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to save announcement.'
      );
    } finally {
      setSavingAnnouncement(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!authReady || !isAdmin || !user) return;
    try {
      await deleteAnnouncement(id);
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      setAdminNotice('Announcement deleted.');
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to delete announcement.'
      );
    }
  };

  const handleSaveSiteContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authReady || !isAdmin || !user) return;
    setSavingSiteContent(true);
    setAdminError(null);
    setAdminNotice(null);
    try {
      const saved = await saveSiteContent({
        ...contentForm,
        socialLinks: siteContent.socialLinks,
      });
      onSiteContentUpdated(saved);
      setAdminNotice('Public organization notices and contact info updated.');
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to save site content.'
      );
    } finally {
      setSavingSiteContent(false);
    }
  };

  // Enquiries
  const handleEnquiryStatus = async (
    id: string,
    status: 'received' | 'reviewed' | 'resolved'
  ) => {
    if (!authReady || !isAdmin || !user) return;
    try {
      await updateEnquiryStatus(id, status);
      setEnquiries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status } : e))
      );
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Unable to update enquiry status.'
      );
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'members', label: 'Members', icon: <Users className="h-4 w-4" /> },
    { id: 'applications', label: 'Applications', icon: <FileText className="h-4 w-4" /> },
    { id: 'projects', label: 'Projects', icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'team', label: 'Team & Leadership', icon: <Award className="h-4 w-4" /> },
    { id: 'branding', label: 'Organization Branding', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'social', label: 'Social Media', icon: <Share2 className="h-4 w-4" /> },
    { id: 'content', label: 'Website Content', icon: <Megaphone className="h-4 w-4" /> },
    { id: 'enquiries', label: 'Enquiries', icon: <Mail className="h-4 w-4" /> },
  ];

  return (
    <div>
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <p className="text-xs font-semibold tracking-wider text-[#3B82F6] mb-3">
            Administration &amp; Governance
          </p>
          <h1 className="text-[clamp(1.85rem,3.6vw,3rem)] font-bold tracking-tight text-white max-w-3xl">
            INNOVATION FORGE Administrator Portal
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-[68ch]">
            Manage registered members, review membership applications, assign
            innovation tracks, publish projects, update announcements, and respond
            to enquiries.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {!authReady ? (
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-7 text-sm text-slate-400">
            Verifying administrator session...
          </div>
        ) : !user ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0B1221] p-7 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-[#FF6B00]" />
                <span>Restricted Administrator Access</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Sign in with an authorized, email-verified administrator account
                via Email &amp; Password or Google Sign-In. Public registration of
                administrator accounts is disabled and prevented by server rules.
              </p>
            </div>
            <div className="lg:col-span-7">
              <AuthPanel
                initialMode="login"
                allowRegister={false}
                title="Administrator Sign In"
                subtitle="Enter authorized administrator credentials or continue with verified Google Sign-In."
              />
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="rounded-xl border border-red-500/40 bg-[#0B1221] p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-red-400" />
                <span>Signed in as {user.email}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {user.emailVerified
                  ? 'This account does not hold administrator privileges. Standard members manage their profile and track progress from the Member Dashboard.'
                  : 'Your email address is not yet verified. Verified email and administrator authorization are required.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              {!user.emailVerified && (
                <button
                  type="button"
                  onClick={() => void refreshUserState()}
                  className="px-4 py-2 rounded-lg border border-[#3B82F6] text-xs font-semibold text-white hover:bg-[#101A2E] cursor-pointer"
                >
                  Refresh Verification
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-xs font-semibold text-white hover:bg-[#3B82F6] cursor-pointer"
              >
                Member Dashboard
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-slate-500 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Verified Admin Header Strip */}
            <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Verified Administrator: {user.email}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="px-3.5 py-2 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-[#3B82F6] cursor-pointer"
                >
                  Member View
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-slate-200 hover:border-slate-500 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            {/* Section Tab Bar */}
            <div
              role="tablist"
              aria-label="Administrator dashboard sections"
              className="flex flex-wrap gap-2 border-b border-slate-800 pb-4"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FF6B00] text-[#050A14]'
                        : 'border border-slate-800 bg-[#0B1221] text-slate-300 hover:text-white hover:border-slate-700'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {adminError && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/50 bg-red-950/30 p-4 flex items-start gap-2.5 text-xs text-red-200"
              >
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                <span>{adminError}</span>
              </div>
            )}

            {adminNotice && (
              <div
                role="status"
                className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-4 flex items-start gap-2.5 text-xs text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{adminNotice}</span>
              </div>
            )}

            {loadingAdminData ? (
              <p className="text-sm text-slate-400">
                Loading administrator workspace records...
              </p>
            ) : (
              <>
                {/* 1. OVERVIEW */}
                {activeTab === 'overview' && (
                  <div className="space-y-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-1.5">
                        <p className="text-xs text-slate-400">Registered Accounts</p>
                        <p className="text-3xl font-bold text-white tabular-nums">
                          {overviewStats.totalUsers}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-1.5">
                        <p className="text-xs text-slate-400">Approved Active Members</p>
                        <p className="text-3xl font-bold text-emerald-400 tabular-nums">
                          {overviewStats.approvedMembers}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-1.5">
                        <p className="text-xs text-slate-400">Pending Applications</p>
                        <p className="text-3xl font-bold text-[#FF6B00] tabular-nums">
                          {overviewStats.pendingApps}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-1.5">
                        <p className="text-xs text-slate-400">Rejected Applications</p>
                        <p className="text-3xl font-bold text-slate-300 tabular-nums">
                          {overviewStats.rejectedApps}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-1.5">
                        <p className="text-xs text-slate-400">Published Projects</p>
                        <p className="text-2xl font-bold text-[#FF6B00] tabular-nums">
                          {overviewStats.publishedProjectsCount}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-1.5">
                        <p className="text-xs text-slate-400">Published Team Leaders</p>
                        <p className="text-2xl font-bold text-[#3B82F6] tabular-nums">
                          {overviewStats.publishedLeadersCount}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-1.5">
                        <p className="text-xs text-slate-400">Public Team Members</p>
                        <p className="text-2xl font-bold text-white tabular-nums">
                          {overviewStats.publishedTeamMembersCount}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-4">
                      <h2 className="text-lg font-semibold text-white">
                        Active Members by Innovation Track
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {overviewStats.perTrack.map((item) => (
                          <div
                            key={item.track}
                            className="rounded-lg border border-slate-800 bg-[#050A14] p-4 space-y-1"
                          >
                            <p className="text-xs text-slate-400">{item.track}</p>
                            <p className="text-2xl font-bold text-[#3B82F6] tabular-nums">
                              {item.count}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. MEMBER MANAGEMENT */}
                {activeTab === 'members' && (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="relative w-full sm:w-80">
                        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="search"
                          value={memberSearch}
                          onChange={(e) => setMemberSearch(e.target.value)}
                          placeholder="Search name, email, or organisation..."
                          className="w-full rounded-lg border border-slate-800 bg-[#0B1221] pl-9 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(['ALL', 'PENDING', 'ACTIVE', 'SUSPENDED'] as const).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setMemberStatusFilter(st)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                memberStatusFilter === st
                                  ? 'bg-[#2563EB] text-white'
                                  : 'border border-slate-800 bg-[#0B1221] text-slate-300'
                              }`}
                            >
                              {st}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {filteredUsers.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        No registered member accounts match your filter.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {filteredUsers.map((member) => {
                          const isEditingTracks = editingMemberTracksUid === member.uid;
                          return (
                            <div
                              key={member.uid}
                              className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-4"
                            >
                              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-base font-semibold text-white">
                                      {member.fullName}
                                    </h3>
                                    <span className="font-mono text-xs text-slate-400">
                                      · {member.email}
                                    </span>
                                    <span
                                      className={`font-mono text-xs font-semibold ${
                                        member.memberStatus === 'ACTIVE'
                                          ? 'text-emerald-400'
                                          : member.memberStatus === 'SUSPENDED'
                                            ? 'text-red-400'
                                            : 'text-[#FF6B00]'
                                      }`}
                                    >
                                      · {member.memberStatus}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-400">
                                    {member.organization || 'No organisation set'}
                                    {member.background ? ` · ${member.background}` : ''}
                                    {member.yearOfStudy ? ` · ${member.yearOfStudy}` : ''}
                                    {member.phone ? ` · ${member.phone}` : ''}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isEditingTracks) {
                                        setEditingMemberTracksUid(null);
                                      } else {
                                        setEditingMemberTracksUid(member.uid);
                                        setMemberTracksDraft(member.assignedTracks);
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-[#3B82F6] cursor-pointer"
                                  >
                                    {isEditingTracks ? 'Cancel Tracks' : 'Edit Tracks'}
                                  </button>

                                  {member.memberStatus !== 'SUSPENDED' ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleUpdateMemberStatus(
                                          member.uid,
                                          'SUSPENDED'
                                        )
                                      }
                                      className="px-3 py-1.5 rounded-lg border border-red-500/40 bg-[#050A14] text-xs font-semibold text-red-300 hover:border-red-400 cursor-pointer"
                                    >
                                      Suspend
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleUpdateMemberStatus(
                                          member.uid,
                                          'ACTIVE'
                                        )
                                      }
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                                    >
                                      Reactivate
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs border-t border-slate-800/80 pt-3">
                                <div>
                                  <span className="text-slate-500">Assigned Tracks: </span>
                                  <span className="text-slate-200">
                                    {member.assignedTracks.length > 0
                                      ? member.assignedTracks.join(' · ')
                                      : 'None assigned'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500">Skills: </span>
                                  <span className="text-slate-200">
                                    {member.skills || 'Not supplied'}
                                  </span>
                                </div>
                              </div>

                              {isEditingTracks && (
                                <div className="rounded-lg border border-slate-700 bg-[#050A14] p-4 space-y-3">
                                  <p className="text-xs font-semibold text-white">
                                    Update Assigned Tracks for {member.fullName}
                                  </p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {INNOVATION_TRACK_OPTIONS.map((track) => {
                                      const checked = memberTracksDraft.includes(track);
                                      return (
                                        <label
                                          key={track}
                                          className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer"
                                        >
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() =>
                                              setMemberTracksDraft((prev) =>
                                                prev.includes(track)
                                                  ? prev.filter((t) => t !== track)
                                                  : [...prev, track]
                                              )
                                            }
                                            className="h-4 w-4 rounded border-slate-600"
                                          />
                                          <span>{track}</span>
                                        </label>
                                      );
                                    })}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleUpdateMemberStatus(
                                        member.uid,
                                        member.memberStatus,
                                        memberTracksDraft
                                      )
                                    }
                                    className="px-4 py-2 rounded-lg bg-[#2563EB] text-xs font-semibold text-white hover:bg-[#3B82F6] cursor-pointer"
                                  >
                                    Save Track Assignment
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. APPLICATION REVIEW */}
                {activeTab === 'applications' && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <h2 className="text-lg font-semibold text-white">
                        Membership Applications ({filteredApplications.length})
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setAppFilter(st)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                appFilter === st
                                  ? 'bg-[#2563EB] text-white'
                                  : 'border border-slate-800 bg-[#0B1221] text-slate-300'
                              }`}
                            >
                              {st}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {filteredApplications.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        No applications match this status filter.
                      </p>
                    ) : (
                      <div className="space-y-5">
                        {filteredApplications.map((app) => {
                          const assignedDraft =
                            reviewTracksMap[app.uid] || app.preferredTracks;
                          const feedbackDraft = reviewFeedbackMap[app.uid] || '';
                          const busy = reviewBusyUid === app.uid;
                          return (
                            <div
                              key={app.id}
                              className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-5"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
                                <div>
                                  <h3 className="text-lg font-semibold text-white">
                                    {app.fullName}
                                  </h3>
                                  <p className="text-xs text-slate-400">
                                    {app.email} · {app.phone} · {app.organization}
                                  </p>
                                </div>
                                <span
                                  className={`font-mono text-xs font-semibold ${
                                    app.status === 'APPROVED'
                                      ? 'text-emerald-400'
                                      : app.status === 'REJECTED'
                                        ? 'text-red-400'
                                        : 'text-[#FF6B00]'
                                  }`}
                                >
                                  STATUS: {app.status}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                <div>
                                  <p className="text-slate-500">Course / Background</p>
                                  <p className="text-slate-200 mt-0.5">
                                    {app.background}
                                    {app.yearOfStudy ? ` (${app.yearOfStudy})` : ''}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-slate-500">Skills &amp; Experience</p>
                                  <p className="text-slate-200 mt-0.5">{app.skills}</p>
                                </div>
                                <div>
                                  <p className="text-slate-500">Personal Introduction</p>
                                  <p className="text-slate-300 mt-0.5 leading-relaxed">
                                    {app.introduction}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-slate-500">Motivation</p>
                                  <p className="text-slate-300 mt-0.5 leading-relaxed">
                                    {app.motivation}
                                  </p>
                                </div>
                              </div>

                              <div className="rounded-lg border border-slate-800 bg-[#050A14] p-4 space-y-4">
                                <div className="text-xs">
                                  <span className="text-slate-400">Preferred Tracks: </span>
                                  <span className="text-white font-medium">
                                    {app.preferredTracks.join(' · ')}
                                  </span>
                                </div>

                                <div>
                                  <p className="text-xs font-medium text-slate-200 mb-2">
                                    Assign Innovation Tracks (on Approval)
                                  </p>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {INNOVATION_TRACK_OPTIONS.map((track) => (
                                      <label
                                        key={track}
                                        className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={assignedDraft.includes(track)}
                                          onChange={() =>
                                            toggleReviewTrack(app.uid, track)
                                          }
                                          className="h-4 w-4 rounded border-slate-600"
                                        />
                                        <span>{track}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                                    Feedback or Rejection Reason (Visible to Applicant)
                                  </label>
                                  <textarea
                                    rows={2}
                                    maxLength={VALIDATION_RULES.membership.feedbackMax}
                                    value={feedbackDraft}
                                    onChange={(e) =>
                                      setReviewFeedbackMap((prev) => ({
                                        ...prev,
                                        [app.uid]: e.target.value,
                                      }))
                                    }
                                    placeholder="Welcome note, track expectations, or feedback..."
                                    className="w-full rounded-lg border border-slate-700 bg-[#0B1221] px-3 py-2 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                                  />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex flex-wrap gap-2.5">
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() =>
                                        void handleApplicationDecision(app, 'APPROVED')
                                      }
                                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
                                    >
                                      <UserCheck className="h-3.5 w-3.5" />
                                      Approve &amp; Assign Tracks
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() =>
                                        void handleApplicationDecision(app, 'REJECTED')
                                      }
                                      className="px-4 py-2 rounded-lg border border-red-500/50 bg-[#0B1221] text-xs font-semibold text-red-300 hover:border-red-400 disabled:opacity-60 cursor-pointer"
                                    >
                                      Reject Application
                                    </button>
                                  </div>

                                  {app.reviewedByEmail && (
                                    <p className="text-[11px] font-mono text-slate-400">
                                      Last reviewed by {app.reviewedByEmail}
                                      {app.reviewedAtIso
                                        ? ` on ${new Date(app.reviewedAtIso).toLocaleDateString()}`
                                        : ''}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. PROJECT MANAGEMENT */}
                {activeTab === 'projects' && (
                  <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-lg font-semibold text-white">
                          Project Portfolio Management
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Create, edit, publish/unpublish, manage cover &amp; gallery images, or delete projects synced to /projects.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenNewProject}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                      >
                        <Plus className="h-4 w-4" />
                        Add Project
                      </button>
                    </div>

                    {adminProjects.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No Firestore project documents created yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {adminProjects.map((proj) => (
                          <div
                            key={proj.id}
                            className="rounded-lg border border-slate-800 bg-[#050A14] px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                          >
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div className="h-14 w-20 rounded-md border border-slate-800 bg-[#0B1221] overflow-hidden shrink-0 flex items-center justify-center">
                                {proj.coverImage?.url ? (
                                  <img
                                    src={proj.coverImage.url}
                                    alt={proj.title}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <FolderKanban className="h-5 w-5 text-slate-600" />
                                )}
                              </div>

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-semibold text-white">
                                    {proj.title}
                                  </p>
                                  <span
                                    className={`font-mono text-[11px] ${
                                      proj.isPublished ? 'text-emerald-400' : 'text-amber-400'
                                    }`}
                                  >
                                    {proj.isPublished ? '· PUBLISHED' : '· DRAFT (HIDDEN)'}
                                  </span>
                                  {proj.isPlaceholder && (
                                    <span className="font-mono text-[11px] text-[#FF6B00]">
                                      · LEGACY PLACEHOLDER (HIDDEN PUBLICLY)
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-400">
                                  {proj.area} · {proj.status}
                                  {proj.galleryImages.length > 0 && (
                                    <span className="inline-flex items-center gap-1 ml-2 text-[#3B82F6]">
                                      · <Images className="h-3 w-3 inline" /> {proj.galleryImages.length} gallery
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleToggleProjectPublish(proj)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:border-[#3B82F6] cursor-pointer"
                              >
                                {proj.isPublished ? (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5" />
                                    Unpublish
                                  </>
                                ) : (
                                  <>
                                    <Eye className="h-3.5 w-3.5" />
                                    Publish
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                aria-label={`Edit ${proj.title}`}
                                onClick={() => handleOpenEditProject(proj)}
                                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:border-[#3B82F6] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Delete ${proj.title}`}
                                onClick={() => setProjectPendingDelete(proj)}
                                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/40 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 4B. TEAM LEADERSHIP & MEMBER MANAGEMENT */}
                {activeTab === 'team' && (
                  <TeamManagementPanel
                    leaders={teamLeaders}
                    members={teamMembers}
                    projects={adminProjects}
                    onLeadersChange={setTeamLeaders}
                    onMembersChange={setTeamMembers}
                    onError={setAdminError}
                    onNotice={setAdminNotice}
                  />
                )}

                {/* 5. WEBSITE CONTENT & ANNOUNCEMENTS */}
                {activeTab === 'content' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Announcements Manager */}
                    <div className="lg:col-span-7 space-y-6">
                      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-4">
                        <h2 className="text-lg font-semibold text-white">
                          {editingAnnouncementId
                            ? 'Edit Announcement'
                            : 'Publish Community Announcement'}
                        </h2>
                        <form onSubmit={handleSaveAnnouncement} className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="sm:col-span-2">
                              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                                Headline
                              </label>
                              <input
                                type="text"
                                maxLength={VALIDATION_RULES.announcement.titleMax}
                                value={announcementForm.title}
                                onChange={(e) =>
                                  setAnnouncementForm((p) => ({
                                    ...p,
                                    title: e.target.value,
                                  }))
                                }
                                placeholder="e.g., Cohort Onboarding Session"
                                className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                              />
                              {announcementErrors.title && (
                                <p className="mt-1 text-xs text-red-400">
                                  {announcementErrors.title}
                                </p>
                              )}
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                                Category
                              </label>
                              <select
                                value={announcementForm.category}
                                onChange={(e) =>
                                  setAnnouncementForm((p) => ({
                                    ...p,
                                    category: e.target.value as AnnouncementCategory,
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                              >
                                {ANNOUNCEMENT_CATEGORIES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-300 mb-1.5">
                              Announcement Content
                            </label>
                            <textarea
                              rows={3}
                              maxLength={VALIDATION_RULES.announcement.contentMax}
                              value={announcementForm.content}
                              onChange={(e) =>
                                setAnnouncementForm((p) => ({
                                  ...p,
                                  content: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                            />
                            {announcementErrors.content && (
                              <p className="mt-1 text-xs text-red-400">
                                {announcementErrors.content}
                              </p>
                            )}
                          </div>

                          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={announcementForm.isPublished}
                              onChange={(e) =>
                                setAnnouncementForm((p) => ({
                                  ...p,
                                  isPublished: e.target.checked,
                                }))
                              }
                              className="h-4 w-4 rounded border-slate-600"
                            />
                            Visible to active members &amp; public updates
                          </label>

                          <div className="flex items-center gap-3">
                            <button
                              type="submit"
                              disabled={savingAnnouncement}
                              className="px-4 py-2 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] disabled:opacity-60 cursor-pointer"
                            >
                              {savingAnnouncement
                                ? 'Saving...'
                                : editingAnnouncementId
                                  ? 'Update Announcement'
                                  : 'Save Announcement'}
                            </button>
                            {editingAnnouncementId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAnnouncementId(null);
                                  setAnnouncementForm(EMPTY_ANNOUNCEMENT_FORM);
                                }}
                                className="px-3 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </form>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-3">
                        <h3 className="text-base font-semibold text-white">
                          Existing Announcements ({announcements.length})
                        </h3>
                        {announcements.length === 0 ? (
                          <p className="text-xs text-slate-400">
                            No announcements created yet.
                          </p>
                        ) : (
                          announcements.map((ann) => (
                            <div
                              key={ann.id}
                              className="rounded-lg border border-slate-800 bg-[#050A14] p-4 flex items-start justify-between gap-4"
                            >
                              <div className="space-y-1">
                                <p className="text-xs font-mono text-[#3B82F6]">
                                  {ann.category} ·{' '}
                                  {ann.isPublished ? 'Published' : 'Draft'}
                                </p>
                                <p className="text-sm font-semibold text-white">
                                  {ann.title}
                                </p>
                                <p className="text-xs text-slate-300">{ann.content}</p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAnnouncementId(ann.id);
                                    setAnnouncementForm({
                                      title: ann.title,
                                      category: ann.category,
                                      content: ann.content,
                                      isPublished: ann.isPublished,
                                    });
                                  }}
                                  className="p-2 rounded border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteAnnouncement(ann.id)}
                                  className="p-2 rounded border border-slate-800 text-slate-400 hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Editable Site Information & Website Visuals */}
                    <div className="lg:col-span-5 space-y-6">
                      <form
                        onSubmit={handleSaveSiteContent}
                        className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-4"
                      >
                        <h2 className="text-lg font-semibold text-white">
                          Editable Site Information
                        </h2>
                        <p className="text-xs text-slate-400">
                          Update public contact details and member workspace notices.
                        </p>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Public Community Notice
                          </label>
                          <textarea
                            rows={3}
                            maxLength={VALIDATION_RULES.siteContent.noticeMax}
                            value={contentForm.communityNotice}
                            onChange={(e) =>
                              setContentForm((p) => ({
                                ...p,
                                communityNotice: e.target.value,
                              }))
                            }
                            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Contact Email Display
                          </label>
                          <input
                            type="text"
                            maxLength={VALIDATION_RULES.siteContent.emailMax}
                            value={contentForm.contactEmailDisplay}
                            onChange={(e) =>
                              setContentForm((p) => ({
                                ...p,
                                contactEmailDisplay: e.target.value,
                              }))
                            }
                            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Hub Location Display
                          </label>
                          <input
                            type="text"
                            maxLength={VALIDATION_RULES.siteContent.locationMax}
                            value={contentForm.hubLocationDisplay}
                            onChange={(e) =>
                              setContentForm((p) => ({
                                ...p,
                                hubLocationDisplay: e.target.value,
                              }))
                            }
                            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1.5">
                            Member Dashboard Welcome Note
                          </label>
                          <textarea
                            rows={3}
                            maxLength={VALIDATION_RULES.siteContent.welcomeMax}
                            value={contentForm.memberWelcomeNote}
                            onChange={(e) =>
                              setContentForm((p) => ({
                                ...p,
                                memberWelcomeNote: e.target.value,
                              }))
                            }
                            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={savingSiteContent}
                          className="w-full px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] disabled:opacity-60 cursor-pointer"
                        >
                          {savingSiteContent ? 'Saving...' : 'Save Site Content'}
                        </button>
                      </form>

                      <WebsiteImagesPanel
                        siteContent={siteContent}
                        onSiteContentUpdated={onSiteContentUpdated}
                        onError={setAdminError}
                        onNotice={setAdminNotice}
                      />
                    </div>
                  </div>
                )}

                {/* 5a. ORGANIZATION BRANDING */}
                {activeTab === 'branding' && (
                  <OrganizationBrandingPanel
                    siteContent={siteContent}
                    onSiteContentUpdated={onSiteContentUpdated}
                    onError={setAdminError}
                    onNotice={setAdminNotice}
                  />
                )}

                {/* 5b. SOCIAL MEDIA MANAGEMENT */}
                {activeTab === 'social' && (
                  <SocialMediaManagementPanel
                    siteContent={siteContent}
                    onSiteContentUpdated={onSiteContentUpdated}
                  />
                )}

                {/* 6. CONTACT ENQUIRIES */}
                {activeTab === 'enquiries' && (
                  <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold text-white">
                        Contact Enquiries
                      </h2>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {enquiries.length} total
                      </span>
                    </div>

                    {enquiries.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No enquiries submitted yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {enquiries.map((enq) => (
                          <div
                            key={enq.id}
                            className="rounded-lg border border-slate-800 bg-[#050A14] p-4 space-y-2"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-white">
                                {enq.name}{' '}
                                <span className="text-xs font-normal text-slate-400">
                                  ({enq.enquiryType})
                                </span>
                              </p>
                              <select
                                aria-label={`Enquiry status for ${enq.name}`}
                                value={enq.status}
                                onChange={(e) =>
                                  void handleEnquiryStatus(
                                    enq.id,
                                    e.target.value as
                                      | 'received'
                                      | 'reviewed'
                                      | 'resolved'
                                  )
                                }
                                className="rounded border border-slate-700 bg-[#0B1221] px-2.5 py-1 text-xs text-white"
                              >
                                <option value="received">received</option>
                                <option value="reviewed">reviewed</option>
                                <option value="resolved">resolved</option>
                              </select>
                            </div>
                            <p className="text-xs text-slate-400">
                              {enq.email}
                              {enq.organization ? ` · ${enq.organization}` : ''}
                            </p>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {enq.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>

      {/* Admin-only Project Create / Edit Modal */}
      <ProjectEditorModal
        open={projectModalOpen}
        editingProject={editingProject}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
        onSaved={handleProjectSaved}
      />

      {/* Project Delete Confirmation Dialog */}
      <ConfirmDialog
        open={projectPendingDelete !== null}
        title={`Delete project "${projectPendingDelete?.title || ''}"?`}
        description="This permanently deletes the project record from Firestore and removes its uploaded cover and gallery images from Cloudinary."
        confirmLabel="Delete Project"
        busy={deletingProject}
        onConfirm={handleConfirmDeleteProject}
        onCancel={() => setProjectPendingDelete(null)}
      />
    </div>
  );
}
