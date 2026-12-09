import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  SUGGESTED_LEADERSHIP_POSITIONS,
  TEAM_DEPARTMENT_OPTIONS,
} from '../data/forgeContent';
import {
  createTeamLeader,
  createTeamMember,
  deleteTeamLeader,
  deleteTeamMember,
  generateSafeId,
  updateTeamLeader,
  updateTeamMember,
  validateTeamLeaderInput,
  validateTeamMemberInput,
} from '../services/forgeService';
import { deleteManagedImage, uploadManagedImage } from '../services/storageService';
import {
  ForgeProject,
  StoredImageAsset,
  TeamLeaderInput,
  TeamLeaderProfile,
  TeamMemberInput,
  TeamMemberProfile,
} from '../types/forge';
import { ConfirmDialog } from './ConfirmDialog';
import { SingleImageUploadField } from './ImageUploadField';

interface TeamManagementPanelProps {
  leaders: TeamLeaderProfile[];
  members: TeamMemberProfile[];
  projects: ForgeProject[];
  onLeadersChange: React.Dispatch<React.SetStateAction<TeamLeaderProfile[]>>;
  onMembersChange: React.Dispatch<React.SetStateAction<TeamMemberProfile[]>>;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

const EMPTY_LEADER_FORM: TeamLeaderInput = {
  fullName: '',
  position: '',
  department: TEAM_DEPARTMENT_OPTIONS[0],
  biography: '',
  expertiseText: '',
  photo: null,
  links: { github: '', linkedin: '', x: '', website: '' },
  displayOrder: 1,
  isActive: true,
  isVisible: true,
};

const EMPTY_MEMBER_FORM: TeamMemberInput = {
  fullName: '',
  roleTitle: '',
  department: TEAM_DEPARTMENT_OPTIONS[3],
  assignedProjects: [],
  biography: '',
  skillsText: '',
  photo: null,
  links: { github: '', linkedin: '', x: '', website: '' },
  displayOrder: 1,
  isActive: true,
  isVisible: true,
};

function sortByOrder<T extends { displayOrder: number; fullName: string }>(
  list: T[]
): T[] {
  return [...list].sort(
    (a, b) => a.displayOrder - b.displayOrder || a.fullName.localeCompare(b.fullName)
  );
}

export function TeamManagementPanel({
  leaders,
  members,
  projects,
  onLeadersChange,
  onMembersChange,
  onError,
  onNotice,
}: TeamManagementPanelProps) {
  const { user, authReady, isAdmin } = useAuth();

  // --- Leader modal state ---
  const [leaderModalOpen, setLeaderModalOpen] = useState(false);
  const [editingLeader, setEditingLeader] = useState<TeamLeaderProfile | null>(null);
  const [leaderTargetId, setLeaderTargetId] = useState('');
  const [leaderForm, setLeaderForm] = useState<TeamLeaderInput>(EMPTY_LEADER_FORM);
  const [leaderErrors, setLeaderErrors] = useState<Record<string, string>>({});
  const [leaderModalError, setLeaderModalError] = useState<string | null>(null);
  const [leaderStagedPhoto, setLeaderStagedPhoto] = useState<File | null>(null);
  const [leaderPhotoProgress, setLeaderPhotoProgress] = useState<number | null>(null);
  const [leaderRemovedPhotoPath, setLeaderRemovedPhotoPath] = useState<string | null>(null);
  const [savingLeader, setSavingLeader] = useState(false);

  // --- Member modal state ---
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberProfile | null>(null);
  const [memberTargetId, setMemberTargetId] = useState('');
  const [memberForm, setMemberForm] = useState<TeamMemberInput>(EMPTY_MEMBER_FORM);
  const [customProjectInput, setCustomProjectInput] = useState('');
  const [memberErrors, setMemberErrors] = useState<Record<string, string>>({});
  const [memberModalError, setMemberModalError] = useState<string | null>(null);
  const [memberStagedPhoto, setMemberStagedPhoto] = useState<File | null>(null);
  const [memberPhotoProgress, setMemberPhotoProgress] = useState<number | null>(null);
  const [memberRemovedPhotoPath, setMemberRemovedPhotoPath] = useState<string | null>(null);
  const [savingMember, setSavingMember] = useState(false);

  // --- Confirmation modal ---
  const [confirmTarget, setConfirmTarget] = useState<
    | { type: 'leader'; item: TeamLeaderProfile }
    | { type: 'member'; item: TeamMemberProfile }
    | null
  >(null);
  const [deletingTarget, setDeletingTarget] = useState(false);

  const openNewLeader = () => {
    if (!authReady || !isAdmin || !user) return;
    const nextOrder =
      leaders.length > 0
        ? Math.max(...leaders.map((l) => l.displayOrder)) + 1
        : 1;
    setEditingLeader(null);
    setLeaderTargetId(generateSafeId('leader'));
    setLeaderForm({ ...EMPTY_LEADER_FORM, displayOrder: nextOrder });
    setLeaderErrors({});
    setLeaderModalError(null);
    setLeaderStagedPhoto(null);
    setLeaderPhotoProgress(null);
    setLeaderRemovedPhotoPath(null);
    setLeaderModalOpen(true);
  };

  const openEditLeader = (leader: TeamLeaderProfile) => {
    if (!authReady || !isAdmin || !user) return;
    setEditingLeader(leader);
    setLeaderTargetId(leader.id);
    setLeaderForm({
      fullName: leader.fullName,
      position: leader.position,
      department: leader.department,
      biography: leader.biography,
      expertiseText: leader.expertise.join(', '),
      photo: leader.photo || null,
      links: {
        github: leader.links.github || '',
        linkedin: leader.links.linkedin || '',
        x: leader.links.x || '',
        website: leader.links.website || '',
      },
      displayOrder: leader.displayOrder,
      isActive: leader.isActive,
      isVisible: leader.isVisible,
    });
    setLeaderErrors({});
    setLeaderModalError(null);
    setLeaderStagedPhoto(null);
    setLeaderPhotoProgress(null);
    setLeaderRemovedPhotoPath(null);
    setLeaderModalOpen(true);
  };

  const handleSaveLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authReady || !isAdmin || !user) return;

