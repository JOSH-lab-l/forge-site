import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DEFAULT_SOCIAL_LINKS,
  ORGANIZATION_IDENTITY,
  SOCIAL_PLATFORM_META,
} from '../data/forgeContent';
import { OFFICIAL_LOGO_PATH } from '../firebase';
import {
  formatSocialHref,
  isValidSocialDestination,
} from '../services/forgeService';
import {
  OrganizationSocialLinks,
  PageRoute,
  SOCIAL_PLATFORM_IDS,
} from '../types/forge';
import { SocialPlatformIcon } from './SocialIcons';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
  socialLinks?: OrganizationSocialLinks;
  logoUrl?: string | null;
}

export function Footer({
  onNavigate,
  socialLinks = DEFAULT_SOCIAL_LINKS,
  logoUrl,
}: FooterProps) {
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setLogoError(false);
  }, [logoUrl]);

  const resolvedLogoSrc = !logoError && logoUrl ? logoUrl : OFFICIAL_LOGO_PATH;

  const handleLink = (e: React.MouseEvent, route: PageRoute) => {
    e.preventDefault();
    onNavigate(route);
  };

  const visibleSocialItems = SOCIAL_PLATFORM_IDS.map((platform) => {
    const setting = socialLinks?.[platform];
    const rawUrl = setting?.url?.trim() || '';
    const hasValidUrl = isValidSocialDestination(platform, rawUrl);
    const isClickable = Boolean(setting?.enabled) && hasValidUrl;
    const isExplicitlyDisabled = hasValidUrl && !Boolean(setting?.enabled);
    const href = hasValidUrl ? formatSocialHref(platform, rawUrl) : '';

    return {
      id: platform,
      label: SOCIAL_PLATFORM_META[platform].label,
      url: href,
      isClickable,
      isExplicitlyDisabled,
    };
  }).filter((item) => !item.isExplicitlyDisabled);

  return (
    <footer className="border-t border-slate-800/80 bg-[#050A14]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand & Social Media Column */}
          <div className="md:col-span-5 space-y-4">
            <a
              href="/"
              onClick={(e) => handleLink(e, 'home')}
              className="inline-block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <img
                src={resolvedLogoSrc}
                alt="INNOVATION FORGE"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-10 w-auto max-w-[180px] object-contain rounded-[4px]"
              />
            </a>
            <p className="text-xs font-semibold tracking-wider text-[#FF6B00]">
              {ORGANIZATION_IDENTITY.slogan}
            </p>
            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              A technology and innovation hub uniting an innovation organization,
              a youth-driven community of builders, and a future-focused
              technology enterprise.
            </p>

            {/* Social Media Section */}
            {visibleSocialItems.length > 0 && (
              <div className="pt-2 space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Follow INNOVATION FORGE
                </p>
                <ul
                  aria-label="INNOVATION FORGE social media channels"
                  className="flex flex-wrap items-center gap-2.5"
                >
                  {visibleSocialItems.map((item) => {
                    const isExternalHttps = item.url.startsWith('https://');
                    return (
                      <li key={item.id}>
                        {item.isClickable ? (
                          <a
                            href={item.url}
                            target={isExternalHttps ? '_blank' : undefined}
                            rel={isExternalHttps ? 'noopener noreferrer' : undefined}
                            aria-label={
                              isExternalHttps
                                ? `INNOVATION FORGE on ${item.label} (opens in a new tab)`
                                : `Email INNOVATION FORGE via ${item.label}`
                            }
                            title={item.label}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1221] text-slate-200 hover:border-[#3B82F6] hover:bg-[#101A2E] hover:text-[#FF6B00] hover:-translate-y-0.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                          >
                            <SocialPlatformIcon
                              platform={item.id}
                              className="h-4 w-4"
                            />
                          </a>
                        ) : (
                          <span
                            role="img"
                            aria-label={`${item.label} (link pending admin configuration)`}
                            title={`${item.label} — official link coming soon`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#0B1221] text-slate-300 hover:border-[#3B82F6]/60 hover:text-white transition-all duration-200"
                          >
                            <SocialPlatformIcon
                              platform={item.id}
                              className="h-4 w-4"
                            />
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Explore Links */}
          <div className="md:col-span-3 space-y-3">
            <h2 className="text-sm font-semibold text-white">Organization</h2>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <a
                  href="/about"
                  onClick={(e) => handleLink(e, 'about')}
                  className="hover:text-white transition-colors"
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="/areas"
                  onClick={(e) => handleLink(e, 'areas')}
                  className="hover:text-white transition-colors"
                >
                  Innovation Areas
                </a>
              </li>
              <li>
                <a
                  href="/projects"
                  onClick={(e) => handleLink(e, 'projects')}
                  className="hover:text-white transition-colors"
                >
                  Projects Showcase
                </a>
              </li>
              <li>
                <a
                  href="/team"
                  onClick={(e) => handleLink(e, 'team')}
                  className="hover:text-white transition-colors"
                >
                  Our Team
                </a>
              </li>
            </ul>
          </div>

          {/* Community & Engagement */}
          <div className="md:col-span-4 space-y-3">
            <h2 className="text-sm font-semibold text-white">
              Connect &amp; Collaborate
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <a
                  href="/join"
                  onClick={(e) => handleLink(e, 'join')}
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-[#FF6B00] transition-colors"
                >
                  Join INNOVATION FORGE
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="/auth"
                  onClick={(e) => handleLink(e, 'auth')}
                  className="hover:text-white transition-colors"
                >
                  Member Login / Create Account
                </a>
              </li>
              <li>
                <a
                  href="/dashboard"
                  onClick={(e) => handleLink(e, 'dashboard')}
                  className="hover:text-white transition-colors"
                >
                  Member Dashboard
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={(e) => handleLink(e, 'contact')}
                  className="hover:text-white transition-colors"
                >
                  Contact &amp; Partnerships
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800/80 flex items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} INNOVATION FORGE. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
