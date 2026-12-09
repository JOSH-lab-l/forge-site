import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  FolderGit2,
  Github,
  Globe,
  Linkedin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  fetchPublicTeamLeaders,
  fetchPublicTeamMembers,
} from '../services/forgeService';
import {
  PageRoute,
  TeamLeaderProfile,
  TeamMemberProfile,
  TeamSocialLinks,
} from '../types/forge';

interface TeamPageProps {
  onNavigate: (route: PageRoute) => void;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function safeHttpsHref(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') ? trimmed : null;
}

function SocialLinksRow({ links }: { links: TeamSocialLinks }) {
  const github = safeHttpsHref(links.github);
  const linkedin = safeHttpsHref(links.linkedin);
  const x = safeHttpsHref(links.x);
  const website = safeHttpsHref(links.website);

  if (!github && !linkedin && !x && !website) {
    return null;
  }

  return (
    <div className="px-6 py-3.5 border-t border-slate-800/80 flex flex-wrap items-center gap-3 text-xs">
      {github && (
        <a
          href={github}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
        >
          <Github className="h-3.5 w-3.5 text-[#3B82F6]" />
          <span>GitHub</span>
        </a>
      )}
      {linkedin && (
        <a
          href={linkedin}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
        >
          <Linkedin className="h-3.5 w-3.5 text-[#3B82F6]" />
          <span>LinkedIn</span>
        </a>
      )}
      {x && (
        <a
          href={x}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[#FF6B00]" />
          <span>X</span>
        </a>
      )}
      {website && (
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
        >
          <Globe className="h-3.5 w-3.5 text-[#FF6B00]" />
          <span>Website</span>
        </a>
      )}
    </div>
  );
}

export function TeamPage({ onNavigate }: TeamPageProps) {
  const [leaders, setLeaders] = useState<TeamLeaderProfile[]>([]);
  const [members, setMembers] = useState<TeamMemberProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadTeam() {
      setLoading(true);
      setLoadError(null);
      try {
        const [leaderList, memberList] = await Promise.all([
          fetchPublicTeamLeaders(),
          fetchPublicTeamMembers(),
        ]);
        if (!cancelled) {
          setLeaders(leaderList);
          setMembers(memberList);
        }
      } catch {
        if (!cancelled) {
          setLoadError(
            'Unable to reach the live INNOVATION FORGE team directory right now.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void loadTeam();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="text-xs font-semibold tracking-wider text-[#FF6B00] mb-3">
            Our Team
          </p>
          <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold tracking-tight text-white max-w-3xl leading-[1.12]">
            Leadership &amp; Contributors Directory
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-[68ch]">
            Meet the engineers, researchers, track leads, and builders driving
            practical technology initiatives at INNOVATION FORGE.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        {loadError && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-4 flex items-start gap-3 text-sm text-amber-200">
            <AlertCircle className="h-5 w-5 text-[#FF6B00] shrink-0 mt-0.5" />
            <span>{loadError}</span>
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
        ) : leaders.length === 0 && members.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-12 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-xl border border-slate-800 bg-[#050A14] flex items-center justify-center">
              <Users className="h-6 w-6 text-[#3B82F6]" />
            </div>
            <h2 className="text-xl font-semibold text-white">
              Leadership and team profiles will appear here once published.
            </h2>
            <p className="text-sm text-slate-400 max-w-lg mx-auto">
              Verified leadership and contributor profiles are published directly
              by INNOVATION FORGE administrators.
            </p>
          </div>
        ) : (
          <>
            {/* Leadership Section */}
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-800/80 pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#3B82F6]">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Executive &amp; Track Leadership</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                    Team Leadership
                  </h2>
                </div>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {leaders.length} published
                </span>
              </div>

              {leaders.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-8 text-sm text-slate-400">
                  No leadership profiles are currently published.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {leaders.map((leader) => (
                    <article
                      key={leader.id}
                      className="rounded-xl border border-slate-800/90 bg-[#0B1221] overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-colors"
                    >
                      <div>
                        <div className="aspect-[4/3] w-full bg-[#080F1E] border-b border-slate-800/80 relative overflow-hidden">
                          {leader.photo?.url ? (
                            <img
                              src={leader.photo.url}
                              alt={`${leader.fullName} — ${leader.position}`}
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <div className="h-full w-full flex flex-col items-center justify-center p-6 relative">
                              <div
                                aria-hidden="true"
                                className="absolute inset-0 forge-grid-pattern opacity-45"
                              />
                              <div className="relative z-10 h-20 w-20 rounded-full border border-[#3B82F6]/50 bg-[#101A2E] flex items-center justify-center">
                                <span className="font-mono text-xl font-bold text-white">
                                  {getInitials(leader.fullName)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="p-6 space-y-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span>{leader.department}</span>
                          </div>

                          <div>
                            <h3 className="text-lg font-semibold text-white">
                              {leader.fullName}
                            </h3>
                            <p className="text-xs font-semibold text-[#FF6B00] mt-0.5">
                              {leader.position}
                            </p>
                          </div>

                          <p className="text-sm text-slate-300 leading-relaxed">
                            {leader.biography}
                          </p>

                          {leader.expertise.length > 0 && (
                            <p className="text-xs font-mono text-slate-400 pt-1">
                              {leader.expertise.join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>

                      <SocialLinksRow links={leader.links} />
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Contributors / Team Members Section */}
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-800/80 pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#FF6B00]">
                    <Users className="h-4 w-4" />
                    <span>Engineering &amp; Research Builders</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                    Team Members
                  </h2>
                </div>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {members.length} published
                </span>
              </div>

              {members.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-8 text-sm text-slate-400">
                  No team member profiles are currently published.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {members.map((member) => (
                    <article
                      key={member.id}
                      className="rounded-xl border border-slate-800/90 bg-[#0B1221] overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-colors"
                    >
                      <div>
                        <div className="aspect-[4/3] w-full bg-[#080F1E] border-b border-slate-800/80 relative overflow-hidden">
                          {member.photo?.url ? (
                            <img
                              src={member.photo.url}
                              alt={`${member.fullName} — ${member.roleTitle}`}
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <div className="h-full w-full flex flex-col items-center justify-center p-6 relative">
                              <div
                                aria-hidden="true"
                                className="absolute inset-0 forge-grid-pattern opacity-45"
                              />
                              <div className="relative z-10 h-20 w-20 rounded-full border border-slate-700 bg-[#101A2E] flex items-center justify-center">
                                <span className="font-mono text-xl font-bold text-white">
                                  {getInitials(member.fullName)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="p-6 space-y-3">
                          <div className="text-xs text-slate-400">
                            {member.department}
                          </div>

                          <div>
                            <h3 className="text-lg font-semibold text-white">
                              {member.fullName}
                            </h3>
                            <p className="text-xs font-medium text-[#3B82F6] mt-0.5">
                              {member.roleTitle}
                            </p>
                          </div>

                          <p className="text-sm text-slate-300 leading-relaxed">
                            {member.biography}
                          </p>

                          {member.skills.length > 0 && (
                            <p className="text-xs font-mono text-slate-400">
                              {member.skills.join(' · ')}
                            </p>
                          )}

                          {member.assignedProjects.length > 0 && (
                            <div className="pt-2 border-t border-slate-800/70 space-y-1">
                              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                                <FolderGit2 className="h-3.5 w-3.5 text-[#FF6B00]" />
                                Assigned Projects
                              </p>
                              <p className="text-xs text-slate-200">
                                {member.assignedProjects.join(' · ')}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      <SocialLinksRow links={member.links} />
                    </article>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Invite Builders */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-[#0B1221] p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-xl font-semibold text-white">
              Interested in Contributing or Leading a Track?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Students, engineers, researchers, and community organizers can apply
              to collaborate across AI, IoT, Software Engineering, and Research.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('join')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Apply to Join
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
