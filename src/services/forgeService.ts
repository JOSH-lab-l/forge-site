import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_SOCIAL_LINKS,
  SOCIAL_PLATFORM_META,
} from '../data/forgeContent';
import {
  auth,
  db,
  handleFirestoreError,
  isPrimaryAdminEmail,
  OperationType,
} from '../firebase';
import {
  AnnouncementCategory,
  AnnouncementInput,
  AnnouncementRecord,
  ContactFormInput,
  ContactRecord,
  ForgeProject,
  INNOVATION_TRACK_OPTIONS,
  InnovationAreaName,
  InnovationTrackName,
  MemberStatus,
  MembershipApplicationInput,
  MembershipRecord,
  OrganizationSocialLinks,
  ProjectStatus,
  SOCIAL_PLATFORM_IDS,
  SiteContentRecord,
  SocialPlatformId,
  StoredImageAsset,
  SupportedImageMimeType,
  TeamLeaderInput,
  TeamLeaderProfile,
  TeamMemberInput,
  TeamMemberProfile,
  TeamSocialLinks,
  UserProfile,
  UserProfileUpdateInput,
  WebsiteImagesConfig,
} from '../types/forge';
import { deleteManagedImage } from './storageService';

// Validation constants synchronized verbatim with firebase-blueprint.json
export const VALIDATION_RULES = {
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  slugPattern: /^[a-z0-9-]+$/,
  project: {
    titleMin: 3,
    titleMax: 120,
    slugMin: 3,
    slugMax: 100,
    summaryMin: 10,
    summaryMax: 320,
    descriptionMin: 20,
    descriptionMax: 2500,
    problemMin: 10,
    problemMax: 1000,
    approachMin: 10,
    approachMax: 1000,
    techMaxCount: 12,
    techItemMaxLen: 40,
  },
  profile: {
    fullNameMin: 2,
    fullNameMax: 100,
    phoneMax: 30,
    orgMax: 140,
    backgroundMax: 140,
    yearMax: 40,
    skillsMax: 400,
    bioMax: 1000,
  },
  membership: {
    fullNameMin: 2,
    fullNameMax: 100,
    emailMin: 5,
    emailMax: 160,
    phoneMin: 5,
    phoneMax: 30,
    orgMin: 2,
    orgMax: 140,
    backgroundMin: 2,
    backgroundMax: 140,
    yearMax: 40,
    skillsMin: 2,
    skillsMax: 400,
    introMin: 15,
    introMax: 1500,
    motivationMin: 15,
    motivationMax: 1500,
    feedbackMax: 1000,
  },
  announcement: {
    titleMin: 3,
    titleMax: 140,
    contentMin: 10,
    contentMax: 2500,
  },
  siteContent: {
    noticeMin: 10,
    noticeMax: 1000,
    emailMin: 5,
    emailMax: 160,
    locationMin: 3,
    locationMax: 200,
    welcomeMin: 10,
    welcomeMax: 1000,
    socialUrlMax: 300,
  },
  contact: {
    nameMin: 2,
    nameMax: 100,
    emailMin: 5,
    emailMax: 160,
    orgMax: 140,
    messageMin: 10,
    messageMax: 2000,
  },
  teamLeader: {
    fullNameMin: 2,
    fullNameMax: 100,
    positionMin: 2,
    positionMax: 120,
    departmentMin: 2,
    departmentMax: 100,
    bioMin: 10,
    bioMax: 2000,
    expertiseMaxCount: 10,
    expertiseItemMaxLen: 50,
    linkMaxLen: 240,
  },
  teamMember: {
    fullNameMin: 2,
    fullNameMax: 100,
    roleTitleMin: 2,
    roleTitleMax: 120,
    departmentMin: 2,
    departmentMax: 100,
    bioMin: 10,
    bioMax: 1500,
    skillsMaxCount: 12,
    skillsItemMaxLen: 40,
    assignedProjectsMaxCount: 12,
    assignedProjectItemMaxLen: 120,
    linkMaxLen: 240,
  },
} as const;

export function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function slugifyProjectTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return base.length >= 3 ? base : `project-${Date.now().toString(36)}`;
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) {
    return ts.toMillis();
  }
  return 0;
}

function formatFirestoreTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  return 'Recently added';
}

function formatFirestoreIso(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  return '';
}

function sanitizeTrackList(raw: unknown): InnovationTrackName[] {
  if (!Array.isArray(raw)) return [];
  const validSet = new Set<string>(INNOVATION_TRACK_OPTIONS);
  return Array.from(
    new Set(raw.map(String).filter((t): t is InnovationTrackName => validSet.has(t)))
  ).slice(0, 4);
}

// --- Validation Helpers ---
export function validateMembershipApplicationInput(
  input: MembershipApplicationInput
): Record<string, string> {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  const organization = input.organization.trim();
  const background = input.background.trim();
  const yearOfStudy = input.yearOfStudy.trim();
  const skills = input.skills.trim();
  const intro = input.introduction.trim();
  const motivation = input.motivation.trim();

  if (
    fullName.length < VALIDATION_RULES.membership.fullNameMin ||
    fullName.length > VALIDATION_RULES.membership.fullNameMax
  ) {
    errors.fullName = `Full name must be ${VALIDATION_RULES.membership.fullNameMin}–${VALIDATION_RULES.membership.fullNameMax} characters.`;
  }
  if (
    phone.length < VALIDATION_RULES.membership.phoneMin ||
    phone.length > VALIDATION_RULES.membership.phoneMax
  ) {
    errors.phone = `Phone number must be ${VALIDATION_RULES.membership.phoneMin}–${VALIDATION_RULES.membership.phoneMax} characters.`;
  }
  if (
    organization.length < VALIDATION_RULES.membership.orgMin ||
    organization.length > VALIDATION_RULES.membership.orgMax
  ) {
    errors.organization = `University or organisation must be ${VALIDATION_RULES.membership.orgMin}–${VALIDATION_RULES.membership.orgMax} characters.`;
  }
  if (
    background.length < VALIDATION_RULES.membership.backgroundMin ||
    background.length > VALIDATION_RULES.membership.backgroundMax
  ) {
    errors.background = `Course or professional background must be ${VALIDATION_RULES.membership.backgroundMin}–${VALIDATION_RULES.membership.backgroundMax} characters.`;
  }
  if (yearOfStudy.length > VALIDATION_RULES.membership.yearMax) {
    errors.yearOfStudy = `Year of study cannot exceed ${VALIDATION_RULES.membership.yearMax} characters.`;
  }
  if (
    skills.length < VALIDATION_RULES.membership.skillsMin ||
    skills.length > VALIDATION_RULES.membership.skillsMax
  ) {
    errors.skills = `Skills and experience must be ${VALIDATION_RULES.membership.skillsMin}–${VALIDATION_RULES.membership.skillsMax} characters.`;
  }
  if (
    intro.length < VALIDATION_RULES.membership.introMin ||
    intro.length > VALIDATION_RULES.membership.introMax
  ) {
    errors.introduction = `Short introduction must be at least ${VALIDATION_RULES.membership.introMin} characters.`;
  }
  if (
    motivation.length < VALIDATION_RULES.membership.motivationMin ||
    motivation.length > VALIDATION_RULES.membership.motivationMax
  ) {
    errors.motivation = `Motivation must be at least ${VALIDATION_RULES.membership.motivationMin} characters.`;
  }
  if (input.preferredTracks.length === 0) {
    errors.preferredTracks = 'Select at least one preferred innovation track.';
  }

  return errors;
}

export function validateUserProfileUpdate(input: UserProfileUpdateInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (
    input.fullName.trim().length < VALIDATION_RULES.profile.fullNameMin ||
    input.fullName.trim().length > VALIDATION_RULES.profile.fullNameMax
  ) {
    errors.fullName = `Full name must be ${VALIDATION_RULES.profile.fullNameMin}–${VALIDATION_RULES.profile.fullNameMax} characters.`;
  }
  if (input.phone.trim().length > VALIDATION_RULES.profile.phoneMax) {
    errors.phone = `Phone number cannot exceed ${VALIDATION_RULES.profile.phoneMax} characters.`;
  }
  if (input.organization.trim().length > VALIDATION_RULES.profile.orgMax) {
    errors.organization = `Organization cannot exceed ${VALIDATION_RULES.profile.orgMax} characters.`;
  }
  if (input.background.trim().length > VALIDATION_RULES.profile.backgroundMax) {
    errors.background = `Background cannot exceed ${VALIDATION_RULES.profile.backgroundMax} characters.`;
  }
  if (input.yearOfStudy.trim().length > VALIDATION_RULES.profile.yearMax) {
    errors.yearOfStudy = `Year of study cannot exceed ${VALIDATION_RULES.profile.yearMax} characters.`;
  }
  if (input.skills.trim().length > VALIDATION_RULES.profile.skillsMax) {
    errors.skills = `Skills cannot exceed ${VALIDATION_RULES.profile.skillsMax} characters.`;
  }
  if (input.bio.trim().length > VALIDATION_RULES.profile.bioMax) {
    errors.bio = `Bio cannot exceed ${VALIDATION_RULES.profile.bioMax} characters.`;
  }
  return errors;
}

