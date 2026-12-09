import { AlertCircle, Loader2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  createFirestoreProject,
  generateSafeId,
  NewProjectInput,
  updateFirestoreProject,
  validateNewProjectInput,
} from '../services/forgeService';
import { deleteManagedImage, uploadManagedImage } from '../services/storageService';
import {
  ForgeProject,
  InnovationAreaName,
  PROJECT_STATUS_OPTIONS,
  ProjectStatus,
  StoredImageAsset,
} from '../types/forge';
import {
  GalleryImageUploadField,
  SingleImageUploadField,
  StagedGalleryFile,
} from './ImageUploadField';

interface ProjectEditorModalProps {
  open: boolean;
  editingProject: ForgeProject | null;
  onClose: () => void;
  onSaved: (project: ForgeProject, isEdit: boolean) => void | Promise<void>;
}

const AREA_OPTIONS: InnovationAreaName[] = [
  'Artificial Intelligence',
  'Internet of Things',
  'Software Engineering',
  'Research and Innovation',
];

const INITIAL_FORM: NewProjectInput = {
  title: '',
  area: 'Artificial Intelligence',
  status: 'Proposed',
  summary: '',
  description: '',
  problemStatement: '',
  practicalApproach: '',
  technologiesText: '',
  coverImage: null,
  galleryImages: [],
  isPublished: true,
};

