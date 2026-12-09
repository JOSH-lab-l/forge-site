import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function resolveSafeCloudinaryApiBaseUrl(rawValue: string | undefined): string {
  const trimmed = (rawValue || '').trim();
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

export default defineConfig(() => {
  const safeCloudinaryApiBase = resolveSafeCloudinaryApiBaseUrl(
    process.env.VITE_CLOUDINARY_API_BASE_URL
  );
  // Prevent Vite from ever bundling malformed or secret Cloudinary strings into dist/
  process.env.VITE_CLOUDINARY_API_BASE_URL = safeCloudinaryApiBase;
  delete process.env.VITE_CLOUDINARY_API_SECRET;
  delete process.env.VITE_CLOUDINARY_URL;
  delete process.env.VITE_CLOUDINARY_API_KEY;

  return {
    define: {
      'import.meta.env.VITE_CLOUDINARY_API_BASE_URL': JSON.stringify(
        safeCloudinaryApiBase
      ),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
