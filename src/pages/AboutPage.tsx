import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ABOUT_STORY, DEFAULT_SITE_CONTENT, ORGANIZATION_IDENTITY } from '../data/forgeContent';
import { PageRoute, SiteContentRecord } from '../types/forge';

interface AboutPageProps {
  siteContent?: SiteContentRecord;
  onNavigate: (route: PageRoute) => void;
}

export function AboutPage({
  siteContent = DEFAULT_SITE_CONTENT,
  onNavigate,
}: AboutPageProps) {
  const aboutVisualUrl = siteContent.websiteImages?.aboutVisual?.url || null;
  const [aboutImageError, setAboutImageError] = useState(false);

  useEffect(() => {
    setAboutImageError(false);
  }, [aboutVisualUrl]);

  return (
    <div>
      {/* Page Header */}
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="text-xs font-semibold tracking-wider text-[#FF6B00] mb-3">
            About INNOVATION FORGE
          </p>
          <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold tracking-tight text-white max-w-3xl leading-[1.12]">
            A Workshop for Ideas That Hold Up in the Real World
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-[68ch]">
            {ORGANIZATION_IDENTITY.intro}
          </p>
        </div>
      </section>

      {/* Our Story + Who We Are */}
      <section className="border-b border-slate-800/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-xs text-[#3B82F6]">01 · Our Story</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Bridging Ambition and Applied Execution
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {ABOUT_STORY.ourStory}
              </p>
              {aboutVisualUrl && !aboutImageError && (
                <div className="pt-2">
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#0B1221]">
                    <img
                      src={aboutVisualUrl}
                      alt="INNOVATION FORGE builders and collaborative engineering"
                      onError={() => setAboutImageError(true)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-5">
              <p className="font-mono text-xs text-[#FF6B00]">02 · Who We Are</p>
              <div className="grid grid-cols-1 gap-4">
                {ABOUT_STORY.whoWeAre.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-2"
                  >
                    <h3 className="text-lg font-semibold text-white">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="border-b border-slate-800/80 bg-[#0B1221]/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-800 bg-[#050A14] p-8 space-y-3">
              <p className="font-mono text-xs text-[#FF6B00]">Our Mission</p>
              <h2 className="text-2xl font-bold text-white">
                Empowering Innovators Through Practice
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {ORGANIZATION_IDENTITY.mission}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#050A14] p-8 space-y-3">
              <p className="font-mono text-xs text-[#3B82F6]">Our Vision</p>
              <h2 className="text-2xl font-bold text-white">
                A Future-Focused Technology Ecosystem
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {ORGANIZATION_IDENTITY.vision}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Our Values */}
      <section className="border-b border-slate-800/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl space-y-2 mb-10">
            <p className="font-mono text-xs text-[#3B82F6]">Our Values</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Principles That Govern Our Engineering
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {ABOUT_STORY.values.map((val) => (
              <div
                key={val.number}
                className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 space-y-3"
              >
                <span className="font-mono text-xs text-[#FF6B00] tabular-nums">
                  {val.number}
                </span>
                <h3 className="text-lg font-semibold text-white">{val.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {val.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Approach to Innovation */}
      <section className="bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-xs text-[#FF6B00]">Methodology</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Our Approach to Innovation
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('join')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
            >
              Join Our Builders
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {ABOUT_STORY.approach.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-800 bg-[#050A14] p-6 space-y-3"
              >
                <span className="font-mono text-xs text-[#3B82F6] tabular-nums">
                  Stage {item.step}
                </span>
                <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
