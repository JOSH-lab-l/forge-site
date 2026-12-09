import { auth } from '../firebase';
import { StoredImageAsset, SupportedImageMimeType } from '../types/forge';

export const SUPPORTED_IMAGE_MIME_TYPES: SupportedImageMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB pre-compression limit
export const MAX_PROJECT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB Cloudinary limit
export const MAX_PROFILE_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB Cloudinary limit

export type StorageImageFolder =
  | 'projects/cover'
  | 'projects/gallery'
  | 'teamLeaders'
  | 'teamMembers'
  | 'siteVisuals';

interface CloudinarySignResponse {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
  publicId: string;
  fullPublicId: string;
  allowedFormats: string;
  uploadUrl: string;
}

export interface CloudinaryConfigStatus {
  configured: boolean;
  missing: string[];
  reachable: boolean;
  error?: string;
}

const SAFE_CLOUDINARY_PUBLIC_ID_PATTERN =
  /^innovation-forge\/(projects|teamLeaders|teamMembers|siteVisuals)\/[a-zA-Z0-9_/-]+$/;

export function getCloudinaryApiBaseUrl(): string {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_CLOUDINARY_API_BASE_URL as string | undefined)
      : '';
  const trimmed = (raw || '').trim();
  if (
    !trimmed ||
    /cloudinary:\/\//i.test(trimmed) ||
    /CLOUDINARY_/i.test(trimmed)
  ) {
    return '';
  }
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      parsed.username ||
      parsed.password
    ) {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

function buildApiEndpoint(path: string): string {
  const base = getCloudinaryApiBaseUrl();
  return base ? `${base}${path}` : path;
}

function inferMimeType(file: File): SupportedImageMimeType | null {
  const mime = file.type.toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'image/jpeg';
  if (mime === 'image/png') return 'image/png';
  if (mime === 'image/webp') return 'image/webp';

  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return null;
}

export function validateImageFile(file: File): { mimeType: SupportedImageMimeType } {
  const mimeType = inferMimeType(file);
  if (!mimeType || !SUPPORTED_IMAGE_MIME_TYPES.includes(mimeType)) {
    throw new Error(
      `Unsupported image format "${file.name}". Please upload JPG, JPEG, PNG, or WEBP.`
    );
  }
  if (file.size <= 0) {
    throw new Error(`Image file "${file.name}" appears to be empty.`);
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error(
      `Image "${file.name}" exceeds the 15 MB raw upload limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`
    );
  }
  return { mimeType };
}

function sanitizeFileName(rawName: string, targetMime: SupportedImageMimeType): string {
  const extMap: Record<SupportedImageMimeType, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const base = rawName
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const safeBase = base.length > 0 ? base : 'image';
  return `${safeBase}.${extMap[targetMime]}`;
}

export async function compressImageFile(
  file: File,
  options: { maxDimension: number; maxBytes: number }
): Promise<{ blob: Blob; mimeType: SupportedImageMimeType; fileName: string }> {
  const { mimeType } = validateImageFile(file);

  // Skip canvas in non-DOM test environments or when already compact
  if (
    typeof document === 'undefined' ||
    typeof Image === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    if (file.size > options.maxBytes) {
      throw new Error(
        `Image exceeds maximum allowed size of ${(options.maxBytes / (1024 * 1024)).toFixed(1)} MB.`
      );
    }
    return {
      blob: file,
      mimeType,
      fileName: sanitizeFileName(file.name, mimeType),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to decode image "${file.name}".`));
      el.src = objectUrl;
    });

    const needsResize =
      img.width > options.maxDimension || img.height > options.maxDimension;
    const needsCompress = file.size > Math.min(options.maxBytes, 1.5 * 1024 * 1024);

    if (!needsResize && !needsCompress) {
      return {
        blob: file,
        mimeType,
        fileName: sanitizeFileName(file.name, mimeType),
      };
    }

    const scale = needsResize
      ? Math.min(options.maxDimension / img.width, options.maxDimension / img.height)
      : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (file.size > options.maxBytes) {
        throw new Error('Unable to compress image in this browser.');
      }
      return {
        blob: file,
        mimeType,
        fileName: sanitizeFileName(file.name, mimeType),
      };
    }

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let compressedBlob: Blob | null = null;
    let finalMime: SupportedImageMimeType = mimeType;

    // Preserve lossless PNG transparency if already within maxBytes
    if (mimeType === 'image/png') {
      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (pngBlob && pngBlob.size <= options.maxBytes) {
        compressedBlob = pngBlob;
        finalMime = 'image/png';
      }
    }

    if (!compressedBlob) {
      const outputMime: SupportedImageMimeType =
        mimeType === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
      let quality = 0.85;
      while (quality >= 0.5) {
        compressedBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), outputMime, quality)
        );
        if (compressedBlob && compressedBlob.size <= options.maxBytes) {
          break;
        }
        quality -= 0.12;
      }
      finalMime = compressedBlob ? outputMime : mimeType;
    }

    const finalBlob = compressedBlob || file;

    if (finalBlob.size > options.maxBytes) {
      throw new Error(
        `Compressed image "${file.name}" is still ${(finalBlob.size / (1024 * 1024)).toFixed(2)} MB (limit ${(options.maxBytes / (1024 * 1024)).toFixed(1)} MB). Please choose a smaller photograph.`
      );
    }

    return {
      blob: finalBlob,
      mimeType: finalMime,
      fileName: sanitizeFileName(file.name, finalMime),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function mapStorageErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  if (lower.includes('missing environment variables') || lower.includes('not configured')) {
    return msg;
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    const targetBase = getCloudinaryApiBaseUrl() || 'same-origin (/api/*)';
    return `Unable to reach the Cloudinary upload signing server (${targetBase}). Verify the backend server is running and CORS allows this site origin.`;
  }
  return msg || 'Cloudinary image upload failed.';
}

async function getVerifiedAdminToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified administrator sign-in is required to upload or manage images.');
  }
  return user.getIdToken();
}

async function parseJsonResponseSafely<T>(resp: Response): Promise<T | null> {
  const contentType = (resp.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    return null;
  }
  try {
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}

export async function checkCloudinaryUploadConfig(): Promise<CloudinaryConfigStatus> {
  try {
    const token = await getVerifiedAdminToken();
    const resp = await fetch(buildApiEndpoint('/api/cloudinary/status'), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const parsed = await parseJsonResponseSafely<{
      configured?: boolean;
      missing?: string[];
      error?: string;
    }>(resp);

    if (parsed === null) {
      return {
        configured: false,
        missing: [],
        reachable: false,
        error:
          'Cloudinary upload backend (/api/cloudinary/status) is not active on this host. Ensure server.ts is running or configure VITE_CLOUDINARY_API_BASE_URL.',
      };
    }

    if (!resp.ok) {
      return {
        configured: false,
        missing: Array.isArray(parsed.missing) ? parsed.missing.map(String) : [],
        reachable: resp.status !== 404,
        error:
          parsed.error ||
          (resp.status === 404
            ? 'Cloudinary signing API endpoint (/api/cloudinary/status) is not reachable on this host.'
            : 'Unable to verify Cloudinary upload status.'),
      };
    }

    return {
      configured: Boolean(parsed.configured),
      missing: Array.isArray(parsed.missing) ? parsed.missing.map(String) : [],
      reachable: true,
    };
  } catch (err) {
    return {
      configured: false,
      missing: [],
      reachable: false,
      error: mapStorageErrorMessage(err),
    };
  }
}

async function requestCloudinarySignature(params: {
  idToken: string;
  folder: StorageImageFolder;
  entityId: string;
  fileName: string;
  mimeType: SupportedImageMimeType;
  sizeBytes: number;
}): Promise<CloudinarySignResponse> {
  const safeId = params.entityId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) {
    throw new Error('Invalid entity identifier for Cloudinary upload.');
  }

  const resp = await fetch(buildApiEndpoint('/api/cloudinary/sign'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.idToken}`,
    },
    body: JSON.stringify({
      folder: params.folder,
      entityId: safeId,
      fileName: params.fileName,
      mimeType: params.mimeType,
      sizeBytes: params.sizeBytes,
    }),
  });

  const payload = await parseJsonResponseSafely<
    Partial<CloudinarySignResponse> & { error?: string }
  >(resp);

  if (payload === null) {
    throw new Error(
      'Cloudinary upload signing API (/api/cloudinary/sign) returned HTML instead of JSON. Deploy/run server.ts and configure VITE_CLOUDINARY_API_BASE_URL for static hosting builds.'
    );
  }

  if (!resp.ok) {
    throw new Error(
      payload.error ||
        (resp.status === 404
          ? 'Cloudinary upload signing server (/api/cloudinary/sign) was not found. Deploy or run the backend API server and configure VITE_CLOUDINARY_API_BASE_URL.'
          : 'Unable to authorize Cloudinary upload.')
    );
  }

  if (
    !payload.signature ||
    !payload.timestamp ||
    !payload.apiKey ||
    !payload.cloudName ||
    !payload.folder ||
    !payload.publicId ||
    !payload.uploadUrl
  ) {
    throw new Error('Upload signing server returned an incomplete Cloudinary payload.');
  }

  return payload as CloudinarySignResponse;
}

