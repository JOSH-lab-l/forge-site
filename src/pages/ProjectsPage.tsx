import { AlertCircle, ArrowRight, FolderKanban, Images, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ProjectEditorModal } from '../components/ProjectEditorModal';
import { AreaSchematicBanner } from '../components/TechSchematic';
import { useAuth } from '../context/AuthContext';
import {
  ForgeProject,
  InnovationAreaName,
  PageRoute,
} from '../types/forge';

interface ProjectsPageProps {
  projects: ForgeProject[];
  loading: boolean;
  loadError: string | null;
  initialAreaFilter?: InnovationAreaName | 'All';
  onNavigate: (route: PageRoute, param?: string) => void;
  onProjectCreated: (project: ForgeProject) => void;
}

const AREA_FILTERS: (InnovationAreaName | 'All')[] = [
  'All',
  'Artificial Intelligence',
  'Internet of Things',
  'Software Engineering',
  'Research and Innovation',
];

export function ProjectsPage({
  projects,
  loading,
  loadError,
  initialAreaFilter = 'All',
  onNavigate,
  onProjectCreated,
}: ProjectsPageProps) {
  const { user, authReady, isAdmin } = useAuth();
  const [selectedArea, setSelectedArea] = useState<InnovationAreaName | 'All'>(
    initialAreaFilter
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const areaMatch = selectedArea === 'All' || p.area === selectedArea;
      const queryMatch =
        q.length === 0 ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q));
      return areaMatch && queryMatch;
    });
  }, [projects, selectedArea, searchQuery]);

  const handleOpenAddModal = () => {
    if (!authReady || !isAdmin || !user) {
      return;
    }
    setIsModalOpen(true);
  };

  return (
    <div>
      {/* Header */}
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4 max-w-3xl">
              <p className="text-xs font-semibold tracking-wider text-[#FF6B00]">
                Projects Showcase
              </p>
              <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold tracking-tight text-white leading-[1.12]">
                Engineering &amp; Research Portfolio
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                Explore initiatives created and published across Artificial
                Intelligence, Internet of Things, Software Engineering, and
                Applied Research.
              </p>
            </div>

            {authReady && isAdmin && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
              >
                <Plus className="h-4 w-4" />
                Add New Project
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="border-b border-slate-800/80 bg-[#050A14]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter projects by innovation area"
            className="flex flex-wrap items-center gap-1.5"
          >
            {AREA_FILTERS.map((area) => {
              const active = selectedArea === area;
              return (
                <button
                  key={area}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedArea(area)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#0B1221] text-slate-300 border border-slate-800 hover:text-white hover:border-slate-700'
                  }`}
                >
                  {area}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects or stack..."
              aria-label="Search projects"
              className="w-full rounded-lg border border-slate-800 bg-[#0B1221] pl-9 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Project Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        {loadError && (
          <div className="mb-8 rounded-xl border border-amber-500/40 bg-amber-950/25 p-4 flex items-start gap-3 text-sm text-amber-200">
            <AlertCircle className="h-5 w-5 text-[#FF6B00] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Live project sync notice</p>
              <p className="text-amber-100/80 mt-0.5">{loadError}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-96 rounded-xl border border-slate-800 bg-[#0B1221] animate-pulse"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-12 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-xl border border-slate-800 bg-[#050A14] flex items-center justify-center">
              <FolderKanban className="h-6 w-6 text-[#3B82F6]" />
            </div>
            <h2 className="text-xl font-semibold text-white">
              No projects published yet. INNOVATION FORGE is working on practical solutions. Check back soon.
            </h2>
            <p className="text-sm text-slate-400 max-w-lg mx-auto">
              Verified initiatives appear here as soon as they are published by
              INNOVATION FORGE administrators.
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-12 text-center space-y-4">
            <h2 className="text-xl font-semibold text-white">
              No projects match your current filter
            </h2>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Reset the category filter or search query to browse all published
              projects.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedArea('All');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg border border-slate-700 bg-[#050A14] text-sm font-medium text-white hover:border-[#3B82F6] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="rounded-xl border border-slate-800/90 bg-[#0B1221] overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-colors"
              >
                <div>
                  {project.coverImage?.url ? (
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-slate-800/80 bg-[#080F1E]">
                      <img
                        src={project.coverImage.url}
                        alt={project.title}
                        className="h-full w-full object-cover"
                      />
                      {project.galleryImages.length > 0 && (
                        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/75 border border-slate-700 px-2 py-0.5 text-[11px] font-mono text-slate-200">
                          <Images className="h-3 w-3 text-[#3B82F6]" />
                          +{project.galleryImages.length}
                        </span>
                      )}
                    </div>
                  ) : (
                    <AreaSchematicBanner area={project.area} />
                  )}

                  <div className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span>{project.area}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#3B82F6]">{project.status}</span>
                    </div>

                    <h2 className="text-lg font-semibold text-white leading-snug">
                      {project.title}
                    </h2>

                    <p className="text-sm text-slate-300 leading-relaxed">
                      {project.summary}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-4 border-t border-slate-800/80 space-y-3">
                  <p className="text-xs font-mono text-slate-400 truncate">
                    {project.technologies.join(' · ')}
                  </p>

                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs text-slate-500">
                      {project.createdAtLabel || 'Published Project'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('project-detail', project.slug)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#FF6B00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Open Project Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Admin-only Project Editor Modal */}
      <ProjectEditorModal
        open={isModalOpen}
        editingProject={null}
        onClose={() => setIsModalOpen(false)}
        onSaved={(saved) => onProjectCreated(saved)}
      />
    </div>
  );
}
