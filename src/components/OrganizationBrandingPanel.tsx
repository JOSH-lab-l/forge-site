import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { OFFICIAL_LOGO_PATH } from '../firebase';
import { saveCompanyLogo } from '../services/forgeService';
import {
  checkCloudinaryUploadConfig,
  CloudinaryConfigStatus,
  deleteManagedImage,
  formatBytes,
  uploadManagedImage,
  validateImageFile,
} from '../services/storageService';
import { SiteContentRecord, StoredImageAsset } from '../types/forge';

interface OrganizationBrandingPanelProps {
  siteContent: SiteContentRecord;
  onSiteContentUpdated: (next: SiteContentRecord) => void;
  onError: (msg: string | null) => void;
  onNotice: (msg: string | null) => void;
}

export function OrganizationBrandingPanel({
  siteContent,
  onSiteContentUpdated,
  onError,
  onNotice,
}: OrganizationBrandingPanelProps) {
  const { user, authReady, isAdmin } = useAuth();

  const currentLogo: StoredImageAsset | null =
    siteContent.websiteImages?.companyLogo ?? null;

  const [stagedFile, setStagedFile] = useState<File | null>(null);
  const [restoreDefaultRequested, setRestoreDefaultRequested] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [panelNotice, setPanelNotice] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [cloudinaryStatus, setCloudinaryStatus] =
    useState<CloudinaryConfigStatus | null>(null);

  const stagedPreviewUrl = useMemo(() => {
    if (!stagedFile) return null;
    return URL.createObjectURL(stagedFile);
  }, [stagedFile]);

  useEffect(() => {
    return () => {
      if (stagedPreviewUrl) {
        URL.revokeObjectURL(stagedPreviewUrl);
      }
    };
  }, [stagedPreviewUrl]);

  useEffect(() => {
    setStagedFile(null);
    setRestoreDefaultRequested(false);
    setFileError(null);
  }, [siteContent.websiteImages?.companyLogo?.url]);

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

  const activeLogoSrc = currentLogo?.url || OFFICIAL_LOGO_PATH;
  const previewSrc = stagedPreviewUrl
    ? stagedPreviewUrl
    : restoreDefaultRequested
      ? OFFICIAL_LOGO_PATH
      : activeLogoSrc;

  const hasPendingChange = stagedFile !== null || restoreDefaultRequested;

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    e.target.value = '';
    setFileError(null);
    setPanelError(null);
    setPanelNotice(null);
    if (!file) return;

    try {
      validateImageFile(file);
      setStagedFile(file);
      setRestoreDefaultRequested(false);
    } catch (err) {
      setFileError(
        err instanceof Error ? err.message : 'Please select a valid image file.'
      );
    }
  };

  const handleDiscardDraft = () => {
    setStagedFile(null);
    setRestoreDefaultRequested(false);
    setFileError(null);
    setPanelError(null);
  };

  const handleSaveLogo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authReady || !isAdmin || !user || !hasPendingChange) return;

    setSaving(true);
    setPanelError(null);
    setPanelNotice(null);
    setFileError(null);
    onError(null);
    onNotice(null);

    const oldAssetRef =
      currentLogo?.publicId || currentLogo?.storagePath || null;
    let newlyUploadedAsset: StoredImageAsset | null = null;

    try {
      let targetLogo: StoredImageAsset | null = currentLogo;

      if (stagedFile) {
        setUploadProgress(0);
        newlyUploadedAsset = await uploadManagedImage({
          folder: 'siteVisuals',
          entityId: 'company-logo',
          file: stagedFile,
          onProgress: (pct) => setUploadProgress(pct),
        });
        targetLogo = newlyUploadedAsset;
        setUploadProgress(null);
      } else if (restoreDefaultRequested) {
        targetLogo = null;
      }

      const updatedContent = await saveCompanyLogo(targetLogo, siteContent);

      const nextAssetRef =
        targetLogo?.publicId || targetLogo?.storagePath || null;
      if (oldAssetRef && oldAssetRef !== nextAssetRef) {
        await deleteManagedImage(oldAssetRef);
      }

      onSiteContentUpdated(updatedContent);
      setStagedFile(null);
      setRestoreDefaultRequested(false);
      const msg = targetLogo
        ? 'Official company logo uploaded and updated sitewide across navigation and footer.'
        : 'Restored the default official INNOVATION FORGE emblem sitewide.';
      setPanelNotice(msg);
      onNotice(msg);
    } catch (err) {
      if (newlyUploadedAsset) {
        await deleteManagedImage(
          newlyUploadedAsset.publicId || newlyUploadedAsset.storagePath
        );
      }
      setUploadProgress(null);
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to update the company logo. Please try again.';
      setPanelError(message);
      onError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Logo Management Controls */}
      <form
        onSubmit={handleSaveLogo}
        className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0B1221] p-6 sm:p-7 space-y-6"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF6B00]">
            <Sparkles className="h-4 w-4" />
            <span>Organization Identity</span>
          </div>
          <h2 className="text-lg font-semibold text-white">
            Organization Branding &amp; Logo Management
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Upload, preview, and replace the official INNOVATION FORGE logo shown
            in the header navigation bar and footer across desktop and mobile.
            Supports JPG, JPEG, PNG (with transparency), and WebP up to 5 MB.
          </p>
        </div>

        {cloudinaryStatus && !cloudinaryStatus.configured && (
          <div
            role="alert"
            className="rounded-lg border border-amber-500/40 bg-amber-950/25 p-3.5 flex items-start gap-2.5 text-xs text-amber-100"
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
            className="rounded-lg border border-red-500/50 bg-red-950/30 p-3.5 flex items-start gap-2.5 text-xs text-red-200"
          >
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            <span>{panelError}</span>
          </div>
        )}

        {panelNotice && (
          <div
            role="status"
            className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-3.5 flex items-start gap-2.5 text-xs text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{panelNotice}</span>
          </div>
        )}

        {/* Current Active Logo Preview */}
        <div className="rounded-xl border border-slate-800 bg-[#050A14] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white">
              Current Active Logo
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {currentLogo
                ? `Custom Upload · ${formatBytes(currentLogo.sizeBytes)}`
                : 'Default Official Emblem'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="h-20 min-w-[140px] max-w-[240px] rounded-lg border border-slate-800 bg-[#080F1E] px-4 py-2.5 flex items-center justify-center overflow-hidden">
              <img
                src={activeLogoSrc}
                alt="Current INNOVATION FORGE logo"
                className="max-h-full max-w-full w-auto object-contain"
              />
            </div>
            <div className="space-y-1 text-xs text-slate-400 min-w-0">
              <p className="text-slate-200 font-medium truncate">
                {currentLogo?.fileName || 'Official INNOVATION FORGE Emblem'}
              </p>
              <p className="text-[11px] text-slate-400">
                Displayed in the top navigation bar, mobile drawer, and site footer.
              </p>
            </div>
          </div>
        </div>

        {/* Upload / Replace Controls */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="org-logo-upload"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#3B82F6]/60 bg-[#050A14] text-xs font-semibold text-white hover:border-[#3B82F6] hover:bg-[#101A2E] transition-colors cursor-pointer"
            >
              <Upload className="h-4 w-4 text-[#3B82F6]" />
              <span>{currentLogo || stagedFile ? 'Replace Logo' : 'Upload New Logo'}</span>
            </label>

            {currentLogo && !restoreDefaultRequested && (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setStagedFile(null);
                  setRestoreDefaultRequested(true);
                  setFileError(null);
                  setPanelError(null);
                  setPanelNotice(null);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-slate-300 hover:text-white hover:border-slate-500 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Default Logo</span>
              </button>
            )}

            {hasPendingChange && (
              <button
                type="button"
                disabled={saving}
                onClick={handleDiscardDraft}
                className="px-3.5 py-2.5 rounded-lg border border-slate-800 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel Selection
              </button>
            )}
          </div>

          <input
            id="org-logo-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            disabled={saving}
            onChange={handleSelectFile}
            className="sr-only"
          />

          {fileError && <p className="text-xs text-red-400">{fileError}</p>}

          {uploadProgress !== null && (
            <div className="rounded-lg border border-slate-800 bg-[#050A14] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs text-white">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Loader2 className="h-3.5 w-3.5 text-[#FF6B00] animate-spin" />
                  Uploading logo securely...
                </span>
                <span className="font-mono text-[#FF6B00]">{uploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#FF6B00] transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving || !hasPendingChange}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{saving ? 'Saving Logo...' : 'Save Changes'}</span>
          </button>

          {stagedFile && (
            <span className="text-xs font-mono text-[#FF6B00]">
              Ready to save: {stagedFile.name} ({formatBytes(stagedFile.size)})
            </span>
          )}
          {restoreDefaultRequested && (
            <span className="text-xs font-mono text-amber-300">
              Pending save: Restore default official emblem
            </span>
          )}
        </div>
      </form>

      {/* Live Placement Preview */}
      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 sm:p-7 space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#3B82F6]">
              {hasPendingChange ? 'Staged Logo Preview' : 'Live Placement Preview'}
            </p>
            <h3 className="text-base font-semibold text-white">
              Header &amp; Footer Appearance
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Verify legibility and aspect ratio on the dark INNOVATION FORGE
              surfaces before saving.
            </p>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-[#050A14] p-4 space-y-2.5">
              <p className="text-[11px] font-mono text-slate-400">
                Header Navigation Preview
              </p>
              <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 pb-3">
                <img
                  src={previewSrc}
                  alt="Navbar logo preview"
                  className="h-9 w-auto max-w-[160px] object-contain rounded-[4px]"
                />
                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <span>Home</span>
                  <span>Projects</span>
                  <span>Contact</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#050A14] p-4 space-y-2.5">
              <p className="text-[11px] font-mono text-slate-400">
                Footer Brand Preview
              </p>
              <div className="space-y-2">
                <img
                  src={previewSrc}
                  alt="Footer logo preview"
                  className="h-10 w-auto max-w-[180px] object-contain rounded-[4px]"
                />
                <p className="text-[11px] font-semibold tracking-wider text-[#FF6B00]">
                  BUILDING PRACTICAL SOLUTIONS.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