function uploadBlobToCloudinary(params: {
  signed: CloudinarySignResponse;
  blob: Blob;
  fileName: string;
  mimeType: SupportedImageMimeType;
  onProgress?: (percent: number) => void;
}): Promise<StoredImageAsset> {
  return new Promise<StoredImageAsset>((resolve, reject) => {
    const formData = new FormData();
    formData.append('file', params.blob, params.fileName);
    formData.append('api_key', params.signed.apiKey);
    formData.append('timestamp', String(params.signed.timestamp));
    formData.append('signature', params.signed.signature);
    formData.append('folder', params.signed.folder);
    formData.append('public_id', params.signed.publicId);
    formData.append('allowed_formats', params.signed.allowedFormats);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', params.signed.uploadUrl, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0 && params.onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        params.onProgress(pct);
      }
    };

    xhr.onload = () => {
      let data: {
        secure_url?: string;
        public_id?: string;
        bytes?: number;
        error?: { message?: string };
      } = {};

      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        // Non-JSON response
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        reject(
          new Error(
            data?.error?.message ||
              `Cloudinary rejected upload (HTTP ${xhr.status}).`
          )
        );
        return;
      }

      if (!data.secure_url || !data.public_id) {
        reject(new Error('Cloudinary upload completed without a secure image URL.'));
        return;
      }

      if (params.onProgress) {
        params.onProgress(100);
      }

      const publicId = String(data.public_id).trim();
      resolve({
        url: String(data.secure_url).trim(),
        storagePath: publicId,
        publicId,
        provider: 'cloudinary',
        fileName: params.fileName,
        contentType: params.mimeType,
        sizeBytes:
          typeof data.bytes === 'number' && data.bytes > 0
            ? Math.round(data.bytes)
            : params.blob.size,
      });
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading image to Cloudinary.'));
    };

    xhr.onabort = () => {
      reject(new Error('Cloudinary image upload was canceled.'));
    };

    xhr.send(formData);
  });
}

