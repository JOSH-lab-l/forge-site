# INNOVATION FORGE — Security Specification & Invariants

## 1. Data Invariants
1. **User Profiles (`/users/{userId}`)**:
   - Keyed strictly by Firebase Auth UID (`userId == request.auth.uid`).
   - Only `isAdmin()` may list all users; individual authenticated users may only read/create/update their own document.
   - On create, `uid == request.auth.uid`, `email == request.auth.token.email`, `memberStatus == 'PENDING'`, and `assignedTracks` must be empty.
   - On self-update, users may ONLY modify permitted profile fields (`fullName`, `phone`, `organization`, `background`, `yearOfStudy`, `skills`, `bio`, `updatedAt`); `memberStatus`, `assignedTracks`, `uid`, and `email` remain strictly immutable to non-admins.
   - Only `isAdmin()` may update `memberStatus` (`PENDING` / `ACTIVE` / `SUSPENDED`) or `assignedTracks`.

2. **Membership Applications (`/membershipApplications/{applicationId}`)**:
   - Keyed by Auth UID (`applicationId == request.auth.uid`) to guarantee one application per account and prevent duplicate submissions.
   - Contains PII; blanket `list` by general users or unauthenticated visitors is forbidden. Only `isAdmin()` or the owner (`resource.data.uid == request.auth.uid`) may read.
   - On create, `status` MUST be `'PENDING'`, `adminFeedback` MUST be `''`, `assignedTracks` MUST be `[]`, reviewer metadata fields must not exist, and `createdAt == request.time`.
   - Only `isAdmin()` may transition `status` (`APPROVED` / `REJECTED`), set `adminFeedback`, assign `assignedTracks`, and record `reviewedByUid`, `reviewedByEmail`, and `reviewedAt`.

3. **Projects (`/projects/{projectId}`)**:
   - Publicly readable when `isPublished == true` (or any state for `isAdmin()`).
   - Only `isAdmin()` (email-verified admin) may create, update, publish/unpublish, or delete projects.
   - `createdBy` must equal `request.auth.uid` on creation and remain immutable on update.

4. **Announcements (`/announcements/{announcementId}`) & Site Content (`/siteContent/{docId}`)**:
   - Published announcements (`isPublished == true`) and `siteContent/public` are readable publicly; all writes and draft reads require `isAdmin()`.

5. **Contact Enquiries (`/contactEnquiries/{enquiryId}`)**:
   - Contains PII; only `isAdmin()` may read, list, update status (`received` / `reviewed` / `resolved`), or delete. Public create forces `status == 'received'` and `createdAt == request.time`.

6. **Admins (`/admins/{adminId}`)**:
   - Only `isAdmin()` or the verified owner (`isVerifiedUser() && request.auth.uid == adminId`) may `get` their doc; `list` and client writes are forbidden (`false`) to prevent self-escalation.

## 2. Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Shadow Field Injection on Membership**: `{ ..., status: "PENDING", isAdmin: true }`.
2. **Status / Track Escalation on Membership Create**: `{ ..., status: "APPROVED", assignedTracks: ["Artificial Intelligence (AI)"] }`.
3. **Self-Approval on User Profile Update**: User updating their own `memberStatus: "ACTIVE"` or `assignedTracks`.
4. **Client Timestamp Forgery**: `createdAt: "2020-01-01T00:00:00Z"`.
5. **1MB Resource Poisoning**: `introduction: "A".repeat(50000)`.
6. **Document ID Poisoning**: Creating `/projects/bad$id!` or `/membershipApplications/other_uid`.
7. **Unauthorized PII Blanket List**: Non-admin calling `getDocs(collection(db, "users"))` or `getDocs(collection(db, "membershipApplications"))` without `where("uid", "==", uid)`.
8. **Unauthorized Contact Read**: Non-admin reading `/contactEnquiries/{id}`.
9. **Identity Spoofing**: Signed-in user A setting `uid: "user_B"` or `email: "victim@example.com"`.
10. **Non-Admin Project Creation / Deletion**: Non-admin writing to `/projects/{id}`.
11. **Unverified Admin Email Spoof**: Token with `email: "tumwekwasejoshua1@gmail.com"` and `email_verified: false`.
12. **Self-Escalation via `/admins/{uid}`**: Signed-in non-admin attempting `setDoc(doc(db, "admins", uid), { role: "admin" })`.
