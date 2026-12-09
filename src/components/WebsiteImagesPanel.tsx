import { AlertCircle, CheckCircle2, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { saveWebsiteImages } from '../services/forgeService';
import {
  checkCloudinaryUploadConfig,
  CloudinaryConfigStatus,
  deleteManagedImage,
  uploadManagedImage,
} from '../services/storageService';
import {
  SiteContentRecord,
  StoredImageAsset,
  WebsiteImagesConfig,
} from '../types/forge';
import { SingleImageUploadField } from './ImageUploadField';

interface WebsiteImagesPanelProps {
  siteContent: SiteContentRecord;
  onSiteContentUpdated: (next: SiteContentRecord) => void;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function WebsiteImagesPanel({
  siteContent,
  onSiteContentUpdated,
  onError,
  onNotice,
}: WebsiteImagesPanelProps) {
  const { user, authReady, isAdmin } = useAuth();

  const [heroBanner, setHeroBanner] = useState<StoredImageAsset | null>(
    siteContent.websiteImages?.heroBanner ?? null
  );
  const [aboutVisual, setAboutVisual] = useState<StoredImageAsset | null>(
    siteContent.websiteImages?.aboutVisual ?? null
  );

  const [stagedHeroFile, setStagedHeroFile] = useState<File | null>(null);
  const [heroProgress, setHeroProgress] = useState<number | null>(null);
  const [removedHeroRef, setRemovedHeroRef] = useState<string | null>(null);

  const [stagedAboutFile, setStagedAboutFile] = useState<File | null>(null);
  const [aboutProgress, setAboutProgress] = useState<number | null>(null);
  const [removedAboutRef, setRemovedAboutRef] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelNotice, setPanelNotice] = useState<string | null>(null);
  const [cloudinaryStatus, setCloudinaryStatus] =
    useState<CloudinaryConfigStatus | null>(null);

  useEffect(() => {
    setHeroBanner(siteContent.websiteImages?.heroBanner ?? null);
    setAboutVisual(siteContent.websiteImages?.aboutVisual ?? null);
    setStagedHeroFile(null);
    setStagedAboutFile(null);
    setRemovedHeroRef(null);
    setRemovedAboutRef(null);
  }, [siteContent]);

  useEffect(() => {
    if (!authReady || !isAdmin || !user) return;
    let cancelled = false;
    void checkCloudinaryUploadConfig().then((status) => {
      if (!cancelled) {
        setCloudinaryStatus(status);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, isAdmin, user]);

  if (!authReady || !isAdmin || !user) {
    return null;
  }

  const hasPendingChanges =
    stagedHeroFile !== null ||
    stagedAboutFile !== null ||
    removedHeroRef !== null ||
    removedAboutRef !== null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authReady || !isAdmin || !user) return;

    setSaving(true);
    setPanelError(null);
    setPanelNotice(null);
    onError(null);
    onNotice(null);

    let nextHero: StoredImageAsset | null = heroBanner;
    let nextAbout: StoredImageAsset | null = aboutVisual;
    const newlyUploadedRefs: string[] = [];

    const oldHeroRefToClean =
      stagedHeroFile && heroBanner
        ? heroBanner.publicId || heroBanner.storagePath
        : removedHeroRef;
    const oldAboutRefToClean =
      stagedAboutFile && aboutVisual
        ? aboutVisual.publicId || aboutVisual.storagePath
        : removedAboutRef;

    try {
      if (stagedHeroFile) {
        setHeroProgress(0);
        nextHero = await uploadManagedImage({
          folder: 'siteVisuals',
          entityId: 'hero-banner',
          file: stagedHeroFile,
          onProgress: (pct) => setHeroProgress(pct),
        });
        newlyUploadedRefs.push(nextHero.publicId || nextHero.storagePath);
        setHeroProgress(null);
      }

      if (stagedAboutFile) {
        setAboutProgress(0);
        nextAbout = await uploadManagedImage({
          folder: 'siteVisuals',
          entityId: 'about-visual',
          file: stagedAboutFile,
          onProgress: (pct) => setAboutProgress(pct),
        });
        newlyUploadedRefs.push(nextAbout.publicId || nextAbout.storagePath);
        setAboutProgress(null);
      }

      const nextWebsiteImages: WebsiteImagesConfig = {
        heroBanner: nextHero,
        aboutVisual: nextAbout,
        companyLogo: siteContent.websiteImages?.companyLogo ?? null,
      };

      const updatedContent = await saveWebsiteImages(nextWebsiteImages, siteContent);

      const cleanups: Promise<void>[] = [];
      if (
        oldHeroRefToClean &&
        oldHeroRefToClean !== (nextHero?.publicId || nextHero?.storagePath)
      ) {
        cleanups.push(deleteManagedImage(oldHeroRefToClean));
      }
      if (
        oldAboutRefToClean &&
        oldAboutRefToClean !== (nextAbout?.publicId || nextAbout?.storagePath)
      ) {
        cleanups.push(deleteManagedImage(oldAboutRefToClean));
      }
      if (cleanups.length > 0) {
        await Promise.allSettled(cleanups);
      }

      onSiteContentUpdated(updatedContent);
      setStagedHeroFile(null);
      setStagedAboutFile(null);
      setRemovedHeroRef(null);
      setRemovedAboutRef(null);
      setPanelNotice('Website visuals updated on Cloudinary and synced to Firestore.');
      onNotice('Website visuals updated successfully.');
    } catch (err) {
      if (newlyUploadedRefs.length > 0) {
        await Promise.allSettled(
          newlyUploadedRefs.map((ref) => deleteManagedImage(ref))
        );
      }
      setHeroProgress(null);
      setAboutProgress(null);
      const message =
        err instanceof Error ? err.message : 'Unable to save website visuals.';
      setPanelError(message);
      onError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-5"
    >
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF6B00]">
          <ImageIcon className="h-4 w-4" />
          <span>Organization Visuals (Cloudinary)</span>
        </div>
        <h2 className="text-lg font-semibold text-white">Website Images</h2>
        <p className="text-xs text-slate-400">
          Upload or replace featured photographs on the Homepage hero and About page. Leave empty to use default technical schematics.
        </p>
      </div>

      {cloudinaryStatus && !cloudinaryStatus.configured && (
        <div
          role="alert"
          className="rounded-lg border border-amber-500/40 bg-amber-950/25 p-3 flex items-start gap-2 text-xs text-amber-100"
        >
          <AlertCircle className="h-4 w-4 text-[#FF6B00] shrink-0 mt-0.5" />
          <span>
            {cloudinaryStatus.error ||
              `Cloudinary upload service is awaiting server configuration (${cloudinaryStatus.missing.join(', ')}).`}
          </span>
        </div>
      )}

      {panelError && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/50 bg-red-950/30 p-3 flex items-start gap-2 text-xs text-red-200"
        >
          <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
          <span>{panelError}</span>
        </div>
      )}

      {panelNotice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 flex items-start gap-2 text-xs text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>{panelNotice}</span>
        </div>
      )}

      <SingleImageUploadField
        label="Homepage Hero Photograph (optional)"
        helperText="JPG, PNG, or WEBP up to 5 MB. Replaces the default homepage hero schematic when set."
        currentImage={heroBanner}
        stagedFile={stagedHeroFile}
        onSelectFile={setStagedHeroFile}
        onRemoveImage={() => {
          if (stagedHeroFile) setStagedHeroFile(null);
          if (heroBanner) {
            setRemovedHeroRef(heroBanner.publicId || heroBanner.storagePath);
            setHeroBanner(null);
          }
        }}
        uploadProgress={heroProgress}
        aspectClass="aspect-[16/9]"
        disabled={saving}
      />

      <SingleImageUploadField
        label="About Page Organization Photograph (optional)"
        helperText="JPG, PNG, or WEBP up to 5 MB. Displayed beside the Our Story section on /about."
        currentImage={aboutVisual}
        stagedFile={stagedAboutFile}
        onSelectFile={setStagedAboutFile}
        onRemoveImage={() => {
          if (stagedAboutFile) setStagedAboutFile(null);
          if (aboutVisual) {
            setRemovedAboutRef(aboutVisual.publicId || aboutVisual.storagePath);
            setAboutVisual(null);
          }
        }}
        uploadProgress={aboutProgress}
        aspectClass="aspect-[16/9]"
        disabled={saving}
      />

      <button
        type="submit"
        disabled={saving || !hasPendingChanges}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] disabled:opacity-50 cursor-pointer"
      >
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {saving ? 'Uploading & Saving Visuals...' : 'Save Website Images'}
      </button>
    </form>
  );
}
