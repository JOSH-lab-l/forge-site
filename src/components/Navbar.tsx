import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { OFFICIAL_LOGO_PATH } from '../firebase';
import { PageRoute } from '../types/forge';

interface NavbarProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  logoUrl?: string | null;
}

const NAV_ITEMS: { route: PageRoute; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'about', label: 'About' },
  { route: 'areas', label: 'Areas' },
  { route: 'projects', label: 'Projects' },
  { route: 'team', label: 'Team' },
  { route: 'contact', label: 'Contact' },
];

export function Navbar({ currentRoute, onNavigate, logoUrl }: NavbarProps) {
  const { user, authReady, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setLogoError(false);
  }, [logoUrl]);

  const resolvedLogoSrc = !logoError && logoUrl ? logoUrl : OFFICIAL_LOGO_PATH;

  const handleSelect = (route: PageRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#050A14]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8 py-3">
        {/* Zone 1: Official Brand Logo */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('home');
          }}
          aria-label="INNOVATION FORGE Home"
          className="flex items-center shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <img
            src={resolvedLogoSrc}
            alt="INNOVATION FORGE"
            referrerPolicy="no-referrer"
            onError={() => setLogoError(true)}
            className="h-9 sm:h-10 w-auto max-w-[180px] object-contain rounded-[4px]"
          />
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentRoute === item.route ||
              (item.route === 'projects' && currentRoute === 'project-detail');
            return (
              <a
                key={item.route}
                href={item.route === 'home' ? '/' : `/${item.route}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelect(item.route);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#FF6B00]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Auth & Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          {authReady && user ? (
            <>
              <button
                type="button"
                onClick={() => handleSelect('dashboard')}
                className={`hidden sm:inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentRoute === 'dashboard'
                    ? 'border-[#3B82F6] bg-[#101A2E] text-white'
                    : 'border-slate-700 bg-[#0B1221] text-slate-200 hover:border-[#3B82F6] hover:text-white'
                }`}
              >
                Dashboard
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleSelect('portal')}
                  className={`hidden sm:inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    currentRoute === 'portal'
                      ? 'border-[#FF6B00] bg-[#101A2E] text-[#FF6B00]'
                      : 'border-slate-700 bg-[#0B1221] text-[#3B82F6] hover:border-[#3B82F6] hover:text-white'
                  }`}
                >
                  Admin
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleSelect('auth')}
              className={`hidden sm:inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentRoute === 'auth'
                  ? 'border-[#3B82F6] bg-[#101A2E] text-white'
                  : 'border-slate-700 bg-[#0B1221] text-slate-200 hover:border-[#3B82F6] hover:text-white'
              }`}
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => handleSelect('join')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-lg bg-[#FF6B00] text-[#050A14] hover:bg-[#ff7f24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Join the Movement
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-slate-800 bg-[#0B1221] text-slate-200 hover:text-white hover:border-slate-700 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#070D1A] px-4 py-4">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                currentRoute === item.route ||
                (item.route === 'projects' && currentRoute === 'project-detail');
              return (
                <a
                  key={item.route}
                  href={item.route === 'home' ? '/' : `/${item.route}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleSelect(item.route);
                  }}
                  className={`flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#101A2E] text-white border border-slate-700/70'
                      : 'text-slate-300 hover:bg-[#0B1221] hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}

            {authReady && user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleSelect('dashboard')}
                  className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#0B1221] text-left cursor-pointer"
                >
                  Member Dashboard
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleSelect('portal')}
                    className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-[#3B82F6] hover:bg-[#0B1221] text-left cursor-pointer"
                  >
                    Admin Portal
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleSelect('auth')}
                className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-slate-200 hover:bg-[#0B1221] text-left cursor-pointer"
              >
                Member Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSelect('join')}
              className="mt-2 flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] transition-colors cursor-pointer"
            >
              Join the Movement
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
