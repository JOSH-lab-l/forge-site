import { ArrowRight, Compass, Cpu, FlaskConical, Layers, Terminal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AreaSchematicBanner, HeroBlueprintVisual } from '../components/TechSchematic';
import {
  DEFAULT_SITE_CONTENT,
  INNOVATION_AREAS,
  ORGANIZATION_IDENTITY,
} from '../data/forgeContent';
import { ForgeProject, PageRoute, SiteContentRecord } from '../types/forge';

interface HomePageProps {
  projects: ForgeProject[];
  siteContent?: SiteContentRecord;
  onNavigate: (route: PageRoute, param?: string) => void;
}

function AreaIcon({ id }: { id: string }) {
  if (id === 'ai') return <Cpu className="h-5 w-5 text-[#3B82F6]" />;
  if (id === 'iot') return <Layers className="h-5 w-5 text-[#3B82F6]" />;
  if (id === 'software') return <Terminal className="h-5 w-5 text-[#FF6B00]" />;
  return <FlaskConical className="h-5 w-5 text-[#FF6B00]" />;
}

export function HomePage({
  projects,
  siteContent = DEFAULT_SITE_CONTENT,
  onNavigate,
}: HomePageProps) {
  const featuredProjects = projects.slice(0, 3);
  const heroVisualUrl = siteContent.websiteImages?.heroBanner?.url || null;
  const [heroImageError, setHeroImageError] = useState(false);

  useEffect(() => {
    setHeroImageError(false);
  }, [heroVisualUrl]);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div aria-hidden="true" className="absolute inset-0 forge-grid-pattern opacity-60" />
        <div aria-hidden="true" className="absolute inset-0 forge-radial-glow" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-22 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="space-y-3">
                <h1 className="text-[clamp(2.5rem,5vw,4.35rem)] font-bold leading-[1.06] tracking-tight text-white max-w-2xl">
                  INNOVATION{' '}
                  <span className="text-[#3B82F6]">FORGE</span>
                </h1>

                <p className="text-xs sm:text-sm font-semibold tracking-[0.16em] text-[#FF6B00]">
                  {ORGANIZATION_IDENTITY.slogan}
                </p>
              </div>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-[65ch]">
                {ORGANIZATION_IDENTITY.intro}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Explore Our Work
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('join')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#3B82F6]/60 bg-[#0B1221]/80 text-white text-sm font-semibold hover:border-[#3B82F6] hover:bg-[#101A2E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                >
                  Join the Movement
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex">
              {heroVisualUrl && !heroImageError ? (
                <div className="relative w-full min-h-[280px] sm:min-h-[340px] rounded-xl border border-slate-800/90 bg-[#0B1221] overflow-hidden flex flex-col justify-end">
                  <img
                    src={heroVisualUrl}
                    alt="INNOVATION FORGE engineering lab and practical solutions"
                    onError={() => setHeroImageError(true)}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#050A14]/90 via-[#050A14]/25 to-transparent"
                  />
                  <div className="relative p-5 flex items-center justify-between gap-3 border-t border-slate-800/70 bg-[#050A14]/70 backdrop-blur-sm">
                    <span className="font-mono text-xs text-[#3B82F6]">
                      INNOVATION FORGE
                    </span>
                    <span className="text-[11px] font-semibold tracking-wider text-[#FF6B00]">
                      {ORGANIZATION_IDENTITY.slogan}
                    </span>
                  </div>
                </div>
              ) : (
                <HeroBlueprintVisual />
              )}
            </div>
          </div>

          {siteContent.communityNotice && (
            <div className="mt-10 rounded-xl border border-slate-800/90 bg-[#0B1221]/85 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                <span className="font-mono text-xs text-[#3B82F6] mr-2">
                  Community Notice ·
                </span>
                {siteContent.communityNotice}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="text-xs font-semibold text-[#FF6B00] hover:text-white whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                Member Sign In →
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Featured Innovation Areas */}
      <section className="border-b border-slate-800/80 bg-[#0B1221]/45">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#3B82F6]">
                Core Disciplines
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Where Practical Engineering Meets Inquiry
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('areas')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-[#FF6B00] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
            >
              Explore All Areas
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {INNOVATION_AREAS.map((area) => (
              <article
                key={area.id}
                className="group rounded-xl border border-slate-800/90 bg-[#0B1221] p-7 hover:border-slate-700 transition-colors flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {area.number}. {area.shortLabel}
                    </span>
                    <AreaIcon id={area.id} />
                  </div>

                  <h3 className="text-xl font-semibold text-white">
                    {area.name}
                  </h3>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    {area.overview}
                  </p>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-center justify-between gap-4">
                  <span className="text-xs text-slate-400 truncate">
                    {area.focusDomains[0]}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('areas', area.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B82F6] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Examine Track
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Projects */}
      <section className="border-b border-slate-800/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#FF6B00]">
                Project Showcase
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Engineering &amp; Research Showcase
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Every published project documents a concrete problem, engineering
                approach, and technology stack developed within INNOVATION FORGE.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 bg-[#0B1221] text-sm font-semibold text-white hover:border-[#3B82F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
            >
              View All Projects
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {featuredProjects.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-10 text-center space-y-3">
              <p className="text-base font-medium text-white">
                No projects published yet. INNOVATION FORGE is working on practical solutions. Check back soon.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredProjects.map((project) => (
                <article
                  key={project.id}
                  className="rounded-xl border border-slate-800/90 bg-[#0B1221] overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-colors"
                >
                  <div>
                    {project.coverImage?.url ? (
                      <div className="aspect-[16/9] w-full overflow-hidden border-b border-slate-800/80 bg-[#080F1E]">
                        <img
                          src={project.coverImage.url}
                          alt={project.title}
                          className="h-full w-full object-cover"
                        />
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

                      <h3 className="text-lg font-semibold text-white leading-snug">
                        {project.title}
                      </h3>

                      <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                        {project.summary}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-4 border-t border-slate-800/70 flex items-center justify-between gap-4">
                    <span className="text-xs text-slate-400 truncate">
                      {project.technologies.join(' / ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('project-detail', project.slug)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-[#FF6B00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Mission & Vision Preview */}
      <section className="bg-[#0B1221]/55">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#3B82F6]">
                <Compass className="h-4 w-4" />
                <span>Purpose &amp; Direction</span>
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white">
                Built to Empower Practical Builders
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#FF6B00] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Read Our Full Story
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-800 bg-[#050A14] p-7 space-y-3">
                <p className="font-mono text-xs text-[#FF6B00]">01 · Our Mission</p>
                <h3 className="text-xl font-semibold text-white">
                  Hands-On Skills &amp; Collaborative Systems
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {ORGANIZATION_IDENTITY.mission}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#050A14] p-7 space-y-3">
                <p className="font-mono text-xs text-[#3B82F6]">02 · Our Vision</p>
                <h3 className="text-xl font-semibold text-white">
                  Grounded Technological Leadership
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {ORGANIZATION_IDENTITY.vision}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
