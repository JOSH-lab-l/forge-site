import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AreaSchematicBanner } from '../components/TechSchematic';
import { ForgeProject, PageRoute } from '../types/forge';

interface ProjectDetailPageProps {
  project: ForgeProject | undefined;
  onNavigate: (route: PageRoute, param?: string) => void;
}

export function ProjectDetailPage({
  project,
  onNavigate,
}: ProjectDetailPageProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const gallery = project?.galleryImages || [];

  useEffect(() => {
    setLightboxIndex(null);
  }, [project?.id]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight' && gallery.length > 0) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % gallery.length
        );
      } else if (e.key === 'ArrowLeft' && gallery.length > 0) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + gallery.length) % gallery.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, gallery.length]);

  if (!project) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-20 text-center space-y-5">
        <h1 className="text-3xl font-bold text-white">Project Not Found</h1>
        <p className="text-sm text-slate-300">
          The requested project entry could not be located in the current catalog.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Return to Projects
        </button>
      </div>
    );
  }

  return (
    <div>
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Projects Showcase
          </button>

          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-slate-400">
            <span>{project.area}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#3B82F6]">{project.status}</span>
            {project.createdAtLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span>{project.createdAtLabel}</span>
              </>
            )}
          </div>

          <h1 className="text-[clamp(1.85rem,3.6vw,3rem)] font-bold tracking-tight text-white leading-[1.15]">
            {project.title}
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-[68ch]">
            {project.summary}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="rounded-xl border border-slate-800 bg-[#0B1221] overflow-hidden">
          {project.coverImage?.url ? (
            <div className="aspect-[16/9] max-h-[460px] w-full overflow-hidden border-b border-slate-800/80 bg-[#080F1E]">
              <img
                src={project.coverImage.url}
                alt={`${project.title} cover`}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <AreaSchematicBanner area={project.area} />
          )}

          <div className="p-7 sm:p-9 space-y-8">
            <div className="space-y-3">
              <h2 className="text-xl font-semibold text-white">Overview</h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed whitespace-pre-line">
                {project.description}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-800/80">
              <div className="rounded-xl border border-slate-800 bg-[#050A14] p-6 space-y-2.5">
                <p className="font-mono text-xs text-[#FF6B00]">
                  01 · Problem Statement
                </p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {project.problemStatement}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#050A14] p-6 space-y-2.5">
                <p className="font-mono text-xs text-[#3B82F6]">
                  02 · Practical Approach
                </p>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {project.practicalApproach}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/80 space-y-3">
              <h2 className="text-base font-semibold text-white">
                Technologies &amp; Tooling
              </h2>
              <p className="text-sm font-mono text-slate-300">
                {project.technologies.join(' · ')}
              </p>
            </div>

            {gallery.length > 0 && (
              <div className="pt-6 border-t border-slate-800/80 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Images className="h-4 w-4 text-[#3B82F6]" />
                    <h2 className="text-base font-semibold text-white">
                      Project Gallery ({gallery.length})
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">
                    Select any image to inspect full size
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {gallery.map((img, idx) => (
                    <button
                      key={img.storagePath}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="group rounded-lg border border-slate-800 bg-[#050A14] overflow-hidden hover:border-[#3B82F6] transition-colors cursor-pointer text-left"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#080F1E]">
                        <img
                          src={img.url}
                          alt={`${project.title} gallery item ${idx + 1}`}
                          className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-white">
              Want to collaborate on {project.area}?
            </h2>
            <p className="text-sm text-slate-400">
              Register your skills and interest through Join INNOVATION FORGE.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('join', project.area)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Collaborate on This Track
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Gallery Lightbox Modal */}
      {lightboxIndex !== null && gallery[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Project gallery image viewer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
        >
          <button
            type="button"
            aria-label="Close gallery viewer"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 p-2.5 rounded-lg border border-slate-700 bg-[#0B1221] text-slate-200 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {gallery.length > 1 && (
            <button
              type="button"
              aria-label="Previous image"
              onClick={() =>
                setLightboxIndex(
                  (lightboxIndex - 1 + gallery.length) % gallery.length
                )
              }
              className="absolute left-4 p-2.5 rounded-lg border border-slate-700 bg-[#0B1221] text-slate-200 hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          <div className="max-w-5xl max-h-[85vh] flex flex-col items-center gap-3">
            <img
              src={gallery[lightboxIndex].url}
              alt={`${project.title} enlarged gallery photo ${lightboxIndex + 1}`}
              className="max-h-[78vh] max-w-full rounded-lg border border-slate-800 object-contain"
            />
            <p className="text-xs font-mono text-slate-300">
              {lightboxIndex + 1} / {gallery.length} · {gallery[lightboxIndex].fileName}
            </p>
          </div>

          {gallery.length > 1 && (
            <button
              type="button"
              aria-label="Next image"
              onClick={() => setLightboxIndex((lightboxIndex + 1) % gallery.length)}
              className="absolute right-4 p-2.5 rounded-lg border border-slate-700 bg-[#0B1221] text-slate-200 hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
