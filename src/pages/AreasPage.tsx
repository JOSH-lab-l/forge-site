import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { AreaSchematicBanner } from '../components/TechSchematic';
import { INNOVATION_AREAS } from '../data/forgeContent';
import { InnovationAreaName, PageRoute } from '../types/forge';

interface AreasPageProps {
  selectedAreaId?: string;
  onNavigate: (route: PageRoute, param?: string) => void;
  onFilterProjectsByArea: (area: InnovationAreaName) => void;
}

export function AreasPage({
  selectedAreaId,
  onNavigate,
  onFilterProjectsByArea,
}: AreasPageProps) {
  return (
    <div>
      {/* Header */}
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="text-xs font-semibold tracking-wider text-[#3B82F6] mb-3">
            Innovation Areas
          </p>
          <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold tracking-tight text-white max-w-3xl leading-[1.12]">
            Four Engineering Disciplines Focused on Practical Problem-Solving
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-[68ch]">
            Rather than treating technologies as isolated silos, INNOVATION FORGE
            organizes its work around four interconnected tracks that take concepts
            from foundational inquiry to deployable solutions.
          </p>
        </div>
      </section>

      {/* Dedicated Area Sections */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        {INNOVATION_AREAS.map((area) => {
          const isHighlighted = selectedAreaId === area.id;
          return (
            <article
              key={area.id}
              id={`area-${area.id}`}
              className={`rounded-xl border bg-[#0B1221] overflow-hidden transition-colors ${
                isHighlighted ? 'border-[#3B82F6]' : 'border-slate-800/90'
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#080F1E] flex flex-col justify-between">
                  <AreaSchematicBanner area={area.name} />
                  <div className="p-6 space-y-4">
                    <p className="font-mono text-xs text-slate-400">
                      Core Focus Domains
                    </p>
                    <ul className="space-y-2.5">
                      {area.focusDomains.map((domain) => (
                        <li
                          key={domain}
                          className="flex items-start gap-2.5 text-sm text-slate-200"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#3B82F6] shrink-0 mt-0.5" />
                          <span>{domain}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 text-xs font-mono text-[#FF6B00] tabular-nums">
                      <span>{area.number}.</span>
                      <span>{area.shortLabel}</span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-bold text-white">
                      {area.name}
                    </h2>

                    <p className="text-base font-medium text-slate-200">
                      {area.tagline}
                    </p>

                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                      {area.overview}
                    </p>

                    <div className="pt-2 space-y-2">
                      <h3 className="text-sm font-semibold text-white">
                        How It Solves Practical Problems
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {area.practicalImpact}
                      </p>
                    </div>

                    <div className="pt-3 space-y-2">
                      <h3 className="text-sm font-semibold text-white">
                        Engineering Workflow
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        {area.workflowSteps.map((step, index) => (
                          <div
                            key={step}
                            className="rounded-lg border border-slate-800 bg-[#050A14] px-4 py-3 text-xs text-slate-300 leading-relaxed"
                          >
                            <span className="font-mono text-[#3B82F6] mr-2 tabular-nums">
                              0{index + 1}.
                            </span>
                            {step}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-800/80 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onFilterProjectsByArea(area.name)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-[#3B82F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View {area.shortLabel} Projects
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate('join', area.name)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Join This Track
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
