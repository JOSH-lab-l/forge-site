export type PageRoute =
  | 'home'
  | 'about'
  | 'areas'
  | 'projects'
  | 'project-detail'
  | 'team'
  | 'join'
  | 'auth'
  | 'dashboard'
  | 'contact'
  | 'portal';

export type InnovationAreaName =
  | 'Artificial Intelligence'
  | 'Internet of Things'
  | 'Software Engineering'
  | 'Research and Innovation';

export type InnovationTrackName =
  | 'Artificial Intelligence (AI)'
  | 'Internet of Things (IoT)'
  | 'Software Engineering'
  | 'Research and Innovation';

export const INNOVATION_TRACK_OPTIONS: InnovationTrackName[] = [
  'Artificial Intelligence (AI)',
  'Internet of Things (IoT)',
  'Software Engineering',
  'Research and Innovation',
];

export type ProjectStatus =
  | 'Proposed'
  | 'In Development'
  | 'Ongoing'
  | 'Completed'
  | 'On Hold'
  | 'Concept / Planning'
  | 'In Research'
  | 'Prototype Stage'
  | 'Active Development';

export const PROJECT_STATUS_OPTIONS: ProjectStatus[] = [
  'Proposed',
  'In Development',
  'Ongoing',
  'Completed',
  'On Hold',
];

export type SupportedImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface StoredImageAsset {
  url: string;
  storagePath: string;
  publicId?: string;
  provider?: 'cloudinary' | 'firebase';
  fileName: string;
  contentType: SupportedImageMimeType;
  sizeBytes: number;
}

export interface ForgeProject {
  id: string;
  title: string;
  slug: string;
  area: InnovationAreaName;
  status: ProjectStatus;
  summary: string;
  description: string;
  problemStatement: string;
  practicalApproach: string;
  technologies: string[];
  coverImage?: StoredImageAsset | null;
  galleryImages: StoredImageAsset[];
  isPlaceholder: boolean;
  isPublished: boolean;
  source: 'firestore';
  createdBy?: string;
  createdAtLabel?: string;
  createdAtIso?: string;
}

export interface InnovationAreaDetail {
  id: string;
  number: string;
  name: InnovationAreaName;
  shortLabel: string;
  tagline: string;
  overview: string;
  practicalImpact: string;
  focusDomains: string[];
  workflowSteps: string[];
}

export interface TeamSocialLinks {
  github?: string;
  linkedin?: string;
  x?: string;
  website?: string;
}

export interface TeamLeaderProfile {
  id: string;
  fullName: string;
  position: string;
  department: string;
  biography: string;
  expertise: string[];
  photo?: StoredImageAsset | null;
  links: TeamSocialLinks;
  displayOrder: number;
  isActive: boolean;
  isVisible: boolean;
  createdBy?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface TeamLeaderInput {
  fullName: string;
  position: string;
  department: string;
  biography: string;
  expertiseText: string;
  photo: StoredImageAsset | null;
  links: TeamSocialLinks;
  displayOrder: number;
  isActive: boolean;
  isVisible: boolean;
}

export interface TeamMemberProfile {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  assignedProjects: string[];
  biography: string;
  skills: string[];
  photo?: StoredImageAsset | null;
  links: TeamSocialLinks;
  displayOrder: number;
  isActive: boolean;
  isVisible: boolean;
  createdBy?: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface TeamMemberInput {
  fullName: string;
  roleTitle: string;
  department: string;
  assignedProjects: string[];
  biography: string;
  skillsText: string;
  photo: StoredImageAsset | null;
  links: TeamSocialLinks;
  displayOrder: number;
  isActive: boolean;
  isVisible: boolean;
}

export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type MemberStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  background: string;
  yearOfStudy: string;
  skills: string;
  bio: string;
  memberStatus: MemberStatus;
  assignedTracks: InnovationTrackName[];
  createdAtIso: string;
  updatedAtIso: string;
}

export interface UserProfileUpdateInput {
  fullName: string;
  phone: string;
  organization: string;
  background: string;
  yearOfStudy: string;
  skills: string;
  bio: string;
}

export interface MembershipApplicationInput {
  fullName: string;
  phone: string;
  organization: string;
  background: string;
  yearOfStudy: string;
  skills: string;
  introduction: string;
  motivation: string;
  preferredTracks: InnovationTrackName[];
}

export interface MembershipRecord extends MembershipApplicationInput {
  id: string;
  uid: string;
  email: string;
  status: ApplicationStatus;
  adminFeedback: string;
  assignedTracks: InnovationTrackName[];
  reviewedByUid?: string;
  reviewedByEmail?: string;
  reviewedAtIso?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export type AnnouncementCategory =
  | 'General'
  | 'Workshop'
  | 'Research'
  | 'Track Update'
  | 'Community';

export interface AnnouncementRecord {
  id: string;
  title: string;
  category: AnnouncementCategory;
  content: string;
  isPublished: boolean;
  authorUid: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface AnnouncementInput {
  title: string;
  category: AnnouncementCategory;
  content: string;
  isPublished: boolean;
}

export const SOCIAL_PLATFORM_IDS = [
  'facebook',
  'instagram',
  'linkedin',
  'x',
  'youtube',
  'tiktok',
  'whatsapp',
  'gmail',
] as const;

export type SocialPlatformId = (typeof SOCIAL_PLATFORM_IDS)[number];

export interface SocialLinkSetting {
  url: string;
  enabled: boolean;
}

export type OrganizationSocialLinks = Record<SocialPlatformId, SocialLinkSetting>;

export interface WebsiteImagesConfig {
  heroBanner?: StoredImageAsset | null;
  aboutVisual?: StoredImageAsset | null;
  companyLogo?: StoredImageAsset | null;
}

export interface SiteContentRecord {
  communityNotice: string;
  contactEmailDisplay: string;
  hubLocationDisplay: string;
  memberWelcomeNote: string;
  socialLinks: OrganizationSocialLinks;
  websiteImages?: WebsiteImagesConfig;
  updatedBy?: string;
  updatedAtIso?: string;
}

export type EnquiryType =
  | 'Collaboration Enquiry'
  | 'Research Partnership'
  | 'Community & Mentorship'
  | 'General Question';

export interface ContactFormInput {
  name: string;
  email: string;
  enquiryType: EnquiryType;
  organization: string;
  message: string;
}

export interface ContactRecord extends ContactFormInput {
  id: string;
  status: 'received' | 'reviewed' | 'resolved';
  createdAtIso: string;
}
