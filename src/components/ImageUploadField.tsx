import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import {
  formatBytes,
  validateImageFile,
} from '../services/storageService';
import { StoredImageAsset } from '../types/forge';

interface SingleImageUploadFieldProps {
  label: string;
  helperText?: string;
  currentImage: StoredImageAsset | null;
  stagedFile: File | null;
  onSelectFile: (file: File | null) => void;
  onRemoveImage: () => void;
  uploadProgress: number | null;
  aspectClass?: string;
  disabled?: boolean;
}

export function SingleImageUploadField({
  label,
  helperText = 'JPEG, PNG, or WEBP. Automatically optimized before upload.',
  currentImage,
  stagedFile,
  onSelectFile,
  onRemoveImage,
  uploadProgress,
  aspectClass = 'aspect-[16/9]',
  disabled = false,
}: SingleImageUploadFieldProps) {
  const inputId = useId();
  const [localError, setLocalError] = useState<string | null>(null);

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

  const previewUrl = stagedPreviewUrl || currentImage?.url || null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    e.target.value = '';
    setLocalError(null);
    if (!file) return;
    try {
      validateImageFile(file);
      onSelectFile(file);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Invalid image file.');
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-slate-200"
        >
          {label}
        </label>
        {stagedFile ? (
          <span className="font-mono text-[11px] text-[#FF6B00]">
            Pending upload · {formatBytes(stagedFile.size)}
          </span>
        ) : currentImage ? (
          <span className="font-mono text-[11px] text-emerald-400">
            {currentImage.provider === 'firebase' ? 'Legacy Storage' : 'Cloudinary'} ·{' '}
            {formatBytes(currentImage.sizeBytes)}
          </span>
        ) : null}
      </div>

      {previewUrl ? (
        <div className="rounded-xl border border-slate-700 bg-[#050A14] overflow-hidden">
          <div className={`relative w-full ${aspectClass} bg-[#080F1E]`}>
            <img
              src={previewUrl}
              alt={`${label} preview`}
              className="h-full w-full object-cover"
            />
            {uploadProgress !== null && (
              <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-2 p-4">
                <Loader2 className="h-5 w-5 text-[#FF6B00] animate-spin" />
                <p className="text-xs font-semibold text-white">
                  Uploading to Cloudinary... {uploadProgress}%
                </p>
                <div className="w-48 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#FF6B00] transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
          <div className="px-3.5 py-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-400 truncate max-w-[240px]">
              {stagedFile ? stagedFile.name : currentImage?.fileName}
            </span>
            <div className="flex items-center gap-2">
              <label
                htmlFor={inputId}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#0B1221] text-xs font-semibold text-white hover:border-[#3B82F6] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Replace Image
              </label>
              <button
                type="button"
                disabled={disabled || uploadProgress !== null}
                onClick={() => {
                  setLocalError(null);
                  onRemoveImage();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/40 bg-[#0B1221] text-xs font-semibold text-red-300 hover:border-red-400 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Image
              </button>
            </div>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-[#050A14] px-4 py-6 text-center hover:border-[#3B82F6] transition-colors cursor-pointer"
        >
          <ImagePlus className="h-6 w-6 text-[#3B82F6]" />
          <span className="text-xs font-semibold text-white">
            Upload Image
          </span>
          <span className="text-[11px] text-slate-400">{helperText}</span>
        </label>
      )}

      <input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        disabled={disabled || uploadProgress !== null}
        onChange={handleFileChange}
        className="sr-only"
      />

      {localError && <p className="text-xs text-red-400">{localError}</p>}
    </div>
  );
}

export interface StagedGalleryFile {
  id: string;
  file: File;
  previewUrl: string;
}

interface GalleryImageUploadFieldProps {
  currentImages: StoredImageAsset[];
  stagedFiles: StagedGalleryFile[];
  onAddFiles: (files: File[]) => void;
  onRemoveExisting: (storagePath: string) => void;
  onRemoveStaged: (id: string) => void;
  uploadProgressMap: Record<string, number>;
  maxImages?: number;
  disabled?: boolean;
}

export function GalleryImageUploadField({
  currentImages,
  stagedFiles,
  onAddFiles,
  onRemoveExisting,
  onRemoveStaged,
  uploadProgressMap,
  maxImages = 10,
  disabled = false,
}: GalleryImageUploadFieldProps) {
  const inputId = useId();
  const [localError, setLocalError] = useState<string | null>(null);
  const totalCount = currentImages.length + stagedFiles.length;

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    setLocalError(null);
    if (fileList.length === 0) return;

    const remaining = maxImages - totalCount;
    if (remaining <= 0) {
      setLocalError(`Maximum of ${maxImages} gallery photographs reached.`);
      return;
    }

    const accepted: File[] = [];
    for (const f of fileList.slice(0, remaining)) {
      try {
        validateImageFile(f);
        accepted.push(f);
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : 'Invalid gallery image.');
      }
    }
    if (accepted.length > 0) {
      onAddFiles(accepted);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-slate-200"
        >
          Project Gallery Images ({totalCount}/{maxImages})
        </label>
        {totalCount < maxImages && (
          <label
            htmlFor={inputId}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-[#3B82F6] cursor-pointer"
          >
            <ImagePlus className="h-3.5 w-3.5 text-[#3B82F6]" />
            Add Gallery Photos
          </label>
        )}
      </div>

      <input
        id={inputId}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        disabled={disabled}
        onChange={handleFilesChange}
        className="sr-only"
      />

      {totalCount === 0 ? (
        <p className="text-xs text-slate-500">
          Optional: attach multiple photographs showing hardware, UI, research prototypes, or field validation.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {currentImages.map((img) => {
            const keyId = img.publicId || img.storagePath;
            return (
              <div
                key={keyId}
                className="rounded-lg border border-slate-800 bg-[#050A14] overflow-hidden"
              >
                <div className="aspect-[4/3] bg-[#080F1E]">
                  <img
                    src={img.url}
                    alt={img.fileName}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-emerald-400 font-mono truncate">
                    {formatBytes(img.sizeBytes)}
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onRemoveExisting(img.storagePath)}
                    aria-label={`Remove ${img.fileName}`}
                    className="text-slate-400 hover:text-red-400 p-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {stagedFiles.map((item) => {
            const pct = uploadProgressMap[item.id];
            return (
              <div
                key={item.id}
                className="rounded-lg border border-[#FF6B00]/40 bg-[#050A14] overflow-hidden"
              >
                <div className="relative aspect-[4/3] bg-[#080F1E]">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-full w-full object-cover"
                  />
                  {pct !== undefined && (
                    <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center p-2">
                      <span className="text-[11px] font-semibold text-white">
                        {pct}%
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-2 flex items-center justify-between gap-1 text-[11px]">
                  <span className="text-[#FF6B00] font-mono truncate">
                    Pending · {formatBytes(item.file.size)}
                  </span>
                  <button
                    type="button"
                    disabled={disabled || pct !== undefined}
                    onClick={() => onRemoveStaged(item.id)}
                    aria-label={`Remove staged ${item.file.name}`}
                    className="text-slate-400 hover:text-red-400 p-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {localError && <p className="text-xs text-red-400">{localError}</p>}
    </div>
  );
}