export async function uploadManagedImage(params: {
  folder: StorageImageFolder;
  entityId: string;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<StoredImageAsset> {
  const idToken = await getVerifiedAdminToken();

  const isProfile =
    params.folder === 'teamLeaders' || params.folder === 'teamMembers';
  const maxDimension = isProfile ? 960 : 1600;
  const maxBytes = isProfile ? MAX_PROFILE_IMAGE_BYTES : MAX_PROJECT_IMAGE_BYTES;

  const { blob, mimeType, fileName } = await compressImageFile(params.file, {
    maxDimension,
    maxBytes,
  });

  if (params.onProgress) {
    params.onProgress(5);
  }

  const signed = await requestCloudinarySignature({
    idToken,
    folder: params.folder,
    entityId: params.entityId,
    fileName,
    mimeType,
    sizeBytes: blob.size,
  });

  if (params.onProgress) {
    params.onProgress(12);
  }

  try {
    return await uploadBlobToCloudinary({
      signed,
      blob,
      fileName,
      mimeType,
      onProgress: params.onProgress,
    });
  } catch (err) {
    throw new Error(mapStorageErrorMessage(err));
  }
}

export function extractCloudinaryPublicId(
  assetOrPath?: StoredImageAsset | string | null
): string | null {
  if (!assetOrPath) return null;
  if (typeof assetOrPath === 'string') {
    const trimmed = assetOrPath.trim();
    return SAFE_CLOUDINARY_PUBLIC_ID_PATTERN.test(trimmed) ? trimmed : null;
  }
  const candidate = (assetOrPath.publicId || assetOrPath.storagePath || '').trim();
  return SAFE_CLOUDINARY_PUBLIC_ID_PATTERN.test(candidate) ? candidate : null;
}

export async function deleteManagedImage(
  assetOrPath?: StoredImageAsset | string | null
): Promise<void> {
  const publicId = extractCloudinaryPublicId(assetOrPath);
  if (!publicId) {
    // Legacy Firebase Storage objects or external URLs are preserved safely without Cloudinary errors
    return;
  }

  try {
    const idToken = await getVerifiedAdminToken();
    const resp = await fetch(buildApiEndpoint('/api/cloudinary/delete'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ publicId }),
    });

    if (!resp.ok) {
      const errData = (await resp.json().catch(() => ({}))) as { error?: string };
      console.warn(
        'Unable to remove Cloudinary asset:',
        publicId,
        errData.error || resp.status
      );
    }
  } catch (err) {
    console.warn('Unable to remove Cloudinary asset:', publicId, err);
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