export function validateContactInput(input: ContactFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const org = input.organization.trim();
  const message = input.message.trim();

  if (name.length < VALIDATION_RULES.contact.nameMin || name.length > VALIDATION_RULES.contact.nameMax) {
    errors.name = `Name must be between ${VALIDATION_RULES.contact.nameMin} and ${VALIDATION_RULES.contact.nameMax} characters.`;
  }
  if (
    email.length < VALIDATION_RULES.contact.emailMin ||
    email.length > VALIDATION_RULES.contact.emailMax ||
    !VALIDATION_RULES.emailPattern.test(email)
  ) {
    errors.email = 'Please enter a valid email address.';
  }
  if (org.length > VALIDATION_RULES.contact.orgMax) {
    errors.organization = `Organization name cannot exceed ${VALIDATION_RULES.contact.orgMax} characters.`;
  }
  if (
    message.length < VALIDATION_RULES.contact.messageMin ||
    message.length > VALIDATION_RULES.contact.messageMax
  ) {
    errors.message = `Message must be between ${VALIDATION_RULES.contact.messageMin} and ${VALIDATION_RULES.contact.messageMax} characters.`;
  }
  return errors;
}

export interface NewProjectInput {
  title: string;
  area: InnovationAreaName;
  status: ProjectStatus;
  summary: string;
  description: string;
  problemStatement: string;
  practicalApproach: string;
  technologiesText: string;
  coverImage: StoredImageAsset | null;
  galleryImages: StoredImageAsset[];
  isPublished: boolean;
}

const CLOUDINARY_URL_PATTERN = /^https:\/\/res\.cloudinary\.com\/.+/;
const FIREBASE_STORAGE_URL_PATTERN =
  /^https:\/\/(firebasestorage\.googleapis\.com|storage\.googleapis\.com)\/.+/;
const CLOUDINARY_PUBLIC_ID_PATTERN =
  /^innovation-forge\/(projects|teamLeaders|teamMembers|siteVisuals)\/[a-zA-Z0-9_\-/.]+$/;
const LEGACY_STORAGE_PATH_PATTERN =
  /^(projects|teamLeaders|teamMembers)\/[a-zA-Z0-9_\-/.]+$/;

export function sanitizeStoredImageAsset(raw: unknown): StoredImageAsset | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const url = typeof obj.url === 'string' ? obj.url.trim() : '';
  const storagePath =
    typeof obj.storagePath === 'string' ? obj.storagePath.trim() : '';
  const rawPublicId = typeof obj.publicId === 'string' ? obj.publicId.trim() : '';
  const fileName = typeof obj.fileName === 'string' ? obj.fileName.trim() : '';
  const contentType = String(obj.contentType || '');
  const sizeBytes = Math.round(Number(obj.sizeBytes || 0));

  const isCloudinaryUrl = CLOUDINARY_URL_PATTERN.test(url);
  const isLegacyFirebaseUrl = FIREBASE_STORAGE_URL_PATTERN.test(url);
  const validPath =
    CLOUDINARY_PUBLIC_ID_PATTERN.test(storagePath) ||
    LEGACY_STORAGE_PATH_PATTERN.test(storagePath);

  if (
    (!isCloudinaryUrl && !isLegacyFirebaseUrl) ||
    !validPath ||
    fileName.length < 1 ||
    fileName.length > 160 ||
    (contentType !== 'image/jpeg' &&
      contentType !== 'image/png' &&
      contentType !== 'image/webp') ||
    !Number.isInteger(sizeBytes) ||
    sizeBytes <= 0 ||
    sizeBytes > 5242880
  ) {
    return null;
  }

  const normalizedPublicId = CLOUDINARY_PUBLIC_ID_PATTERN.test(rawPublicId)
    ? rawPublicId
    : CLOUDINARY_PUBLIC_ID_PATTERN.test(storagePath)
      ? storagePath
      : undefined;

  const provider: 'cloudinary' | 'firebase' =
    obj.provider === 'firebase' || isLegacyFirebaseUrl
      ? 'firebase'
      : 'cloudinary';

  const clean: StoredImageAsset = {
    url: url.slice(0, 1000),
    storagePath: storagePath.slice(0, 300),
    fileName: fileName.slice(0, 160),
    contentType: contentType as SupportedImageMimeType,
    sizeBytes,
    provider,
  };
  if (normalizedPublicId) {
    clean.publicId = normalizedPublicId.slice(0, 300);
  }
  return clean;
}

function sanitizeStoredImageAssetList(raw: unknown): StoredImageAsset[] {
  if (!Array.isArray(raw)) return [];
  const results: StoredImageAsset[] = [];
  for (const item of raw) {
    const clean = sanitizeStoredImageAsset(item);
    if (clean) {
      results.push(clean);
    }
    if (results.length >= 10) break;
  }
  return results;
}

function sanitizeSocialLinks(raw: unknown): TeamSocialLinks {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const cleanLink = (val: unknown): string | undefined => {
    if (typeof val !== 'string') return undefined;
    const trimmed = val.trim().slice(0, 240);
    return trimmed.length > 0 ? trimmed : undefined;
  };
  const links: TeamSocialLinks = {};
  const github = cleanLink(obj.github);
  const linkedin = cleanLink(obj.linkedin);
  const x = cleanLink(obj.x);
  const website = cleanLink(obj.website);
  if (github) links.github = github;
  if (linkedin) links.linkedin = linkedin;
  if (x) links.x = x;
  if (website) links.website = website;
  return links;
}

function validateOptionalHttpsLinks(
  links: TeamSocialLinks,
  errors: Record<string, string>
): void {
  const entries: Array<[keyof TeamSocialLinks, string]> = [
    ['github', 'GitHub URL'],
    ['linkedin', 'LinkedIn URL'],
    ['x', 'X / Twitter URL'],
    ['website', 'Website URL'],
  ];
  for (const [key, label] of entries) {
    const value = (links[key] || '').trim();
    if (!value) continue;
    if (value.length > 240) {
      errors[`links.${key}`] = `${label} cannot exceed 240 characters.`;
    } else if (!value.startsWith('https://')) {
      errors[`links.${key}`] = `${label} must start with https://`;
    }
  }
}

export function validateNewProjectInput(input: NewProjectInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const summary = input.summary.trim();
  const description = input.description.trim();
  const problem = input.problemStatement.trim();
  const approach = input.practicalApproach.trim();
  const techs = input.technologiesText
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  if (title.length < VALIDATION_RULES.project.titleMin || title.length > VALIDATION_RULES.project.titleMax) {
    errors.title = `Title must be ${VALIDATION_RULES.project.titleMin}–${VALIDATION_RULES.project.titleMax} characters.`;
  }
  if (summary.length < VALIDATION_RULES.project.summaryMin || summary.length > VALIDATION_RULES.project.summaryMax) {
    errors.summary = `Summary must be ${VALIDATION_RULES.project.summaryMin}–${VALIDATION_RULES.project.summaryMax} characters.`;
  }
  if (
    description.length < VALIDATION_RULES.project.descriptionMin ||
    description.length > VALIDATION_RULES.project.descriptionMax
  ) {
    errors.description = `Description must be ${VALIDATION_RULES.project.descriptionMin}–${VALIDATION_RULES.project.descriptionMax} characters.`;
  }
  if (problem.length < VALIDATION_RULES.project.problemMin || problem.length > VALIDATION_RULES.project.problemMax) {
    errors.problemStatement = `Problem statement must be ${VALIDATION_RULES.project.problemMin}–${VALIDATION_RULES.project.problemMax} characters.`;
  }
  if (
    approach.length < VALIDATION_RULES.project.approachMin ||
    approach.length > VALIDATION_RULES.project.approachMax
  ) {
    errors.practicalApproach = `Practical approach must be ${VALIDATION_RULES.project.approachMin}–${VALIDATION_RULES.project.approachMax} characters.`;
  }
  if (techs.length === 0 || techs.length > VALIDATION_RULES.project.techMaxCount) {
    errors.technologiesText = `Provide 1 to ${VALIDATION_RULES.project.techMaxCount} comma-separated technologies.`;
  } else if (techs.some((t) => t.length > VALIDATION_RULES.project.techItemMaxLen)) {
    errors.technologiesText = `Each technology label must be ${VALIDATION_RULES.project.techItemMaxLen} characters or less.`;
  }
  if (input.coverImage && !sanitizeStoredImageAsset(input.coverImage)) {
    errors.coverImage = 'Cover image metadata is invalid or not a stored Cloudinary URL.';
  }
  if (input.galleryImages.length > 10) {
    errors.galleryImages = 'Gallery cannot exceed 10 images.';
  } else if (input.galleryImages.some((img) => !sanitizeStoredImageAsset(img))) {
    errors.galleryImages = 'One or more gallery images have invalid Cloudinary image metadata.';
  }

  return errors;
}