export function ProjectEditorModal({
  open,
  editingProject,
  onClose,
  onSaved,
}: ProjectEditorModalProps) {
  const { user, authReady, isAdmin } = useAuth();

  const [targetId, setTargetId] = useState<string>('');
  const [formData, setFormData] = useState<NewProjectInput>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [stagedCoverFile, setStagedCoverFile] = useState<File | null>(null);
  const [coverProgress, setCoverProgress] = useState<number | null>(null);

  const [stagedGalleryFiles, setStagedGalleryFiles] = useState<StagedGalleryFile[]>([]);
  const [galleryProgressMap, setGalleryProgressMap] = useState<Record<string, number>>({});

  const [removedStoragePaths, setRemovedStoragePaths] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;

    if (editingProject) {
      setTargetId(editingProject.id);
      setFormData({
        title: editingProject.title,
        area: editingProject.area,
        status: editingProject.status,
        summary: editingProject.summary,
        description: editingProject.description,
        problemStatement: editingProject.problemStatement,
        practicalApproach: editingProject.practicalApproach,
        technologiesText: editingProject.technologies.join(', '),
        coverImage: editingProject.coverImage || null,
        galleryImages: editingProject.galleryImages || [],
        isPublished: editingProject.isPublished,
      });
    } else {
      setTargetId(generateSafeId('proj'));
      setFormData(INITIAL_FORM);
    }

    setStagedCoverFile(null);
    setCoverProgress(null);
    setStagedGalleryFiles((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
    setGalleryProgressMap({});
    setRemovedStoragePaths([]);
    setFormErrors({});
    setSubmitError(null);
  }, [open, editingProject]);

  useEffect(() => {
    return () => {
      stagedGalleryFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [stagedGalleryFiles]);

  if (!open || !authReady || !isAdmin || !user) {
    return null;
  }

  const statusOptions: ProjectStatus[] = PROJECT_STATUS_OPTIONS.includes(formData.status)
    ? PROJECT_STATUS_OPTIONS
    : [formData.status, ...PROJECT_STATUS_OPTIONS];

  const handleSelectCoverFile = (file: File | null) => {
    setStagedCoverFile(file);
  };

  const handleRemoveCoverImage = () => {
    if (stagedCoverFile) {
      setStagedCoverFile(null);
    }
    if (formData.coverImage) {
      const path = formData.coverImage.storagePath;
      setRemovedStoragePaths((prev) =>
        prev.includes(path) ? prev : [...prev, path]
      );
      setFormData((prev) => ({ ...prev, coverImage: null }));
    }
  };

  const handleAddGalleryFiles = (files: File[]) => {
    const newEntries: StagedGalleryFile[] = files.map((file) => ({
      id: generateSafeId('gal'),
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setStagedGalleryFiles((prev) => [...prev, ...newEntries].slice(0, 10));
  };

  const handleRemoveExistingGallery = (storagePath: string) => {
    setRemovedStoragePaths((prev) =>
      prev.includes(storagePath) ? prev : [...prev, storagePath]
    );
    setFormData((prev) => ({
      ...prev,
      galleryImages: prev.galleryImages.filter(
        (img) => img.storagePath !== storagePath
      ),
    }));
  };

  const handleRemoveStagedGallery = (id: string) => {
    setStagedGalleryFiles((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authReady || !isAdmin || !user) {
      setSubmitError('Unauthorized: Verified administrator permissions are required.');
      return;
    }

    const errors = validateNewProjectInput(formData);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const entityId = editingProject ? editingProject.id : targetId || generateSafeId('proj');
    let finalCover: StoredImageAsset | null = formData.coverImage;
    const uploadedPathsDuringSubmit: string[] = [];
    const oldCoverToReplace =
      stagedCoverFile && formData.coverImage
        ? formData.coverImage.storagePath
        : null;

    try {
      if (stagedCoverFile) {
        setCoverProgress(0);
        finalCover = await uploadManagedImage({
          folder: 'projects/cover',
          entityId,
          file: stagedCoverFile,
          onProgress: (pct) => setCoverProgress(pct),
        });
        uploadedPathsDuringSubmit.push(finalCover.storagePath);
        setCoverProgress(null);
      }

      const uploadedGallery: StoredImageAsset[] = [];
      for (const staged of stagedGalleryFiles) {
        setGalleryProgressMap((prev) => ({ ...prev, [staged.id]: 0 }));
        const asset = await uploadManagedImage({
          folder: 'projects/gallery',
          entityId,
          file: staged.file,
          onProgress: (pct) =>
            setGalleryProgressMap((prev) => ({ ...prev, [staged.id]: pct })),
        });
        uploadedGallery.push(asset);
        uploadedPathsDuringSubmit.push(asset.storagePath);
      }

      const payload: NewProjectInput = {
        ...formData,
        coverImage: finalCover,
        galleryImages: [...formData.galleryImages, ...uploadedGallery].slice(0, 10),
      };

      const saved = editingProject
        ? await updateFirestoreProject(editingProject.id, payload)
        : await createFirestoreProject(payload, entityId);

      // Clean up superseded Storage files only after Firestore write succeeds
      const pathsToDelete = [...removedStoragePaths];
      if (oldCoverToReplace && !pathsToDelete.includes(oldCoverToReplace)) {
        pathsToDelete.push(oldCoverToReplace);
      }
      if (pathsToDelete.length > 0) {
        await Promise.allSettled(pathsToDelete.map((p) => deleteManagedImage(p)));
      }

      stagedGalleryFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      setStagedGalleryFiles([]);
      setStagedCoverFile(null);
      setGalleryProgressMap({});

      await onSaved(saved, Boolean(editingProject));
      onClose();
    } catch (err) {
      // Avoid leaving orphan uploaded images if Firestore save failed after Storage upload
      if (uploadedPathsDuringSubmit.length > 0) {
        await Promise.allSettled(
          uploadedPathsDuringSubmit.map((p) => deleteManagedImage(p))
        );
      }
      setCoverProgress(null);
      setGalleryProgressMap({});
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to save project. Verify administrator permissions and Cloudinary configuration.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-editor-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl rounded-xl border border-slate-700 bg-[#0B1221] p-6 sm:p-8 my-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <h2
              id="project-editor-modal-title"
              className="text-xl font-bold text-white"
            >
              {editingProject ? 'Edit Project Entry' : 'Add New Project'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Upload cover and gallery visuals and publish project details.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            aria-label="Close modal"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/50 bg-red-950/30 p-3.5 flex items-start gap-2.5 text-xs text-red-200"
            >
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Project Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="e.g., Campus Microgrid Telemetry Platform"
              className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
            {formErrors.title && (
              <p className="mt-1 text-xs text-red-400">{formErrors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Category / Innovation Area
              </label>
              <select
                value={formData.area}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    area: e.target.value as InnovationAreaName,
                  }))
                }
                className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {AREA_OPTIONS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Project Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    status: e.target.value as ProjectStatus,
                  }))
                }
                className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Short Summary (shown on project cards)
            </label>
            <input
              type="text"
              value={formData.summary}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, summary: e.target.value }))
              }
              placeholder="Concise 1–2 sentence overview..."
              className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
            {formErrors.summary && (
              <p className="mt-1 text-xs text-red-400">{formErrors.summary}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Project Description
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Detailed description of project scope, deliverables, and impact..."
              className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
            {formErrors.description && (
              <p className="mt-1 text-xs text-red-400">{formErrors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Problem Statement
              </label>
              <textarea
                rows={2}
                value={formData.problemStatement}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    problemStatement: e.target.value,
                  }))
                }
                placeholder="What concrete challenge does this project address?"
                className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
              />
              {formErrors.problemStatement && (
                <p className="mt-1 text-xs text-red-400">
                  {formErrors.problemStatement}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Practical Approach
              </label>
              <textarea
                rows={2}
                value={formData.practicalApproach}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    practicalApproach: e.target.value,
                  }))
                }
                placeholder="How does the team engineer, test, and deploy it?"
                className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
              />
              {formErrors.practicalApproach && (
                <p className="mt-1 text-xs text-red-400">
                  {formErrors.practicalApproach}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Technologies Used (comma-separated)
            </label>
            <input
              type="text"
              value={formData.technologiesText}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  technologiesText: e.target.value,
                }))
              }
              placeholder="e.g., TypeScript, React, Firebase, ESP32"
              className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
            {formErrors.technologiesText && (
              <p className="mt-1 text-xs text-red-400">
                {formErrors.technologiesText}
              </p>
            )}
          </div>

          {/* Real Image Upload Controls */}
          <div className="pt-2 border-t border-slate-800 space-y-5">
            <SingleImageUploadField
              label="Cover Photograph"
              helperText="JPEG, PNG, or WEBP up to 5 MB after compression. Displayed on project cards and header."
              currentImage={formData.coverImage}
              stagedFile={stagedCoverFile}
              onSelectFile={handleSelectCoverFile}
              onRemoveImage={handleRemoveCoverImage}
              uploadProgress={coverProgress}
              disabled={submitting}
            />

            <GalleryImageUploadField
              currentImages={formData.galleryImages}
              stagedFiles={stagedGalleryFiles}
              onAddFiles={handleAddGalleryFiles}
              onRemoveExisting={handleRemoveExistingGallery}
              onRemoveStaged={handleRemoveStagedGallery}
              uploadProgressMap={galleryProgressMap}
              maxImages={10}
              disabled={submitting}
            />
          </div>

          <div className="pt-1">
            <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isPublished}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    isPublished: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-700 bg-[#050A14]"
              />
              Publish publicly on INNOVATION FORGE Projects showcase (uncheck to save as draft)
            </label>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {submitting
                ? 'Uploading & Saving...'
                : editingProject
                  ? 'Save Changes'
                  : formData.isPublished
                    ? 'Publish Project'
                    : 'Save as Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