    const errs = validateTeamLeaderInput(leaderForm);
    setLeaderErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingLeader(true);
    setLeaderModalError(null);
    onError(null);
    onNotice(null);

    const entityId = editingLeader
      ? editingLeader.id
      : leaderTargetId || generateSafeId('leader');
    let finalPhoto: StoredImageAsset | null = leaderForm.photo;
    let uploadedNewPath: string | null = null;
    const oldPhotoPathToClean =
      leaderStagedPhoto && leaderForm.photo
        ? leaderForm.photo.storagePath
        : leaderRemovedPhotoPath;

    try {
      if (leaderStagedPhoto) {
        setLeaderPhotoProgress(0);
        finalPhoto = await uploadManagedImage({
          folder: 'teamLeaders',
          entityId,
          file: leaderStagedPhoto,
          onProgress: (pct) => setLeaderPhotoProgress(pct),
        });
        uploadedNewPath = finalPhoto.storagePath;
        setLeaderPhotoProgress(null);
      }

      const payload: TeamLeaderInput = {
        ...leaderForm,
        photo: finalPhoto,
      };

      if (editingLeader) {
        const updated = await updateTeamLeader(editingLeader.id, payload);
        onLeadersChange((prev) =>
          sortByOrder(prev.map((l) => (l.id === updated.id ? updated : l)))
        );
        onNotice(`Updated leadership profile for "${updated.fullName}".`);
      } else {
        const created = await createTeamLeader(payload, entityId);
        onLeadersChange((prev) => sortByOrder([...prev, created]));
        onNotice(`Added leadership profile "${created.fullName}".`);
      }

      if (oldPhotoPathToClean && oldPhotoPathToClean !== finalPhoto?.storagePath) {
        await deleteManagedImage(oldPhotoPathToClean);
      }
      setLeaderModalOpen(false);
    } catch (err) {
      if (uploadedNewPath) {
        await deleteManagedImage(uploadedNewPath);
      }
      setLeaderPhotoProgress(null);
      setLeaderModalError(
        err instanceof Error ? err.message : 'Unable to save team leader.'
      );
    } finally {
      setSavingLeader(false);
    }
  };

  const handleToggleLeaderVisible = async (leader: TeamLeaderProfile) => {
    if (!authReady || !isAdmin || !user) return;
    onError(null);
    const nextVisible = !leader.isVisible;
    try {
      const updated = await updateTeamLeader(leader.id, {
        fullName: leader.fullName,
        position: leader.position,
        department: leader.department,
        biography: leader.biography,
        expertiseText: leader.expertise.join(', '),
        photo: leader.photo || null,
        links: leader.links,
        displayOrder: leader.displayOrder,
        isActive: leader.isActive,
        isVisible: nextVisible,
      });
      onLeadersChange((prev) =>
        sortByOrder(prev.map((l) => (l.id === leader.id ? updated : l)))
      );
      onNotice(
        `${leader.fullName} is now ${nextVisible ? 'visible on /team' : 'hidden from /team'}.`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update visibility.');
    }
  };

  const handleMoveLeaderOrder = async (
    leader: TeamLeaderProfile,
    direction: -1 | 1
  ) => {
    if (!authReady || !isAdmin || !user) return;
    const nextOrder = Math.max(0, Math.min(9999, leader.displayOrder + direction));
    if (nextOrder === leader.displayOrder) return;
    onError(null);
    try {
      const updated = await updateTeamLeader(leader.id, {
        fullName: leader.fullName,
        position: leader.position,
        department: leader.department,
        biography: leader.biography,
        expertiseText: leader.expertise.join(', '),
        photo: leader.photo || null,
        links: leader.links,
        displayOrder: nextOrder,
        isActive: leader.isActive,
        isVisible: leader.isVisible,
      });
      onLeadersChange((prev) =>
        sortByOrder(prev.map((l) => (l.id === leader.id ? updated : l)))
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  // --- Member modal handlers ---
  const openNewMember = () => {
    if (!authReady || !isAdmin || !user) return;
    const nextOrder =
      members.length > 0
        ? Math.max(...members.map((m) => m.displayOrder)) + 1
        : 1;
    setEditingMember(null);
    setMemberTargetId(generateSafeId('member'));
    setMemberForm({ ...EMPTY_MEMBER_FORM, displayOrder: nextOrder });
    setCustomProjectInput('');
    setMemberErrors({});
    setMemberModalError(null);
    setMemberStagedPhoto(null);
    setMemberPhotoProgress(null);
    setMemberRemovedPhotoPath(null);
    setMemberModalOpen(true);
  };

  const openEditMember = (member: TeamMemberProfile) => {
    if (!authReady || !isAdmin || !user) return;
    setEditingMember(member);
    setMemberTargetId(member.id);
    setMemberForm({
      fullName: member.fullName,
      roleTitle: member.roleTitle,
      department: member.department,
      assignedProjects: member.assignedProjects,
      biography: member.biography,
      skillsText: member.skills.join(', '),
      photo: member.photo || null,
      links: {
        github: member.links.github || '',
        linkedin: member.links.linkedin || '',
        x: member.links.x || '',
        website: member.links.website || '',
      },
      displayOrder: member.displayOrder,
      isActive: member.isActive,
      isVisible: member.isVisible,
    });
    setCustomProjectInput('');
    setMemberErrors({});
    setMemberModalError(null);
    setMemberStagedPhoto(null);
    setMemberPhotoProgress(null);
    setMemberRemovedPhotoPath(null);
    setMemberModalOpen(true);
  };

  const toggleMemberAssignedProject = (projectTitle: string) => {
    setMemberForm((prev) => {
      const exists = prev.assignedProjects.includes(projectTitle);
      return {
        ...prev,
        assignedProjects: exists
          ? prev.assignedProjects.filter((p) => p !== projectTitle)
          : [...prev.assignedProjects, projectTitle].slice(0, 12),
      };
    });
  };

  const handleAddCustomAssignedProject = () => {
    const clean = customProjectInput.trim().slice(0, 120);
    if (!clean) return;
    if (!memberForm.assignedProjects.includes(clean)) {
      setMemberForm((prev) => ({
        ...prev,
        assignedProjects: [...prev.assignedProjects, clean].slice(0, 12),
      }));
    }
    setCustomProjectInput('');
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authReady || !isAdmin || !user) return;

    const errs = validateTeamMemberInput(memberForm);
    setMemberErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingMember(true);
    setMemberModalError(null);
    onError(null);
    onNotice(null);

    const entityId = editingMember
      ? editingMember.id
      : memberTargetId || generateSafeId('member');
    let finalPhoto: StoredImageAsset | null = memberForm.photo;
    let uploadedNewPath: string | null = null;
    const oldPhotoPathToClean =
      memberStagedPhoto && memberForm.photo
        ? memberForm.photo.storagePath
        : memberRemovedPhotoPath;

    try {
      if (memberStagedPhoto) {
        setMemberPhotoProgress(0);
        finalPhoto = await uploadManagedImage({
          folder: 'teamMembers',
          entityId,
          file: memberStagedPhoto,
          onProgress: (pct) => setMemberPhotoProgress(pct),
        });
        uploadedNewPath = finalPhoto.storagePath;
        setMemberPhotoProgress(null);
      }

      const payload: TeamMemberInput = {
        ...memberForm,
        photo: finalPhoto,
      };

      if (editingMember) {
        const updated = await updateTeamMember(editingMember.id, payload);
        onMembersChange((prev) =>
          sortByOrder(prev.map((m) => (m.id === updated.id ? updated : m)))
        );
        onNotice(`Updated team member "${updated.fullName}".`);
      } else {
        const created = await createTeamMember(payload, entityId);
        onMembersChange((prev) => sortByOrder([...prev, created]));
        onNotice(`Added team member "${created.fullName}" to /team directory.`);
      }

      if (oldPhotoPathToClean && oldPhotoPathToClean !== finalPhoto?.storagePath) {
        await deleteManagedImage(oldPhotoPathToClean);
      }
      setMemberModalOpen(false);
    } catch (err) {
      if (uploadedNewPath) {
        await deleteManagedImage(uploadedNewPath);
      }
      setMemberPhotoProgress(null);
      setMemberModalError(
        err instanceof Error ? err.message : 'Unable to save team member.'
      );
    } finally {
      setSavingMember(false);
    }
  };

  const handleToggleMemberVisible = async (member: TeamMemberProfile) => {
    if (!authReady || !isAdmin || !user) return;
    onError(null);
    const nextVisible = !member.isVisible;
    try {
      const updated = await updateTeamMember(member.id, {
        fullName: member.fullName,
        roleTitle: member.roleTitle,
        department: member.department,
        assignedProjects: member.assignedProjects,
        biography: member.biography,
        skillsText: member.skills.join(', '),
        photo: member.photo || null,
        links: member.links,
        displayOrder: member.displayOrder,
        isActive: member.isActive,
        isVisible: nextVisible,
      });
      onMembersChange((prev) =>
        sortByOrder(prev.map((m) => (m.id === member.id ? updated : m)))
      );
      onNotice(
        `${member.fullName} is now ${nextVisible ? 'visible on /team' : 'hidden from /team'}.`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update visibility.');
    }
  };

  const handleMoveMemberOrder = async (
    member: TeamMemberProfile,
    direction: -1 | 1
  ) => {
    if (!authReady || !isAdmin || !user) return;
    const nextOrder = Math.max(0, Math.min(9999, member.displayOrder + direction));
    if (nextOrder === member.displayOrder) return;
    onError(null);
    try {
      const updated = await updateTeamMember(member.id, {
        fullName: member.fullName,
        roleTitle: member.roleTitle,
        department: member.department,
        assignedProjects: member.assignedProjects,
        biography: member.biography,
        skillsText: member.skills.join(', '),
        photo: member.photo || null,
        links: member.links,
        displayOrder: nextOrder,
        isActive: member.isActive,
        isVisible: member.isVisible,
      });
      onMembersChange((prev) =>
        sortByOrder(prev.map((m) => (m.id === member.id ? updated : m)))
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  const handleConfirmedDelete = async () => {
    if (!confirmTarget || !authReady || !isAdmin || !user) return;
    setDeletingTarget(true);
    onError(null);
    onNotice(null);
    try {
      if (confirmTarget.type === 'leader') {
        await deleteTeamLeader(confirmTarget.item);
        onLeadersChange((prev) =>
          prev.filter((l) => l.id !== confirmTarget.item.id)
        );
        onNotice(
          `Removed leadership profile "${confirmTarget.item.fullName}".`
        );
      } else {
        await deleteTeamMember(confirmTarget.item);
        onMembersChange((prev) =>
          prev.filter((m) => m.id !== confirmTarget.item.id)
        );
        onNotice(
          `Removed "${confirmTarget.item.fullName}" from public team directory. User authentication and membership records were not modified.`
        );
      }
      setConfirmTarget(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to delete record.');
    } finally {
      setDeletingTarget(false);
    }
  };

  const availableProjectNames = Array.from(
    new Set(projects.map((p) => p.title).filter(Boolean))
  );

  return (
    <div className="space-y-8">
      {/* Separation clarity banner */}
      <div className="rounded-xl border border-[#3B82F6]/35 bg-[#0B1221] p-4 flex items-start gap-3 text-xs text-slate-300">
        <ShieldCheck className="h-4 w-4 text-[#3B82F6] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-white">Directory Separation Policy:</strong>{' '}
          Leadership (<code className="text-[#3B82F6]">teamLeaders</code>) and
          Public Team Members (<code className="text-[#3B82F6]">teamMembers</code>)
          control what appears publicly on <code className="text-white">/team</code>.
          Adding, hiding, or removing profiles here never modifies registered user
          accounts, membership applications, or Firebase Authentication records.
        </p>
      </div>

      {/* SECTION 1: TEAM LEADERSHIP MANAGEMENT */}
      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#3B82F6]">
              <ShieldCheck className="h-4 w-4" />
              <span>Leadership Directory ({leaders.length})</span>
            </div>
            <h2 className="text-lg font-semibold text-white mt-0.5">
              Team Leadership Management
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Assign executive roles, portraits, track leadership, display order, and public visibility.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewLeader}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Add Team Leader
          </button>
        </div>

        {leaders.length === 0 ? (
          <p className="text-xs text-slate-400">
            No leadership profiles added yet. Click &ldquo;Add Team Leader&rdquo; to publish verified leadership entries.
          </p>
        ) : (
          <div className="space-y-3">
            {leaders.map((leader) => (
              <div
                key={leader.id}
                className="rounded-lg border border-slate-800 bg-[#050A14] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="h-12 w-12 rounded-lg border border-slate-800 bg-[#0B1221] overflow-hidden shrink-0 flex items-center justify-center">
                    {leader.photo?.url ? (
                      <img
                        src={leader.photo.url}
                        alt={leader.fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User className="h-5 w-5 text-slate-500" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-slate-500">
                        #{leader.displayOrder}
                      </span>
                      <p className="text-sm font-semibold text-white">
                        {leader.fullName}
                      </p>
                      <span className="text-xs font-medium text-[#FF6B00]">
                        · {leader.position}
                      </span>
                      <span
                        className={`font-mono text-[11px] ${
                          leader.isVisible && leader.isActive
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                        }`}
                      >
                        · {leader.isVisible && leader.isActive ? 'VISIBLE' : 'HIDDEN'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {leader.department}
                      {leader.expertise.length > 0
                        ? ` · ${leader.expertise.join(', ')}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${leader.fullName} up`}
                    onClick={() => void handleMoveLeaderOrder(leader, -1)}
                    className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${leader.fullName} down`}
                    onClick={() => void handleMoveLeaderOrder(leader, 1)}
                    className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleLeaderVisible(leader)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:border-[#3B82F6] cursor-pointer"
                  >
                    {leader.isVisible ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Show
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${leader.fullName}`}
                    onClick={() => openEditLeader(leader)}
                    className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:border-[#3B82F6] cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${leader.fullName}`}
                    onClick={() => setConfirmTarget({ type: 'leader', item: leader })}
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

      {/* SECTION 2: TEAM MEMBERS MANAGEMENT */}
      <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF6B00]">
              <Users className="h-4 w-4" />
              <span>Public Team Members ({members.length})</span>
            </div>
            <h2 className="text-lg font-semibold text-white mt-0.5">
              Team Member Directory Management
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Publish verified contributors on /team, assign departments &amp; projects, and manage profile visibility.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewMember}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Add Team Member
          </button>
        </div>

        {members.length === 0 ? (
          <p className="text-xs text-slate-400">
            No public team member profiles added yet.
          </p>
        ) : (
          <div className="space-y-3">
            {members.map((member) => (
              <div
                key={member.id}
                className="rounded-lg border border-slate-800 bg-[#050A14] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="h-12 w-12 rounded-lg border border-slate-800 bg-[#0B1221] overflow-hidden shrink-0 flex items-center justify-center">
                    {member.photo?.url ? (
                      <img
                        src={member.photo.url}
                        alt={member.fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User className="h-5 w-5 text-slate-500" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-slate-500">
                        #{member.displayOrder}
                      </span>
                      <p className="text-sm font-semibold text-white">
                        {member.fullName}
                      </p>
                      <span className="text-xs font-medium text-[#3B82F6]">
                        · {member.roleTitle}
                      </span>
                      <span
                        className={`font-mono text-[11px] ${
                          member.isVisible && member.isActive
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                        }`}
                      >
                        · {member.isVisible && member.isActive ? 'VISIBLE' : 'HIDDEN'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {member.department}
                      {member.assignedProjects.length > 0
                        ? ` · Projects: ${member.assignedProjects.join(', ')}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${member.fullName} up`}
                    onClick={() => void handleMoveMemberOrder(member, -1)}
                    className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${member.fullName} down`}
                    onClick={() => void handleMoveMemberOrder(member, 1)}
                    className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleMemberVisible(member)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:border-[#3B82F6] cursor-pointer"
                  >
                    {member.isVisible ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Show
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${member.fullName}`}
                    onClick={() => openEditMember(member)}
                    className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:border-[#3B82F6] cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${member.fullName} from public team`}
                    onClick={() => setConfirmTarget({ type: 'member', item: member })}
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

      {/* LEADER MODAL */}
      {leaderModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leader-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-[#0B1221] p-6 sm:p-8 my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <h2 id="leader-modal-title" className="text-xl font-bold text-white">
                  {editingLeader ? 'Edit Team Leader' : 'Add Team Leader'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Published to the Leadership section of /team when active &amp; visible.
                </p>
              </div>
              <button
                type="button"
                disabled={savingLeader}
                onClick={() => setLeaderModalOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLeader} className="mt-5 space-y-4">
              {leaderModalError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/50 bg-red-950/30 p-3 text-xs text-red-200 flex items-start gap-2"
                >
                  <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{leaderModalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={leaderForm.fullName}
                    onChange={(e) =>
                      setLeaderForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    placeholder="e.g., Jane Doe"
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {leaderErrors.fullName && (
                    <p className="mt-1 text-xs text-red-400">{leaderErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Display Order (0–9999)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={leaderForm.displayOrder}
                    onChange={(e) =>
                      setLeaderForm((p) => ({
                        ...p,
                        displayOrder: Number.parseInt(e.target.value || '0', 10) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {leaderErrors.displayOrder && (
                    <p className="mt-1 text-xs text-red-400">
                      {leaderErrors.displayOrder}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Leadership Position / Title
                </label>
                <input
                  type="text"
                  value={leaderForm.position}
                  onChange={(e) =>
                    setLeaderForm((p) => ({ ...p, position: e.target.value }))
                  }
                  placeholder="Enter role or select a suggested title below..."
                  className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SUGGESTED_LEADERSHIP_POSITIONS.map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() =>
                        setLeaderForm((p) => ({ ...p, position: pos }))
                      }
                      className={`px-2.5 py-1 rounded border text-[11px] cursor-pointer ${
                        leaderForm.position === pos
                          ? 'border-[#FF6B00] bg-[#FF6B00]/15 text-white'
                          : 'border-slate-800 bg-[#050A14] text-slate-400 hover:text-white'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
                {leaderErrors.position && (
                  <p className="mt-1 text-xs text-red-400">{leaderErrors.position}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Department / Innovation Track
                  </label>
                  <input
                    type="text"
                    list="leader-dept-options"
                    value={leaderForm.department}
                    onChange={(e) =>
                      setLeaderForm((p) => ({ ...p, department: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  <datalist id="leader-dept-options">
                    {TEAM_DEPARTMENT_OPTIONS.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                  {leaderErrors.department && (
                    <p className="mt-1 text-xs text-red-400">
                      {leaderErrors.department}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Areas of Expertise (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={leaderForm.expertiseText}
                    onChange={(e) =>
                      setLeaderForm((p) => ({
                        ...p,
                        expertiseText: e.target.value,
                      }))
                    }
                    placeholder="e.g., Systems Architecture, Embedded AI"
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {leaderErrors.expertiseText && (
                    <p className="mt-1 text-xs text-red-400">
                      {leaderErrors.expertiseText}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Biography
                </label>
                <textarea
                  rows={3}
                  value={leaderForm.biography}
                  onChange={(e) =>
                    setLeaderForm((p) => ({ ...p, biography: e.target.value }))
                  }
                  placeholder="Verified leadership background, focus areas, and community contribution..."
                  className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
                {leaderErrors.biography && (
                  <p className="mt-1 text-xs text-red-400">{leaderErrors.biography}</p>
                )}
              </div>

              <SingleImageUploadField
                label="Leader Portrait Photograph (optional)"
                helperText="JPEG, PNG, or WEBP up to 3 MB."
                currentImage={leaderForm.photo}
                stagedFile={leaderStagedPhoto}
                onSelectFile={setLeaderStagedPhoto}
                onRemoveImage={() => {
                  if (leaderStagedPhoto) setLeaderStagedPhoto(null);
                  if (leaderForm.photo) {
                    setLeaderRemovedPhotoPath(leaderForm.photo.storagePath);
                    setLeaderForm((p) => ({ ...p, photo: null }));
                  }
                }}
                uploadProgress={leaderPhotoProgress}
                aspectClass="aspect-[4/3]"
                disabled={savingLeader}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    GitHub URL (optional, https://)
                  </label>
                  <input
                    type="url"
                    value={leaderForm.links.github || ''}
                    onChange={(e) =>
                      setLeaderForm((p) => ({
                        ...p,
                        links: { ...p.links, github: e.target.value },
                      }))
                    }
                    placeholder="https://github.com/..."
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3 py-2 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {leaderErrors['links.github'] && (
                    <p className="mt-1 text-xs text-red-400">
                      {leaderErrors['links.github']}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    LinkedIn URL (optional, https://)
                  </label>
                  <input
                    type="url"
                    value={leaderForm.links.linkedin || ''}
                    onChange={(e) =>
                      setLeaderForm((p) => ({
                        ...p,
                        links: { ...p.links, linkedin: e.target.value },
                      }))
                    }
                    placeholder="https://linkedin.com/in/..."
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3 py-2 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {leaderErrors['links.linkedin'] && (
                    <p className="mt-1 text-xs text-red-400">
                      {leaderErrors['links.linkedin']}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    X URL (optional, https://)
                  </label>
                  <input
                    type="url"
                    value={leaderForm.links.x || ''}
                    onChange={(e) =>
                      setLeaderForm((p) => ({
                        ...p,
                        links: { ...p.links, x: e.target.value },
                      }))
                    }
                    placeholder="https://x.com/..."
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3 py-2 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {leaderErrors['links.x'] && (
                    <p className="mt-1 text-xs text-red-400">
                      {leaderErrors['links.x']}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Website URL (optional, https://)
                  </label>
                  <input
                    type="url"
                    value={leaderForm.links.website || ''}
                    onChange={(e) =>
                      setLeaderForm((p) => ({
                        ...p,
                        links: { ...p.links, website: e.target.value },
                      }))
                    }
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3 py-2 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {leaderErrors['links.website'] && (
                    <p className="mt-1 text-xs text-red-400">
                      {leaderErrors['links.website']}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={leaderForm.isActive}
                    onChange={(e) =>
                      setLeaderForm((p) => ({ ...p, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-700"
                  />
                  Active leadership status
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={leaderForm.isVisible}
                    onChange={(e) =>
                      setLeaderForm((p) => ({ ...p, isVisible: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-700"
                  />
                  Show publicly on /team
                </label>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={savingLeader}
                  onClick={() => setLeaderModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLeader}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] disabled:opacity-60 cursor-pointer"
                >
                  {savingLeader && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {savingLeader
                    ? 'Saving...'
                    : editingLeader
                      ? 'Save Changes'
                      : 'Add Leader'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEAM MEMBER MODAL */}
      {memberModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-[#0B1221] p-6 sm:p-8 my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <h2 id="member-modal-title" className="text-xl font-bold text-white">
                  {editingMember ? 'Edit Public Team Member' : 'Add Team Member'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Managed independently of registered Firebase Authentication member accounts.
                </p>
              </div>
              <button
                type="button"
                disabled={savingMember}
                onClick={() => setMemberModalOpen(false)}
                aria-label="Close modal"
                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="mt-5 space-y-4">
              {memberModalError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/50 bg-red-950/30 p-3 text-xs text-red-200 flex items-start gap-2"
                >
                  <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{memberModalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={memberForm.fullName}
                    onChange={(e) =>
                      setMemberForm((p) => ({ ...p, fullName: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {memberErrors.fullName && (
                    <p className="mt-1 text-xs text-red-400">{memberErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Role / Title
                  </label>
                  <input
                    type="text"
                    value={memberForm.roleTitle}
                    onChange={(e) =>
                      setMemberForm((p) => ({ ...p, roleTitle: e.target.value }))
                    }
                    placeholder="e.g., Embedded Systems Engineer"
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  {memberErrors.roleTitle && (
                    <p className="mt-1 text-xs text-red-400">{memberErrors.roleTitle}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Department / Innovation Track
                  </label>
                  <input
                    type="text"
                    list="member-dept-options"
                    value={memberForm.department}
                    onChange={(e) =>
                      setMemberForm((p) => ({ ...p, department: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  <datalist id="member-dept-options">
                    {TEAM_DEPARTMENT_OPTIONS.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                  {memberErrors.department && (
                    <p className="mt-1 text-xs text-red-400">
                      {memberErrors.department}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={memberForm.displayOrder}
                    onChange={(e) =>
                      setMemberForm((p) => ({
                        ...p,
                        displayOrder: Number.parseInt(e.target.value || '0', 10) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Skills &amp; Technologies (comma-separated)
                </label>
                <input
                  type="text"
                  value={memberForm.skillsText}
                  onChange={(e) =>
                    setMemberForm((p) => ({ ...p, skillsText: e.target.value }))
                  }
                  placeholder="e.g., React, Python, PCB Design"
                  className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
                {memberErrors.skillsText && (
                  <p className="mt-1 text-xs text-red-400">{memberErrors.skillsText}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Short Biography
                </label>
                <textarea
                  rows={3}
                  value={memberForm.biography}
                  onChange={(e) =>
                    setMemberForm((p) => ({ ...p, biography: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
                {memberErrors.biography && (
                  <p className="mt-1 text-xs text-red-400">{memberErrors.biography}</p>
                )}
              </div>

              {/* Project Assignment */}
              <div className="rounded-lg border border-slate-800 bg-[#050A14] p-4 space-y-3">
                <p className="text-xs font-medium text-slate-200">
                  Assigned Projects (optional)
                </p>
                {availableProjectNames.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {availableProjectNames.map((title) => {
                      const active = memberForm.assignedProjects.includes(title);
                      return (
                        <button
                          key={title}
                          type="button"
                          onClick={() => toggleMemberAssignedProject(title)}
                          className={`px-2.5 py-1 rounded border text-[11px] cursor-pointer ${
                            active
                              ? 'border-[#3B82F6] bg-[#2563EB]/25 text-white'
                              : 'border-slate-800 bg-[#0B1221] text-slate-400 hover:text-white'
                          }`}
                        >
                          {title}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customProjectInput}
                    onChange={(e) => setCustomProjectInput(e.target.value)}
                    placeholder="Or enter a project name manually..."
                    className="flex-1 rounded-lg border border-slate-700 bg-[#0B1221] px-3 py-1.5 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomAssignedProject}
                    className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-white hover:border-[#3B82F6] cursor-pointer"
                  >
                    Assign
                  </button>
                </div>

                {memberForm.assignedProjects.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {memberForm.assignedProjects.map((proj) => (
                      <span
                        key={proj}
                        className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0B1221] px-2 py-0.5 text-[11px] text-slate-200"
                      >
                        {proj}
                        <button
                          type="button"
                          onClick={() => toggleMemberAssignedProject(proj)}
                          className="text-slate-400 hover:text-red-400 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <SingleImageUploadField
                label="Member Portrait Photograph (optional)"
                helperText="JPEG, PNG, or WEBP up to 3 MB."
                currentImage={memberForm.photo}
                stagedFile={memberStagedPhoto}
                onSelectFile={setMemberStagedPhoto}
                onRemoveImage={() => {
                  if (memberStagedPhoto) setMemberStagedPhoto(null);
                  if (memberForm.photo) {
                    setMemberRemovedPhotoPath(memberForm.photo.storagePath);
                    setMemberForm((p) => ({ ...p, photo: null }));
                  }
                }}
                uploadProgress={memberPhotoProgress}
                aspectClass="aspect-[4/3]"
                disabled={savingMember}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    GitHub URL (optional, https://)
                  </label>
                  <input
                    type="url"
                    value={memberForm.links.github || ''}
                    onChange={(e) =>
                      setMemberForm((p) => ({
                        ...p,
                        links: { ...p.links, github: e.target.value },
                      }))
                    }
                    placeholder="https://github.com/..."
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3 py-2 text-xs text-white"
                  />
                  {memberErrors['links.github'] && (
                    <p className="mt-1 text-xs text-red-400">
                      {memberErrors['links.github']}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    LinkedIn URL (optional, https://)
                  </label>
                  <input
                    type="url"
                    value={memberForm.links.linkedin || ''}
                    onChange={(e) =>
                      setMemberForm((p) => ({
                        ...p,
                        links: { ...p.links, linkedin: e.target.value },
                      }))
                    }
                    placeholder="https://linkedin.com/in/..."
                    className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3 py-2 text-xs text-white"
                  />
                  {memberErrors['links.linkedin'] && (
                    <p className="mt-1 text-xs text-red-400">
                      {memberErrors['links.linkedin']}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memberForm.isActive}
                    onChange={(e) =>
                      setMemberForm((p) => ({ ...p, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-700"
                  />
                  Active team member
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memberForm.isVisible}
                    onChange={(e) =>
                      setMemberForm((p) => ({ ...p, isVisible: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-700"
                  />
                  Show publicly on /team
                </label>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={savingMember}
                  onClick={() => setMemberModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMember}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#3B82F6] disabled:opacity-60 cursor-pointer"
                >
                  {savingMember && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {savingMember
                    ? 'Saving...'
                    : editingMember
                      ? 'Save Changes'
                      : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDialog
        open={confirmTarget !== null}
        title={
          confirmTarget?.type === 'leader'
            ? `Remove Team Leader "${confirmTarget.item.fullName}"?`
            : `Remove "${confirmTarget?.item.fullName || ''}" from Public Team?`
        }
        description={
          confirmTarget?.type === 'leader'
            ? 'This removes the leadership profile from /team and deletes its uploaded portrait photograph from Cloudinary.'
            : 'This removes only the public /team directory profile and its uploaded portrait photo. Any registered user account, membership application, or login credentials will remain completely untouched.'
        }
        confirmLabel="Confirm Remove"
        busy={deletingTarget}
        onConfirm={handleConfirmedDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