export function validateTeamLeaderInput(input: TeamLeaderInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const position = input.position.trim();
  const department = input.department.trim();
  const biography = input.biography.trim();
  const expertise = input.expertiseText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (
    fullName.length < VALIDATION_RULES.teamLeader.fullNameMin ||
    fullName.length > VALIDATION_RULES.teamLeader.fullNameMax
  ) {
    errors.fullName = `Full name must be ${VALIDATION_RULES.teamLeader.fullNameMin}–${VALIDATION_RULES.teamLeader.fullNameMax} characters.`;
  }
  if (
    position.length < VALIDATION_RULES.teamLeader.positionMin ||
    position.length > VALIDATION_RULES.teamLeader.positionMax
  ) {
    errors.position = `Position must be ${VALIDATION_RULES.teamLeader.positionMin}–${VALIDATION_RULES.teamLeader.positionMax} characters.`;
  }
  if (
    department.length < VALIDATION_RULES.teamLeader.departmentMin ||
    department.length > VALIDATION_RULES.teamLeader.departmentMax
  ) {
    errors.department = `Department must be ${VALIDATION_RULES.teamLeader.departmentMin}–${VALIDATION_RULES.teamLeader.departmentMax} characters.`;
  }
  if (
    biography.length < VALIDATION_RULES.teamLeader.bioMin ||
    biography.length > VALIDATION_RULES.teamLeader.bioMax
  ) {
    errors.biography = `Biography must be ${VALIDATION_RULES.teamLeader.bioMin}–${VALIDATION_RULES.teamLeader.bioMax} characters.`;
  }
  if (expertise.length > VALIDATION_RULES.teamLeader.expertiseMaxCount) {
    errors.expertiseText = `Maximum ${VALIDATION_RULES.teamLeader.expertiseMaxCount} expertise areas allowed.`;
  } else if (
    expertise.some((item) => item.length > VALIDATION_RULES.teamLeader.expertiseItemMaxLen)
  ) {
    errors.expertiseText = `Each expertise item must be ${VALIDATION_RULES.teamLeader.expertiseItemMaxLen} characters or less.`;
  }
  if (
    !Number.isInteger(input.displayOrder) ||
    input.displayOrder < 0 ||
    input.displayOrder > 9999
  ) {
    errors.displayOrder = 'Display order must be a whole number between 0 and 9999.';
  }
  if (input.photo && !sanitizeStoredImageAsset(input.photo)) {
    errors.photo = 'Portrait photo must be uploaded to Cloudinary.';
  }
  validateOptionalHttpsLinks(input.links, errors);
  return errors;
}

export function validateTeamMemberInput(input: TeamMemberInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const fullName = input.fullName.trim();
  const roleTitle = input.roleTitle.trim();
  const department = input.department.trim();
  const biography = input.biography.trim();
  const skills = input.skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (
    fullName.length < VALIDATION_RULES.teamMember.fullNameMin ||
    fullName.length > VALIDATION_RULES.teamMember.fullNameMax
  ) {
    errors.fullName = `Full name must be ${VALIDATION_RULES.teamMember.fullNameMin}–${VALIDATION_RULES.teamMember.fullNameMax} characters.`;
  }
  if (
    roleTitle.length < VALIDATION_RULES.teamMember.roleTitleMin ||
    roleTitle.length > VALIDATION_RULES.teamMember.roleTitleMax
  ) {
    errors.roleTitle = `Role title must be ${VALIDATION_RULES.teamMember.roleTitleMin}–${VALIDATION_RULES.teamMember.roleTitleMax} characters.`;
  }
  if (
    department.length < VALIDATION_RULES.teamMember.departmentMin ||
    department.length > VALIDATION_RULES.teamMember.departmentMax
  ) {
    errors.department = `Department or track must be ${VALIDATION_RULES.teamMember.departmentMin}–${VALIDATION_RULES.teamMember.departmentMax} characters.`;
  }
  if (
    biography.length < VALIDATION_RULES.teamMember.bioMin ||
    biography.length > VALIDATION_RULES.teamMember.bioMax
  ) {
    errors.biography = `Short biography must be ${VALIDATION_RULES.teamMember.bioMin}–${VALIDATION_RULES.teamMember.bioMax} characters.`;
  }
  if (skills.length > VALIDATION_RULES.teamMember.skillsMaxCount) {
    errors.skillsText = `Maximum ${VALIDATION_RULES.teamMember.skillsMaxCount} skills allowed.`;
  } else if (
    skills.some((item) => item.length > VALIDATION_RULES.teamMember.skillsItemMaxLen)
  ) {
    errors.skillsText = `Each skill tag must be ${VALIDATION_RULES.teamMember.skillsItemMaxLen} characters or less.`;
  }
  if (
    input.assignedProjects.length >
    VALIDATION_RULES.teamMember.assignedProjectsMaxCount
  ) {
    errors.assignedProjects = `Maximum ${VALIDATION_RULES.teamMember.assignedProjectsMaxCount} project assignments allowed.`;
  }
  if (
    !Number.isInteger(input.displayOrder) ||
    input.displayOrder < 0 ||
    input.displayOrder > 9999
  ) {
    errors.displayOrder = 'Display order must be a whole number between 0 and 9999.';
  }
  if (input.photo && !sanitizeStoredImageAsset(input.photo)) {
    errors.photo = 'Portrait photo must be uploaded to Cloudinary.';
  }
  validateOptionalHttpsLinks(input.links, errors);
  return errors;
}

export function validateAnnouncementInput(input: AnnouncementInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (
    input.title.trim().length < VALIDATION_RULES.announcement.titleMin ||
    input.title.trim().length > VALIDATION_RULES.announcement.titleMax
  ) {
    errors.title = `Headline must be ${VALIDATION_RULES.announcement.titleMin}–${VALIDATION_RULES.announcement.titleMax} characters.`;
  }
  if (
    input.content.trim().length < VALIDATION_RULES.announcement.contentMin ||
    input.content.trim().length > VALIDATION_RULES.announcement.contentMax
  ) {
    errors.content = `Content must be ${VALIDATION_RULES.announcement.contentMin}–${VALIDATION_RULES.announcement.contentMax} characters.`;
  }
  return errors;
}

function isAllowedAdminRole(data: Record<string, unknown> | undefined): boolean {
  if (!data || data.role === undefined || data.role === null || data.role === '') {
    return true;
  }
  const role = String(data.role).trim().toLowerCase();
  return role === 'admin' || role === 'super_admin';
}

// --- Admin Guard Helper ---
async function assertVerifiedAdmin(): Promise<{ uid: string; email: string }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) {
    throw new Error('Unauthorized: Verified administrator sign-in is required.');
  }
  if (isPrimaryAdminEmail(user.email)) {
    return { uid: user.uid, email: user.email };
  }
  const adminSnap = await getDoc(doc(db, 'admins', user.uid));
  if (
    !adminSnap.exists() ||
    !isAllowedAdminRole(adminSnap.data() as Record<string, unknown> | undefined)
  ) {
    throw new Error('Forbidden: Administrator privileges are required for this action.');
  }
  return { uid: user.uid, email: user.email };
}

