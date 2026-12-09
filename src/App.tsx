import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { DEFAULT_SITE_CONTENT } from './data/forgeContent';
import { AboutPage } from './pages/AboutPage';
import { AreasPage } from './pages/AreasPage';
import { AuthPage } from './pages/AuthPage';
import { ContactPage } from './pages/ContactPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { JoinPage } from './pages/JoinPage';
import { PortalPage } from './pages/PortalPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { TeamPage } from './pages/TeamPage';
import {
  fetchFirestoreProjects,
  fetchSiteContent,
} from './services/forgeService';
import {
  ForgeProject,
  InnovationAreaName,
  PageRoute,
  SiteContentRecord,
} from './types/forge';

function parseLocation(pathname: string): { route: PageRoute; param?: string } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { route: 'home' };
  if (clean === '/about') return { route: 'about' };
  if (clean === '/areas') return { route: 'areas' };
  if (clean === '/projects') return { route: 'projects' };
  if (clean.startsWith('/projects/')) {
    return { route: 'project-detail', param: clean.slice('/projects/'.length) };
  }
  if (clean === '/team') return { route: 'team' };
  if (clean === '/join') return { route: 'join' };
  if (clean === '/auth') return { route: 'auth' };
  if (clean === '/dashboard') return { route: 'dashboard' };
  if (clean === '/contact') return { route: 'contact' };
  if (clean === '/portal') return { route: 'portal' };
  return { route: 'home' };
}

function routeToPath(route: PageRoute, param?: string): string {
  if (route === 'home') return '/';
  if (route === 'project-detail' && param) return `/projects/${param}`;
  return `/${route}`;
}

function AppContent() {
  const initialLoc = useMemo(() => parseLocation(window.location.pathname), []);
  const [route, setRoute] = useState<PageRoute>(initialLoc.route);
  const [routeParam, setRouteParam] = useState<string | undefined>(initialLoc.param);
  const [projectsAreaFilter, setProjectsAreaFilter] = useState<
    InnovationAreaName | 'All'
  >('All');

  const [firestoreProjects, setFirestoreProjects] = useState<ForgeProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [siteContent, setSiteContent] = useState<SiteContentRecord>(
    DEFAULT_SITE_CONTENT
  );

  const loadPublicProjects = useCallback(async () => {
    setLoadingProjects(true);
    setProjectsError(null);
    try {
      const docs = await fetchFirestoreProjects();
      setFirestoreProjects(docs);
    } catch {
      setProjectsError(
        'Unable to reach the live Firestore project catalog right now. Please try again shortly.'
      );
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function initLoad() {
      await loadPublicProjects();
      try {
        const content = await fetchSiteContent();
        if (!cancelled) {
          setSiteContent(content);
        }
      } catch {
        // Keep safe defaults
      }
    }
    void initLoad();
    return () => {
      cancelled = true;
    };
  }, [loadPublicProjects]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseLocation(window.location.pathname);
      setRoute(parsed.route);
      setRouteParam(parsed.param);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: PageRoute, param?: string) => {
    setRoute(nextRoute);
    setRouteParam(param);
    if (nextRoute !== 'projects') {
      setProjectsAreaFilter('All');
    }
    const targetPath = routeToPath(nextRoute, param);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleFilterProjectsByArea = useCallback(
    (area: InnovationAreaName) => {
      setProjectsAreaFilter(area);
      navigate('projects');
    },
    [navigate]
  );

  const allProjects = firestoreProjects;

  const handleProjectCreated = useCallback((project: ForgeProject) => {
    if (project.isPublished && !project.isPlaceholder) {
      setFirestoreProjects((prev) => [
        project,
        ...prev.filter((p) => p.id !== project.id),
      ]);
    }
  }, []);

  const activeDetailProject = useMemo(() => {
    if (route !== 'project-detail' || !routeParam) return undefined;
    return allProjects.find(
      (p) => p.slug === routeParam || p.id === routeParam
    );
  }, [route, routeParam, allProjects]);

  const activeLogoUrl = siteContent.websiteImages?.companyLogo?.url || null;

  return (
    <div className="min-h-screen flex flex-col bg-[#050A14] text-[#F8FAFC]">
      <Navbar
        currentRoute={route}
        onNavigate={(r) => navigate(r)}
        logoUrl={activeLogoUrl}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${route}-${routeParam ?? ''}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {route === 'home' && (
              <HomePage
                projects={allProjects}
                siteContent={siteContent}
                onNavigate={navigate}
              />
            )}
            {route === 'about' && (
              <AboutPage
                siteContent={siteContent}
                onNavigate={(r) => navigate(r)}
              />
            )}
            {route === 'areas' && (
              <AreasPage
                selectedAreaId={routeParam}
                onNavigate={navigate}
                onFilterProjectsByArea={handleFilterProjectsByArea}
              />
            )}
            {route === 'projects' && (
              <ProjectsPage
                projects={allProjects}
                loading={loadingProjects}
                loadError={projectsError}
                initialAreaFilter={projectsAreaFilter}
                onNavigate={navigate}
                onProjectCreated={handleProjectCreated}
              />
            )}
            {route === 'project-detail' && (
              <ProjectDetailPage
                project={activeDetailProject}
                onNavigate={navigate}
              />
            )}
            {route === 'team' && <TeamPage onNavigate={(r) => navigate(r)} />}
            {route === 'join' && (
              <JoinPage
                preselectedInterest={routeParam}
                onNavigate={navigate}
              />
            )}
            {route === 'auth' && <AuthPage onNavigate={navigate} />}
            {route === 'dashboard' && (
              <DashboardPage
                projects={allProjects}
                siteContent={siteContent}
                onNavigate={navigate}
              />
            )}
            {route === 'contact' && <ContactPage siteContent={siteContent} />}
            {route === 'portal' && (
              <PortalPage
                siteContent={siteContent}
                onSiteContentUpdated={setSiteContent}
                onProjectsRefresh={loadPublicProjects}
                onNavigate={navigate}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer
        onNavigate={(r) => navigate(r)}
        socialLinks={siteContent.socialLinks}
        logoUrl={activeLogoUrl}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
