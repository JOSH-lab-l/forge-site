# INNOVATION FORGE — Official Website, Portfolio & Membership Platform

**Slogan:** BUILDING PRACTICAL SOLUTIONS.  
**Stack:** React 19 · TypeScript · Vite · Tailwind CSS · Express (`server.ts`) · Cloudinary (Signed Image Uploads) · Firebase (Authentication, Cloud Firestore, Hosting)

---

## 1. Platform Overview

INNOVATION FORGE is an applied technology hub combining an engineering community, collaborative project portfolio, and youth-driven innovation workspace.

### Implemented Pages & Capabilities
- **Home (`/`)**: Hero (`INNOVATION FORGE` / `BUILDING PRACTICAL SOLUTIONS.`), dynamic hero visual (Cloudinary or architectural blueprint fallback), community notice, featured innovation areas, published project showcase, mission & vision preview, and dynamic social links footer.
- **About Us (`/about`)**: Our Story (with optional Cloudinary organization visual), Who We Are, Mission, Vision, Core Values, and Approach to Innovation.
- **Innovation Areas (`/areas`)**: Artificial Intelligence (AI), Internet of Things (IoT), Software Engineering, and Research and Innovation.
- **Projects (`/projects` & `/projects/:slug`)**: Searchable and filterable portfolio loaded dynamically from Cloud Firestore (`projects` collection, published entries only), displaying Cloudinary cover & gallery images.
- **Our Team (`/team`)**: Dynamic Leadership (`teamLeaders`) and Public Team Members (`teamMembers`) profiles with Cloudinary portraits and social links.
- **Authentication (`/auth`)**: Email/Password sign-up & login, Google Sign-In, email verification status & resend flow, password reset, and secure sign-out.
- **Join INNOVATION FORGE (`/join`)**: Two-step authenticated membership workflow creating UID-keyed `PENDING` applications (`membershipApplications/{uid}`) with duplicate submission prevention.
- **Member Dashboard (`/dashboard`)**: Application status, administrator feedback, assigned innovation tracks, published announcements, and editable member profile.
- **Contact (`/contact`)**: Validated enquiry form persisted to Firestore (`contactEnquiries`) alongside organization contact information.
- **Administrator Portal (`/portal`)**: Role-restricted workspace (`tumwekwasejoshua1@gmail.com` or `/admins/{uid}`) supporting:
  1. Overview & Track Analytics
  2. Member Management
  3. Application Review (Approve/Reject + Track Assignment + Feedback)
  4. Advanced Project Management (Create, Edit, Publish/Unpublish, Delete + Signed Cloudinary Cover & Gallery Uploads)
  5. Team Leadership & Member Directory Management (Signed Cloudinary Portraits, Ordering, Visibility)
  6. Social Media Link Management (Footer Social Icons)
  7. Website Content, Announcements & Website Images (Homepage Hero & About Page Visuals via Cloudinary)
  8. Contact Enquiries

---

## 2. Environment Variables Setup

1. Copy `.env.example` to `.env` for local development (never commit `.env` or expose server secrets with a `VITE_` prefix):
   ```bash
   cp .env.example .env
   ```
2. Configure the following environment variables on the server running `server.ts`:
   - `CLOUDINARY_CLOUD_NAME`: Your Cloudinary cloud name.
   - `CLOUDINARY_API_KEY`: Your Cloudinary API key.
   - `CLOUDINARY_API_SECRET`: Your Cloudinary API secret (**server-only**, never exposed to browser code).
   - `ADMIN_EMAILS`: *(Optional)* Comma-separated additional administrator email addresses.
   - `CORS_ALLOWED_ORIGINS`: *(Optional)* Comma-separated allowed origins when calling `server.ts` cross-origin.
   - `VITE_CLOUDINARY_API_BASE_URL`: *(Optional)* Base URL of your hosted `server.ts` backend if serving the static Vite build from Firebase Hosting separately (leave empty when serving frontend + `/api/*` together from `server.ts`).

---

## 3. Running Locally

### Prerequisites
- Node.js 20+ (Node 22+ recommended) and npm

### Install Dependencies
```bash
npm install
```

### Start Development Server
```bash
npm run dev
```
Runs `server.ts` (Express `/api/cloudinary/*` signing/deletion API + Vite SPA middleware) on `http://localhost:3000`.

### Type Check & Production Build
```bash
npm run lint
npm run build
```
The compiled static frontend is output to `dist/`.

### Start Production Server (Frontend + Cloudinary Signing API)
```bash
NODE_ENV=production npm start
```

---

## 4. Firebase Configuration & Deployment

- **Firebase Project**: `gen-lang-client-0254838722`
- **Primary Firestore Database**: `ai-studio-3f7273fa-804e-4432-8311-66eff8a4e401`
- **Security Rules**: `firestore.rules` (targets the named primary database in `firebase.json`)

### Deploy Firestore Rules & Firebase Hosting
1. Install Firebase CLI and sign in:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use gen-lang-client-0254838722
   ```
2. If your `server.ts` Cloudinary signing server is deployed separately (e.g. Cloud Run or Render), set `VITE_CLOUDINARY_API_BASE_URL` to its HTTPS URL before building:
   ```bash
   VITE_CLOUDINARY_API_BASE_URL=https://your-signing-server-url npm run build
   ```
   Or build directly:
   ```bash
   npm run build
   ```
3. Deploy rules and hosting:
   ```bash
   firebase deploy --only firestore:rules,hosting --project gen-lang-client-0254838722
   ```