function mapUserProfileDoc(id: string, data: Record<string, unknown>): UserProfile {
  return {
    uid: String(data.uid || id),
    fullName: String(data.fullName || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    organization: String(data.organization || ''),
    background: String(data.background || ''),
    yearOfStudy: String(data.yearOfStudy || ''),
    skills: String(data.skills || ''),
    bio: String(data.bio || ''),
    memberStatus:
      data.memberStatus === 'ACTIVE' || data.memberStatus === 'SUSPENDED'
        ? data.memberStatus
        : 'PENDING',
    assignedTracks: sanitizeTrackList(data.assignedTracks),
    createdAtIso: formatFirestoreIso(data.createdAt),
    updatedAtIso: formatFirestoreIso(data.updatedAt),
  };
}

function mapApplicationDoc(id: string, data: Record<string, unknown>): MembershipRecord {
  const statusVal = data.status;
  const status =
    statusVal === 'APPROVED' || statusVal === 'REJECTED' ? statusVal : 'PENDING';
  return {
    id,
    uid: String(data.uid || id),
    fullName: String(data.fullName || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    organization: String(data.organization || ''),
    background: String(data.background || ''),
    yearOfStudy: String(data.yearOfStudy || ''),
    skills: String(data.skills || ''),
    introduction: String(data.introduction || ''),
    motivation: String(data.motivation || ''),
    preferredTracks: sanitizeTrackList(data.preferredTracks),
    status,
    adminFeedback: String(data.adminFeedback || ''),
    assignedTracks: sanitizeTrackList(data.assignedTracks),
    reviewedByUid: data.reviewedByUid ? String(data.reviewedByUid) : undefined,
    reviewedByEmail: data.reviewedByEmail ? String(data.reviewedByEmail) : undefined,
    reviewedAtIso: data.reviewedAt ? formatFirestoreIso(data.reviewedAt) : undefined,
    createdAtIso: formatFirestoreIso(data.createdAt),
    updatedAtIso: formatFirestoreIso(data.updatedAt),
  };
}

function mapProjectDoc(id: string, data: Record<string, unknown>): ForgeProject {
  return {
    id,
    title: String(data.title || ''),
    slug: String(data.slug || id),
    area: data.area as InnovationAreaName,
    status: data.status as ProjectStatus,
    summary: String(data.summary || ''),
    description: String(data.description || ''),
    problemStatement: String(data.problemStatement || ''),
    practicalApproach: String(data.practicalApproach || ''),
    technologies: Array.isArray(data.technologies) ? data.technologies.map(String) : [],
    coverImage: sanitizeStoredImageAsset(data.coverImage),
    galleryImages: sanitizeStoredImageAssetList(data.galleryImages),
    isPlaceholder: Boolean(data.isPlaceholder),
    isPublished: data.isPublished !== false,
    source: 'firestore',
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
    createdAtLabel: formatFirestoreTimestamp(data.createdAt),
    createdAtIso: formatFirestoreIso(data.createdAt),
  };
}

function mapTeamLeaderDoc(id: string, data: Record<string, unknown>): TeamLeaderProfile {
  return {
    id,
    fullName: String(data.fullName || ''),
    position: String(data.position || ''),
    department: String(data.department || ''),
    biography: String(data.biography || ''),
    expertise: Array.isArray(data.expertise) ? data.expertise.map(String) : [],
    photo: sanitizeStoredImageAsset(data.photo),
    links: sanitizeSocialLinks(data.links),
    displayOrder: Number.isFinite(Number(data.displayOrder)) ? Number(data.displayOrder) : 0,
    isActive: data.isActive !== false,
    isVisible: data.isVisible !== false,
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
    createdAtIso: formatFirestoreIso(data.createdAt),
    updatedAtIso: formatFirestoreIso(data.updatedAt),
  };
}

function mapTeamMemberDoc(id: string, data: Record<string, unknown>): TeamMemberProfile {
  return {
    id,
    fullName: String(data.fullName || ''),
    roleTitle: String(data.roleTitle || ''),
    department: String(data.department || ''),
    assignedProjects: Array.isArray(data.assignedProjects)
      ? data.assignedProjects.map(String)
      : [],
    biography: String(data.biography || ''),
    skills: Array.isArray(data.skills) ? data.skills.map(String) : [],
    photo: sanitizeStoredImageAsset(data.photo),
    links: sanitizeSocialLinks(data.links),
    displayOrder: Number.isFinite(Number(data.displayOrder)) ? Number(data.displayOrder) : 0,
    isActive: data.isActive !== false,
    isVisible: data.isVisible !== false,
    createdBy: data.createdBy ? String(data.createdBy) : undefined,
    createdAtIso: formatFirestoreIso(data.createdAt),
    updatedAtIso: formatFirestoreIso(data.updatedAt),
  };
}

const USER_PROFILE_KEYS = [
  'uid',
  'fullName',
  'email',
  'phone',
  'organization',
  'background',
  'yearOfStudy',
  'skills',
  'bio',
  'memberStatus',
  'assignedTracks',
  'createdAt',
  'updatedAt',
] as const;

function isConformingUserProfileDoc(
  uid: string,
  data: Record<string, unknown> | undefined
): boolean {
  if (!data) return false;
  const keys = Object.keys(data);
  if (keys.length !== USER_PROFILE_KEYS.length) return false;
  if (!USER_PROFILE_KEYS.every((k) => k in data)) return false;
  return (
    data.uid === uid &&
    typeof data.email === 'string' &&
    VALIDATION_RULES.emailPattern.test(data.email) &&
    (data.memberStatus === 'PENDING' ||
      data.memberStatus === 'ACTIVE' ||
      data.memberStatus === 'SUSPENDED') &&
    Array.isArray(data.assignedTracks) &&
    data.createdAt instanceof Timestamp &&
    data.updatedAt instanceof Timestamp
  );
}

// --- User Profile Operations ---
export async function ensureUserProfile(
  user: User,
  fallbackName?: string
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return mapUserProfileDoc(snap.id, snap.data() as Record<string, unknown>);
    }

    const email = (user.email || '').trim().toLowerCase();
    if (!email || !VALIDATION_RULES.emailPattern.test(email)) {
      throw new Error('Authenticated account does not have a valid email address.');
    }

    const candidateName = (fallbackName || user.displayName || email.split('@')[0] || 'Member')
      .trim()
      .slice(0, VALIDATION_RULES.profile.fullNameMax);
    const fullName =
      candidateName.length >= VALIDATION_RULES.profile.fullNameMin
        ? candidateName
        : 'Forge Member';

    const payload = {
      uid: user.uid,
      fullName,
      email,
      phone: '',
      organization: '',
      background: '',
      yearOfStudy: '',
      skills: '',
      bio: '',
      memberStatus: 'PENDING' as const,
      assignedTracks: [] as InnovationTrackName[],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);
    return {
      uid: user.uid,
      fullName,
      email,
      phone: '',
      organization: '',
      background: '',
      yearOfStudy: '',
      skills: '',
      bio: '',
      memberStatus: 'PENDING',
      assignedTracks: [],
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMyUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return mapUserProfileDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateMyUserProfile(
  uid: string,
  input: UserProfileUpdateInput
): Promise<UserProfile> {
  const current = auth.currentUser;
  if (!current || current.uid !== uid) {
    throw new Error('Unauthorized: You may only edit your own profile.');
  }
  const path = `users/${uid}`;
  const updateFields = {
    fullName: input.fullName.trim().slice(0, VALIDATION_RULES.profile.fullNameMax),
    phone: input.phone.trim().slice(0, VALIDATION_RULES.profile.phoneMax),
    organization: input.organization.trim().slice(0, VALIDATION_RULES.profile.orgMax),
    background: input.background.trim().slice(0, VALIDATION_RULES.profile.backgroundMax),
    yearOfStudy: input.yearOfStudy.trim().slice(0, VALIDATION_RULES.profile.yearMax),
    skills: input.skills.trim().slice(0, VALIDATION_RULES.profile.skillsMax),
    bio: input.bio.trim().slice(0, VALIDATION_RULES.profile.bioMax),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'users', uid), updateFields);
    const updatedSnap = await getDoc(doc(db, 'users', uid));
    return mapUserProfileDoc(
      uid,
      (updatedSnap.data() || updateFields) as Record<string, unknown>
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Membership Application Operations (UID-keyed) ---
export async function fetchMyMembershipApplication(
  uid: string
): Promise<MembershipRecord | null> {
  const path = `membershipApplications/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'membershipApplications', uid));
    if (!snap.exists()) return null;
    return mapApplicationDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitMembershipApplication(
  input: MembershipApplicationInput
): Promise<MembershipRecord> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Authentication required before submitting a membership application.');
  }

  const normalizedEmail = user.email.trim().toLowerCase();
  if (!VALIDATION_RULES.emailPattern.test(normalizedEmail)) {
    throw new Error('Your authenticated account does not contain a valid email address.');
  }

  const uid = user.uid;
  const appRef = doc(db, 'membershipApplications', uid);
  const userRef = doc(db, 'users', uid);
  const path = `membershipApplications/${uid}`;

  // Ensure a fresh Firebase ID token is attached before Firestore operations
  await user.getIdToken();

  // Duplicate check before submitting
  let existingAppSnap;
  try {
    existingAppSnap = await getDoc(appRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingAppSnap.exists()) {
    const status = String(existingAppSnap.data().status || 'PENDING');
    throw new Error(
      `An application already exists for your account (Current status: ${status}). Visit your Member Dashboard to view your status.`
    );
  }

  const preferredTracks = sanitizeTrackList(input.preferredTracks);
  if (preferredTracks.length === 0) {
    throw new Error('Please choose at least one preferred innovation track.');
  }

  const appPayload = {
    uid,
    fullName: input.fullName.trim().slice(0, VALIDATION_RULES.membership.fullNameMax),
    email: normalizedEmail,
    phone: input.phone.trim().slice(0, VALIDATION_RULES.membership.phoneMax),
    organization: input.organization.trim().slice(0, VALIDATION_RULES.membership.orgMax),
    background: input.background.trim().slice(0, VALIDATION_RULES.membership.backgroundMax),
    yearOfStudy: input.yearOfStudy.trim().slice(0, VALIDATION_RULES.membership.yearMax),
    skills: input.skills.trim().slice(0, VALIDATION_RULES.membership.skillsMax),
    introduction: input.introduction.trim().slice(0, VALIDATION_RULES.membership.introMax),
    motivation: input.motivation.trim().slice(0, VALIDATION_RULES.membership.motivationMax),
    preferredTracks,
    status: 'PENDING' as const,
    adminFeedback: '',
    assignedTracks: [] as InnovationTrackName[],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  let existingUserSnap;
  try {
    existingUserSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  try {
    if (!existingUserSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(appRef, appPayload);
      batch.set(userRef, {
        uid,
        fullName: appPayload.fullName,
        email: normalizedEmail,
        phone: appPayload.phone,
        organization: appPayload.organization,
        background: appPayload.background,
        yearOfStudy: appPayload.yearOfStudy,
        skills: appPayload.skills,
        bio: appPayload.introduction.slice(0, VALIDATION_RULES.profile.bioMax),
        memberStatus: 'PENDING' as const,
        assignedTracks: [] as InnovationTrackName[],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else if (
      isConformingUserProfileDoc(
        uid,
        existingUserSnap.data() as Record<string, unknown> | undefined
      )
    ) {
      const batch = writeBatch(db);
      batch.set(appRef, appPayload);
      batch.update(userRef, {
        fullName: appPayload.fullName,
        phone: appPayload.phone,
        organization: appPayload.organization,
        background: appPayload.background,
        yearOfStudy: appPayload.yearOfStudy,
        skills: appPayload.skills,
        bio: appPayload.introduction.slice(0, VALIDATION_RULES.profile.bioMax),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      // Legacy or partial users/{uid} document: commit membership application independently
      // so strict users/{uid} update schema rules do not block membership submission.
      await setDoc(appRef, appPayload);
    }

    return {
      id: uid,
      uid,
      fullName: appPayload.fullName,
      email: appPayload.email,
      phone: appPayload.phone,
      organization: appPayload.organization,
      background: appPayload.background,
      yearOfStudy: appPayload.yearOfStudy,
      skills: appPayload.skills,
      introduction: appPayload.introduction,
      motivation: appPayload.motivation,
      preferredTracks: appPayload.preferredTracks,
      status: 'PENDING',
      adminFeedback: '',
      assignedTracks: [],
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Projects Operations ---
export async function fetchFirestoreProjects(): Promise<ForgeProject[]> {
  const path = 'projects';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(100)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((docSnap) =>
        mapProjectDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
      )
      .filter((project) => !project.isPlaceholder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminProjects(): Promise<ForgeProject[]> {
  await assertVerifiedAdmin();
  const path = 'projects';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) =>
      mapProjectDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFirestoreProject(
  input: NewProjectInput,
  preGeneratedId?: string
): Promise<ForgeProject> {
  const admin = await assertVerifiedAdmin();
  const validationErrors = validateNewProjectInput(input);
  if (Object.keys(validationErrors).length > 0) {
    throw new Error(Object.values(validationErrors)[0]);
  }

  const path = 'projects';
  const id =
    preGeneratedId && /^[a-zA-Z0-9_-]{3,128}$/.test(preGeneratedId)
      ? preGeneratedId
      : generateSafeId('proj');
  const slug = slugifyProjectTitle(input.title).slice(0, VALIDATION_RULES.project.slugMax);
  const technologies = input.technologiesText
    .split(',')
    .map((t) => t.trim().slice(0, VALIDATION_RULES.project.techItemMaxLen))
    .filter(Boolean)
    .slice(0, VALIDATION_RULES.project.techMaxCount);
  const cleanCover = input.coverImage ? sanitizeStoredImageAsset(input.coverImage) : null;
  const cleanGallery = sanitizeStoredImageAssetList(input.galleryImages);

  const payload = {
    title: input.title.trim().slice(0, VALIDATION_RULES.project.titleMax),
    slug,
    area: input.area,
    status: input.status,
    summary: input.summary.trim().slice(0, VALIDATION_RULES.project.summaryMax),
    description: input.description.trim().slice(0, VALIDATION_RULES.project.descriptionMax),
    problemStatement: input.problemStatement.trim().slice(0, VALIDATION_RULES.project.problemMax),
    practicalApproach: input.practicalApproach.trim().slice(0, VALIDATION_RULES.project.approachMax),
    technologies,
    coverImage: cleanCover,
    galleryImages: cleanGallery,
    isPlaceholder: false,
    isPublished: input.isPublished,
    createdBy: admin.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, path, id), payload);
    return {
      id,
      title: payload.title,
      slug: payload.slug,
      area: payload.area,
      status: payload.status,
      summary: payload.summary,
      description: payload.description,
      problemStatement: payload.problemStatement,
      practicalApproach: payload.practicalApproach,
      technologies: payload.technologies,
      coverImage: cleanCover,
      galleryImages: cleanGallery,
      isPlaceholder: false,
      isPublished: payload.isPublished,
      source: 'firestore',
      createdBy: admin.uid,
      createdAtLabel: 'Just now',
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${path}/${id}`);
  }
}

export async function updateFirestoreProject(
  projectId: string,
  input: NewProjectInput
): Promise<ForgeProject> {
  await assertVerifiedAdmin();
  const validationErrors = validateNewProjectInput(input);
  if (Object.keys(validationErrors).length > 0) {
    throw new Error(Object.values(validationErrors)[0]);
  }

  const path = `projects/${projectId}`;
  const slug = slugifyProjectTitle(input.title).slice(0, VALIDATION_RULES.project.slugMax);
  const technologies = input.technologiesText
    .split(',')
    .map((t) => t.trim().slice(0, VALIDATION_RULES.project.techItemMaxLen))
    .filter(Boolean)
    .slice(0, VALIDATION_RULES.project.techMaxCount);
  const cleanCover = input.coverImage ? sanitizeStoredImageAsset(input.coverImage) : null;
  const cleanGallery = sanitizeStoredImageAssetList(input.galleryImages);

  const updateFields = {
    title: input.title.trim().slice(0, VALIDATION_RULES.project.titleMax),
    slug,
    area: input.area,
    status: input.status,
    summary: input.summary.trim().slice(0, VALIDATION_RULES.project.summaryMax),
    description: input.description.trim().slice(0, VALIDATION_RULES.project.descriptionMax),
    problemStatement: input.problemStatement.trim().slice(0, VALIDATION_RULES.project.problemMax),
    practicalApproach: input.practicalApproach.trim().slice(0, VALIDATION_RULES.project.approachMax),
    technologies,
    coverImage: cleanCover,
    galleryImages: cleanGallery,
    isPlaceholder: false,
    isPublished: input.isPublished,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'projects', projectId), updateFields);
    return {
      id: projectId,
      title: updateFields.title,
      slug: updateFields.slug,
      area: updateFields.area,
      status: updateFields.status,
      summary: updateFields.summary,
      description: updateFields.description,
      problemStatement: updateFields.problemStatement,
      practicalApproach: updateFields.practicalApproach,
      technologies: updateFields.technologies,
      coverImage: cleanCover,
      galleryImages: cleanGallery,
      isPlaceholder: false,
      isPublished: updateFields.isPublished,
      source: 'firestore',
      createdAtLabel: 'Updated just now',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleProjectPublished(
  projectId: string,
  isPublished: boolean
): Promise<void> {
  await assertVerifiedAdmin();
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      isPublished,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFirestoreProject(
  projectId: string,
  project?: ForgeProject
): Promise<void> {
  await assertVerifiedAdmin();
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
    const pathsToClean: string[] = [];
    const coverRef = project?.coverImage?.publicId || project?.coverImage?.storagePath;
    if (coverRef) {
      pathsToClean.push(coverRef);
    }
    if (project?.galleryImages?.length) {
      for (const img of project.galleryImages) {
        const ref = img.publicId || img.storagePath;
        if (ref) pathsToClean.push(ref);
      }
    }
    if (pathsToClean.length > 0) {
      await Promise.allSettled(pathsToClean.map((p) => deleteManagedImage(p)));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Team Leadership Operations (teamLeaders collection) ---
export async function fetchPublicTeamLeaders(): Promise<TeamLeaderProfile[]> {
  const path = 'teamLeaders';
  try {
    const q = query(
      collection(db, path),
      where('isVisible', '==', true),
      where('isActive', '==', true),
      limit(50)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => mapTeamLeaderDoc(d.id, d.data() as Record<string, unknown>))
      .sort(
        (a, b) =>
          a.displayOrder - b.displayOrder ||
          a.fullName.localeCompare(b.fullName)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminTeamLeaders(): Promise<TeamLeaderProfile[]> {
  await assertVerifiedAdmin();
  const path = 'teamLeaders';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => mapTeamLeaderDoc(d.id, d.data() as Record<string, unknown>))
      .sort(
        (a, b) =>
          a.displayOrder - b.displayOrder ||
          a.fullName.localeCompare(b.fullName)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTeamLeader(
  input: TeamLeaderInput,
  preGeneratedId?: string
): Promise<TeamLeaderProfile> {
  const admin = await assertVerifiedAdmin();
  const validationErrors = validateTeamLeaderInput(input);
  if (Object.keys(validationErrors).length > 0) {
    throw new Error(Object.values(validationErrors)[0]);
  }

  const id =
    preGeneratedId && /^[a-zA-Z0-9_-]{3,128}$/.test(preGeneratedId)
      ? preGeneratedId
      : generateSafeId('leader');
  const path = `teamLeaders/${id}`;
  const expertise = input.expertiseText
    .split(',')
    .map((item) => item.trim().slice(0, VALIDATION_RULES.teamLeader.expertiseItemMaxLen))
    .filter(Boolean)
    .slice(0, VALIDATION_RULES.teamLeader.expertiseMaxCount);
  const cleanPhoto = input.photo ? sanitizeStoredImageAsset(input.photo) : null;
  const cleanLinks = sanitizeSocialLinks(input.links);

  const payload = {
    fullName: input.fullName.trim().slice(0, VALIDATION_RULES.teamLeader.fullNameMax),
    position: input.position.trim().slice(0, VALIDATION_RULES.teamLeader.positionMax),
    department: input.department.trim().slice(0, VALIDATION_RULES.teamLeader.departmentMax),
    biography: input.biography.trim().slice(0, VALIDATION_RULES.teamLeader.bioMax),
    expertise,
    photo: cleanPhoto,
    links: cleanLinks,
    displayOrder: Math.max(0, Math.min(9999, Math.round(input.displayOrder))),
    isActive: input.isActive,
    isVisible: input.isVisible,
    createdBy: admin.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'teamLeaders', id), payload);
    return {
      id,
      fullName: payload.fullName,
      position: payload.position,
      department: payload.department,
      biography: payload.biography,
      expertise: payload.expertise,
      photo: cleanPhoto,
      links: cleanLinks,
      displayOrder: payload.displayOrder,
      isActive: payload.isActive,
      isVisible: payload.isVisible,
      createdBy: admin.uid,
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeamLeader(
  leaderId: string,
  input: TeamLeaderInput
): Promise<TeamLeaderProfile> {
  await assertVerifiedAdmin();
  const validationErrors = validateTeamLeaderInput(input);
  if (Object.keys(validationErrors).length > 0) {
    throw new Error(Object.values(validationErrors)[0]);
  }

  const path = `teamLeaders/${leaderId}`;
  const expertise = input.expertiseText
    .split(',')
    .map((item) => item.trim().slice(0, VALIDATION_RULES.teamLeader.expertiseItemMaxLen))
    .filter(Boolean)
    .slice(0, VALIDATION_RULES.teamLeader.expertiseMaxCount);
  const cleanPhoto = input.photo ? sanitizeStoredImageAsset(input.photo) : null;
  const cleanLinks = sanitizeSocialLinks(input.links);

  const updateFields = {
    fullName: input.fullName.trim().slice(0, VALIDATION_RULES.teamLeader.fullNameMax),
    position: input.position.trim().slice(0, VALIDATION_RULES.teamLeader.positionMax),
    department: input.department.trim().slice(0, VALIDATION_RULES.teamLeader.departmentMax),
    biography: input.biography.trim().slice(0, VALIDATION_RULES.teamLeader.bioMax),
    expertise,
    photo: cleanPhoto,
    links: cleanLinks,
    displayOrder: Math.max(0, Math.min(9999, Math.round(input.displayOrder))),
    isActive: input.isActive,
    isVisible: input.isVisible,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'teamLeaders', leaderId), updateFields);
    return {
      id: leaderId,
      fullName: updateFields.fullName,
      position: updateFields.position,
      department: updateFields.department,
      biography: updateFields.biography,
      expertise: updateFields.expertise,
      photo: cleanPhoto,
      links: cleanLinks,
      displayOrder: updateFields.displayOrder,
      isActive: updateFields.isActive,
      isVisible: updateFields.isVisible,
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeamLeader(leader: TeamLeaderProfile): Promise<void> {
  await assertVerifiedAdmin();
  const path = `teamLeaders/${leader.id}`;
  try {
    await deleteDoc(doc(db, 'teamLeaders', leader.id));
    const photoRef = leader.photo?.publicId || leader.photo?.storagePath;
    if (photoRef) {
      await deleteManagedImage(photoRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Team Members Operations (teamMembers public directory — completely separate from users/Auth) ---
export async function fetchPublicTeamMembers(): Promise<TeamMemberProfile[]> {
  const path = 'teamMembers';
  try {
    const q = query(
      collection(db, path),
      where('isVisible', '==', true),
      where('isActive', '==', true),
      limit(100)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => mapTeamMemberDoc(d.id, d.data() as Record<string, unknown>))
      .sort(
        (a, b) =>
          a.displayOrder - b.displayOrder ||
          a.fullName.localeCompare(b.fullName)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminTeamMembers(): Promise<TeamMemberProfile[]> {
  await assertVerifiedAdmin();
  const path = 'teamMembers';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => mapTeamMemberDoc(d.id, d.data() as Record<string, unknown>))
      .sort(
        (a, b) =>
          a.displayOrder - b.displayOrder ||
          a.fullName.localeCompare(b.fullName)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTeamMember(
  input: TeamMemberInput,
  preGeneratedId?: string
): Promise<TeamMemberProfile> {
  const admin = await assertVerifiedAdmin();
  const validationErrors = validateTeamMemberInput(input);
  if (Object.keys(validationErrors).length > 0) {
    throw new Error(Object.values(validationErrors)[0]);
  }

  const id =
    preGeneratedId && /^[a-zA-Z0-9_-]{3,128}$/.test(preGeneratedId)
      ? preGeneratedId
      : generateSafeId('member');
  const path = `teamMembers/${id}`;
  const skills = input.skillsText
    .split(',')
    .map((item) => item.trim().slice(0, VALIDATION_RULES.teamMember.skillsItemMaxLen))
    .filter(Boolean)
    .slice(0, VALIDATION_RULES.teamMember.skillsMaxCount);
  const assignedProjects = input.assignedProjects
    .map((p) =>
      p.trim().slice(0, VALIDATION_RULES.teamMember.assignedProjectItemMaxLen)
    )
    .filter(Boolean)
    .slice(0, VALIDATION_RULES.teamMember.assignedProjectsMaxCount);
  const cleanPhoto = input.photo ? sanitizeStoredImageAsset(input.photo) : null;
  const cleanLinks = sanitizeSocialLinks(input.links);

  const payload = {
    fullName: input.fullName.trim().slice(0, VALIDATION_RULES.teamMember.fullNameMax),
    roleTitle: input.roleTitle.trim().slice(0, VALIDATION_RULES.teamMember.roleTitleMax),
    department: input.department.trim().slice(0, VALIDATION_RULES.teamMember.departmentMax),
    assignedProjects,
    biography: input.biography.trim().slice(0, VALIDATION_RULES.teamMember.bioMax),
    skills,
    photo: cleanPhoto,
    links: cleanLinks,
    displayOrder: Math.max(0, Math.min(9999, Math.round(input.displayOrder))),
    isActive: input.isActive,
    isVisible: input.isVisible,
    createdBy: admin.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'teamMembers', id), payload);
    return {
      id,
      fullName: payload.fullName,
      roleTitle: payload.roleTitle,
      department: payload.department,
      assignedProjects: payload.assignedProjects,
      biography: payload.biography,
      skills: payload.skills,
      photo: cleanPhoto,
      links: cleanLinks,
      displayOrder: payload.displayOrder,
      isActive: payload.isActive,
      isVisible: payload.isVisible,
      createdBy: admin.uid,
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeamMember(
  memberId: string,
  input: TeamMemberInput
): Promise<TeamMemberProfile> {
  await assertVerifiedAdmin();
  const validationErrors = validateTeamMemberInput(input);
  if (Object.keys(validationErrors).length > 0) {
    throw new Error(Object.values(validationErrors)[0]);
  }

  const path = `teamMembers/${memberId}`;
  const skills = input.skillsText
    .split(',')
    .map((item) => item.trim().slice(0, VALIDATION_RULES.teamMember.skillsItemMaxLen))
    .filter(Boolean)
    .slice(0, VALIDATION_RULES.teamMember.skillsMaxCount);
  const assignedProjects = input.assignedProjects
    .map((p) =>
      p.trim().slice(0, VALIDATION_RULES.teamMember.assignedProjectItemMaxLen)
    )
    .filter(Boolean)
    .slice(0, VALIDATION_RULES.teamMember.assignedProjectsMaxCount);
  const cleanPhoto = input.photo ? sanitizeStoredImageAsset(input.photo) : null;
  const cleanLinks = sanitizeSocialLinks(input.links);

  const updateFields = {
    fullName: input.fullName.trim().slice(0, VALIDATION_RULES.teamMember.fullNameMax),
    roleTitle: input.roleTitle.trim().slice(0, VALIDATION_RULES.teamMember.roleTitleMax),
    department: input.department.trim().slice(0, VALIDATION_RULES.teamMember.departmentMax),
    assignedProjects,
    biography: input.biography.trim().slice(0, VALIDATION_RULES.teamMember.bioMax),
    skills,
    photo: cleanPhoto,
    links: cleanLinks,
    displayOrder: Math.max(0, Math.min(9999, Math.round(input.displayOrder))),
    isActive: input.isActive,
    isVisible: input.isVisible,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'teamMembers', memberId), updateFields);
    return {
      id: memberId,
      fullName: updateFields.fullName,
      roleTitle: updateFields.roleTitle,
      department: updateFields.department,
      assignedProjects: updateFields.assignedProjects,
      biography: updateFields.biography,
      skills: updateFields.skills,
      photo: cleanPhoto,
      links: cleanLinks,
      displayOrder: updateFields.displayOrder,
      isActive: updateFields.isActive,
      isVisible: updateFields.isVisible,
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeamMember(member: TeamMemberProfile): Promise<void> {
  // Strictly deletes ONLY the public team directory profile document (teamMembers/{id})
  // and its Storage portrait. Never modifies Firebase Auth, users/{uid}, or membershipApplications/{uid}.
  await assertVerifiedAdmin();
  const path = `teamMembers/${member.id}`;
  try {
    await deleteDoc(doc(db, 'teamMembers', member.id));
    const photoRef = member.photo?.publicId || member.photo?.storagePath;
    if (photoRef) {
      await deleteManagedImage(photoRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Announcements & Site Content ---
export async function fetchPublishedAnnouncements(): Promise<AnnouncementRecord[]> {
  const path = 'announcements';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(30)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .sort((a, b) => toMillis(b.data().createdAt) - toMillis(a.data().createdAt))
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          category: data.category as AnnouncementCategory,
          content: String(data.content || ''),
          isPublished: Boolean(data.isPublished),
          authorUid: String(data.authorUid || ''),
          createdAtIso: formatFirestoreIso(data.createdAt),
          updatedAtIso: formatFirestoreIso(data.updatedAt),
        };
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminAnnouncements(): Promise<AnnouncementRecord[]> {
  await assertVerifiedAdmin();
  const path = 'announcements';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        category: data.category as AnnouncementCategory,
        content: String(data.content || ''),
        isPublished: Boolean(data.isPublished),
        authorUid: String(data.authorUid || ''),
        createdAtIso: formatFirestoreIso(data.createdAt),
        updatedAtIso: formatFirestoreIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAnnouncement(
  input: AnnouncementInput
): Promise<AnnouncementRecord> {
  const admin = await assertVerifiedAdmin();
  const id = generateSafeId('ann');
  const path = `announcements/${id}`;
  const payload = {
    title: input.title.trim().slice(0, VALIDATION_RULES.announcement.titleMax),
    category: input.category,
    content: input.content.trim().slice(0, VALIDATION_RULES.announcement.contentMax),
    isPublished: input.isPublished,
    authorUid: admin.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'announcements', id), payload);
    return {
      id,
      title: payload.title,
      category: payload.category,
      content: payload.content,
      isPublished: payload.isPublished,
      authorUid: admin.uid,
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAnnouncement(
  id: string,
  input: AnnouncementInput
): Promise<AnnouncementRecord> {
  const admin = await assertVerifiedAdmin();
  const path = `announcements/${id}`;
  const fields = {
    title: input.title.trim().slice(0, VALIDATION_RULES.announcement.titleMax),
    category: input.category,
    content: input.content.trim().slice(0, VALIDATION_RULES.announcement.contentMax),
    isPublished: input.isPublished,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'announcements', id), fields);
    return {
      id,
      title: fields.title,
      category: fields.category,
      content: fields.content,
      isPublished: fields.isPublished,
      authorUid: admin.uid,
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAnnouncement(id: string): Promise<void> {
  await assertVerifiedAdmin();
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function isValidHttpsSocialUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > VALIDATION_RULES.siteContent.socialUrlMax ||
    /\s/.test(trimmed) ||
    !trimmed.startsWith('https://')
  ) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.length >= 3 &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

const SAFE_EMAIL_DESTINATION_PATTERN = /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/;

export function isValidGmailDestination(rawValue: string): boolean {
  const trimmed = rawValue.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > VALIDATION_RULES.siteContent.socialUrlMax ||
    /\s/.test(trimmed)
  ) {
    return false;
  }
  if (trimmed.startsWith('https://')) {
    return isValidHttpsSocialUrl(trimmed);
  }
  if (trimmed.toLowerCase().startsWith('mailto:')) {
    const address = trimmed.slice('mailto:'.length);
    return SAFE_EMAIL_DESTINATION_PATTERN.test(address);
  }
  return SAFE_EMAIL_DESTINATION_PATTERN.test(trimmed);
}

export function isValidSocialDestination(
  platform: SocialPlatformId,
  rawValue: string
): boolean {
  if (platform === 'gmail') {
    return isValidGmailDestination(rawValue);
  }
  return isValidHttpsSocialUrl(rawValue);
}

export function formatSocialHref(
  platform: SocialPlatformId,
  rawValue: string
): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return '';
  if (platform === 'gmail') {
    if (isValidHttpsSocialUrl(trimmed)) {
      return trimmed;
    }
    if (trimmed.toLowerCase().startsWith('mailto:')) {
      const addr = trimmed.slice('mailto:'.length);
      return SAFE_EMAIL_DESTINATION_PATTERN.test(addr) ? `mailto:${addr}` : '';
    }
    if (SAFE_EMAIL_DESTINATION_PATTERN.test(trimmed)) {
      return `mailto:${trimmed}`;
    }
    return '';
  }
  return isValidHttpsSocialUrl(trimmed) ? trimmed : '';
}

export function sanitizeOrganizationSocialLinks(
  raw: unknown
): OrganizationSocialLinks {
  const source =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const result = { ...DEFAULT_SOCIAL_LINKS } as OrganizationSocialLinks;
  for (const platform of SOCIAL_PLATFORM_IDS) {
    const rawEntry = source[platform];
    if (rawEntry && typeof rawEntry === 'object') {
      const entryObj = rawEntry as Record<string, unknown>;
      const url =
        typeof entryObj.url === 'string'
          ? entryObj.url.trim().slice(0, VALIDATION_RULES.siteContent.socialUrlMax)
          : '';
      const enabled = Boolean(entryObj.enabled);
      result[platform] = { url, enabled };
    } else {
      result[platform] = { url: '', enabled: false };
    }
  }
  return result;
}

export function validateOrganizationSocialLinks(
  links: OrganizationSocialLinks
): Partial<Record<SocialPlatformId, string>> {
  const errors: Partial<Record<SocialPlatformId, string>> = {};
  for (const platform of SOCIAL_PLATFORM_IDS) {
    const label = SOCIAL_PLATFORM_META[platform].label;
    const rawUrl = links[platform]?.url ?? '';
    const trimmed = rawUrl.trim();
    const enabled = Boolean(links[platform]?.enabled);

    if (trimmed.length > VALIDATION_RULES.siteContent.socialUrlMax) {
      errors[platform] = `${label} URL cannot exceed ${VALIDATION_RULES.siteContent.socialUrlMax} characters.`;
      continue;
    }

    if (trimmed.length > 0 && !isValidSocialDestination(platform, trimmed)) {
      errors[platform] =
        platform === 'gmail'
          ? `Enter a valid Gmail email address, mailto: link, or https:// URL (for example, contact@innovationforge.org).`
          : `Enter a valid https:// URL for ${label} (for example, ${SOCIAL_PLATFORM_META[platform].placeholder}).`;
      continue;
    }

    if (enabled && trimmed.length === 0) {
      errors[platform] =
        platform === 'gmail'
          ? `Add a valid Gmail address or URL before enabling the ${label} icon.`
          : `Add a valid https:// URL before enabling the ${label} icon.`;
    }
  }
  return errors;
}

export function sanitizeWebsiteImages(raw: unknown): WebsiteImagesConfig {
  if (!raw || typeof raw !== 'object') {
    return { heroBanner: null, aboutVisual: null, companyLogo: null };
  }
  const obj = raw as Record<string, unknown>;
  return {
    heroBanner: obj.heroBanner ? sanitizeStoredImageAsset(obj.heroBanner) : null,
    aboutVisual: obj.aboutVisual ? sanitizeStoredImageAsset(obj.aboutVisual) : null,
    companyLogo: obj.companyLogo ? sanitizeStoredImageAsset(obj.companyLogo) : null,
  };
}

export async function fetchSiteContent(): Promise<SiteContentRecord> {
  try {
    const snap = await getDoc(doc(db, 'siteContent', 'public'));
    if (!snap.exists()) {
      return DEFAULT_SITE_CONTENT;
    }
    const data = snap.data();
    return {
      communityNotice: String(data.communityNotice || DEFAULT_SITE_CONTENT.communityNotice),
      contactEmailDisplay: String(
        data.contactEmailDisplay || DEFAULT_SITE_CONTENT.contactEmailDisplay
      ),
      hubLocationDisplay: String(
        data.hubLocationDisplay || DEFAULT_SITE_CONTENT.hubLocationDisplay
      ),
      memberWelcomeNote: String(
        data.memberWelcomeNote || DEFAULT_SITE_CONTENT.memberWelcomeNote
      ),
      socialLinks: sanitizeOrganizationSocialLinks(data.socialLinks),
      websiteImages: sanitizeWebsiteImages(data.websiteImages),
      updatedBy: data.updatedBy ? String(data.updatedBy) : undefined,
      updatedAtIso: formatFirestoreIso(data.updatedAt),
    };
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export async function saveSiteContent(
  input: Omit<
    SiteContentRecord,
    'updatedBy' | 'updatedAtIso' | 'socialLinks' | 'websiteImages'
  > & {
    socialLinks?: OrganizationSocialLinks;
    websiteImages?: WebsiteImagesConfig;
  }
): Promise<SiteContentRecord> {
  const admin = await assertVerifiedAdmin();
  const path = 'siteContent/public';

  let cleanSocialLinks: OrganizationSocialLinks;
  let cleanWebsiteImages: WebsiteImagesConfig;
  if (input.socialLinks && input.websiteImages) {
    cleanSocialLinks = sanitizeOrganizationSocialLinks(input.socialLinks);
    cleanWebsiteImages = sanitizeWebsiteImages(input.websiteImages);
  } else {
    const existingSnap = await getDoc(doc(db, 'siteContent', 'public'));
    const existingData = existingSnap.exists() ? existingSnap.data() : undefined;
    cleanSocialLinks = input.socialLinks
      ? sanitizeOrganizationSocialLinks(input.socialLinks)
      : sanitizeOrganizationSocialLinks(existingData?.socialLinks);
    cleanWebsiteImages = input.websiteImages
      ? sanitizeWebsiteImages(input.websiteImages)
      : sanitizeWebsiteImages(existingData?.websiteImages);
  }

  const socialErrors = validateOrganizationSocialLinks(cleanSocialLinks);
  if (Object.keys(socialErrors).length > 0) {
    throw new Error(Object.values(socialErrors)[0]);
  }

  const payload = {
    communityNotice: input.communityNotice.trim().slice(0, VALIDATION_RULES.siteContent.noticeMax),
    contactEmailDisplay: input.contactEmailDisplay
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.emailMax),
    hubLocationDisplay: input.hubLocationDisplay
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.locationMax),
    memberWelcomeNote: input.memberWelcomeNote
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.welcomeMax),
    socialLinks: cleanSocialLinks,
    websiteImages: cleanWebsiteImages,
    updatedBy: admin.uid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'siteContent', 'public'), payload);
    return {
      communityNotice: payload.communityNotice,
      contactEmailDisplay: payload.contactEmailDisplay,
      hubLocationDisplay: payload.hubLocationDisplay,
      memberWelcomeNote: payload.memberWelcomeNote,
      socialLinks: cleanSocialLinks,
      websiteImages: cleanWebsiteImages,
      updatedBy: admin.uid,
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSocialLinks(
  socialLinks: OrganizationSocialLinks,
  fallbackSiteContent: SiteContentRecord = DEFAULT_SITE_CONTENT
): Promise<SiteContentRecord> {
  const admin = await assertVerifiedAdmin();
  const cleanSocialLinks = sanitizeOrganizationSocialLinks(socialLinks);
  const validationErrors = validateOrganizationSocialLinks(cleanSocialLinks);
  if (Object.keys(validationErrors).length > 0) {
    throw new Error(Object.values(validationErrors)[0]);
  }

  const path = 'siteContent/public';
  try {
    const existingSnap = await getDoc(doc(db, 'siteContent', 'public'));
    const existingData = existingSnap.exists() ? existingSnap.data() : null;

    const communityNotice = String(
      existingData?.communityNotice ||
        fallbackSiteContent.communityNotice ||
        DEFAULT_SITE_CONTENT.communityNotice
    )
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.noticeMax);

    const contactEmailDisplay = String(
      existingData?.contactEmailDisplay ||
        fallbackSiteContent.contactEmailDisplay ||
        DEFAULT_SITE_CONTENT.contactEmailDisplay
    )
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.emailMax);

    const hubLocationDisplay = String(
      existingData?.hubLocationDisplay ||
        fallbackSiteContent.hubLocationDisplay ||
        DEFAULT_SITE_CONTENT.hubLocationDisplay
    )
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.locationMax);

    const memberWelcomeNote = String(
      existingData?.memberWelcomeNote ||
        fallbackSiteContent.memberWelcomeNote ||
        DEFAULT_SITE_CONTENT.memberWelcomeNote
    )
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.welcomeMax);

    const cleanWebsiteImages = existingData?.websiteImages
      ? sanitizeWebsiteImages(existingData.websiteImages)
      : sanitizeWebsiteImages(fallbackSiteContent.websiteImages);

    const payload = {
      communityNotice,
      contactEmailDisplay,
      hubLocationDisplay,
      memberWelcomeNote,
      socialLinks: cleanSocialLinks,
      websiteImages: cleanWebsiteImages,
      updatedBy: admin.uid,
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'siteContent', 'public'), payload);
    return {
      communityNotice,
      contactEmailDisplay,
      hubLocationDisplay,
      memberWelcomeNote,
      socialLinks: cleanSocialLinks,
      websiteImages: cleanWebsiteImages,
      updatedBy: admin.uid,
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWebsiteImages(
  websiteImages: WebsiteImagesConfig,
  fallbackSiteContent: SiteContentRecord = DEFAULT_SITE_CONTENT
): Promise<SiteContentRecord> {
  const admin = await assertVerifiedAdmin();
  const cleanWebsiteImages = sanitizeWebsiteImages(websiteImages);

  if (websiteImages.heroBanner && !cleanWebsiteImages.heroBanner) {
    throw new Error('Hero visual metadata is invalid or not a stored Cloudinary image.');
  }
  if (websiteImages.aboutVisual && !cleanWebsiteImages.aboutVisual) {
    throw new Error('About visual metadata is invalid or not a stored Cloudinary image.');
  }
  if (websiteImages.companyLogo && !cleanWebsiteImages.companyLogo) {
    throw new Error('Company logo metadata is invalid or not a stored Cloudinary image.');
  }

  const path = 'siteContent/public';
  try {
    const existingSnap = await getDoc(doc(db, 'siteContent', 'public'));
    const existingData = existingSnap.exists() ? existingSnap.data() : null;

    const communityNotice = String(
      existingData?.communityNotice ||
        fallbackSiteContent.communityNotice ||
        DEFAULT_SITE_CONTENT.communityNotice
    )
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.noticeMax);

    const contactEmailDisplay = String(
      existingData?.contactEmailDisplay ||
        fallbackSiteContent.contactEmailDisplay ||
        DEFAULT_SITE_CONTENT.contactEmailDisplay
    )
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.emailMax);

    const hubLocationDisplay = String(
      existingData?.hubLocationDisplay ||
        fallbackSiteContent.hubLocationDisplay ||
        DEFAULT_SITE_CONTENT.hubLocationDisplay
    )
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.locationMax);

    const memberWelcomeNote = String(
      existingData?.memberWelcomeNote ||
        fallbackSiteContent.memberWelcomeNote ||
        DEFAULT_SITE_CONTENT.memberWelcomeNote
    )
      .trim()
      .slice(0, VALIDATION_RULES.siteContent.welcomeMax);

    const cleanSocialLinks = existingData?.socialLinks
      ? sanitizeOrganizationSocialLinks(existingData.socialLinks)
      : sanitizeOrganizationSocialLinks(fallbackSiteContent.socialLinks);

    const existingImages = sanitizeWebsiteImages(
      existingData?.websiteImages || fallbackSiteContent.websiteImages
    );

    const mergedWebsiteImages: WebsiteImagesConfig = {
      heroBanner:
        websiteImages.heroBanner !== undefined
          ? cleanWebsiteImages.heroBanner
          : existingImages.heroBanner,
      aboutVisual:
        websiteImages.aboutVisual !== undefined
          ? cleanWebsiteImages.aboutVisual
          : existingImages.aboutVisual,
      companyLogo:
        websiteImages.companyLogo !== undefined
          ? cleanWebsiteImages.companyLogo
          : existingImages.companyLogo,
    };

    const payload = {
      communityNotice,
      contactEmailDisplay,
      hubLocationDisplay,
      memberWelcomeNote,
      socialLinks: cleanSocialLinks,
      websiteImages: mergedWebsiteImages,
      updatedBy: admin.uid,
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'siteContent', 'public'), payload);
    return {
      communityNotice,
      contactEmailDisplay,
      hubLocationDisplay,
      memberWelcomeNote,
      socialLinks: cleanSocialLinks,
      websiteImages: mergedWebsiteImages,
      updatedBy: admin.uid,
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCompanyLogo(
  companyLogo: StoredImageAsset | null,
  fallbackSiteContent: SiteContentRecord = DEFAULT_SITE_CONTENT
): Promise<SiteContentRecord> {
  return saveWebsiteImages({ companyLogo }, fallbackSiteContent);
}

// --- Contact Enquiries ---
export async function submitContactEnquiry(input: ContactFormInput): Promise<string> {
  const path = 'contactEnquiries';
  const id = generateSafeId('enquiry');
  const orgTrimmed = input.organization.trim().slice(0, VALIDATION_RULES.contact.orgMax);

  const payload: Record<string, unknown> = {
    name: input.name.trim().slice(0, VALIDATION_RULES.contact.nameMax),
    email: input.email.trim().slice(0, VALIDATION_RULES.contact.emailMax),
    enquiryType: input.enquiryType,
    message: input.message.trim().slice(0, VALIDATION_RULES.contact.messageMax),
    status: 'received',
    createdAt: serverTimestamp(),
  };

  if (orgTrimmed.length > 0) {
    payload.organization = orgTrimmed;
  }

  try {
    await setDoc(doc(db, path, id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${path}/${id}`);
  }
}

export async function fetchAdminUsers(): Promise<UserProfile[]> {
  await assertVerifiedAdmin();
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) =>
      mapUserProfileDoc(d.id, d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateMemberStatusAdmin(
  uid: string,
  memberStatus: MemberStatus,
  assignedTracks?: InnovationTrackName[]
): Promise<void> {
  await assertVerifiedAdmin();
  const path = `users/${uid}`;
  const updateFields: Record<string, unknown> = {
    memberStatus,
    updatedAt: serverTimestamp(),
  };
  if (assignedTracks !== undefined) {
    updateFields.assignedTracks = sanitizeTrackList(assignedTracks);
  }
  try {
    await updateDoc(doc(db, 'users', uid), updateFields);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAdminApplications(): Promise<MembershipRecord[]> {
  await assertVerifiedAdmin();
  const path = 'membershipApplications';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) =>
      mapApplicationDoc(d.id, d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function reviewMembershipApplication(
  applicationUid: string,
  decision: 'APPROVED' | 'REJECTED',
  adminFeedback: string,
  assignedTracks: InnovationTrackName[]
): Promise<void> {
  const admin = await assertVerifiedAdmin();
  const cleanTracks =
    decision === 'APPROVED' ? sanitizeTrackList(assignedTracks) : [];
  if (decision === 'APPROVED' && cleanTracks.length === 0) {
    throw new Error('Assign at least one innovation track when approving a member.');
  }

  const cleanFeedback = adminFeedback
    .trim()
    .slice(0, VALIDATION_RULES.membership.feedbackMax);

  const appRef = doc(db, 'membershipApplications', applicationUid);
  const userRef = doc(db, 'users', applicationUid);

  try {
    const userSnap = await getDoc(userRef);
    const batch = writeBatch(db);

    batch.update(appRef, {
      status: decision,
      adminFeedback: cleanFeedback,
      assignedTracks: cleanTracks,
      reviewedByUid: admin.uid,
      reviewedByEmail: admin.email,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (userSnap.exists()) {
      batch.update(userRef, {
        memberStatus: decision === 'APPROVED' ? 'ACTIVE' : 'PENDING',
        assignedTracks: cleanTracks,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `membershipApplications/${applicationUid}`
    );
  }
}

export async function fetchAdminEnquiries(): Promise<ContactRecord[]> {
  await assertVerifiedAdmin();
  const path = 'contactEnquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        email: String(data.email || ''),
        enquiryType: data.enquiryType,
        organization: String(data.organization || ''),
        message: String(data.message || ''),
        status: data.status,
        createdAtIso: formatFirestoreIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateEnquiryStatus(
  id: string,
  status: 'received' | 'reviewed' | 'resolved'
): Promise<void> {
  await assertVerifiedAdmin();
  const path = `contactEnquiries/${id}`;
  try {
    await updateDoc(doc(db, 'contactEnquiries', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
