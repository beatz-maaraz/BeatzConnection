import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import Navbar from './components/Navbar';
import HomeView from './components/HomeView';

const Scene3D = lazy(() => import('./components/Scene3D'));
const FeaturesHub = lazy(() => import('./components/FeaturesHub'));
const DownloadView = lazy(() => import('./components/DownloadView'));

const VIEW_ORDER = {
  home: 0,
  features: 1,
  download: 2,
};

function parseLocationToView(pathname, hash) {
  const cleanPath = (pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
  if (cleanPath === '/features' || hash === '#features') return 'features';
  if (
    cleanPath === '/download' ||
    cleanPath === '/changelog' ||
    hash === '#download' ||
    hash === '#changelog'
  ) {
    return 'download';
  }
  return 'home';
}

function viewToPath(view) {
  return view === 'home' ? '/' : `/${view}`;
}

export default function App() {
  const [view, setView] = useState(() =>
    parseLocationToView(window.location.pathname, window.location.hash)
  );
  const [slideDirection, setSlideDirection] = useState('none');
  const [connectionMode, setConnectionMode] = useState('lan');
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    let handle;
    if (typeof window.requestIdleCallback === 'function') {
      handle = window.requestIdleCallback(() => setSceneReady(true), { timeout: 300 });
      return () => window.cancelIdleCallback(handle);
    }
    handle = setTimeout(() => setSceneReady(true), 80);
    return () => clearTimeout(handle);
  }, []);

  useEffect(() => {
    // Normalize legacy #hash URLs to clean paths on initial load
    if (window.location.hash && window.history.replaceState) {
      const initial = parseLocationToView(window.location.pathname, window.location.hash);
      window.history.replaceState({ view: initial }, '', viewToPath(initial));
    }

    const handlePopState = () => {
      const current = parseLocationToView(window.location.pathname, window.location.hash);
      setView((prev) => {
        if (prev !== current) {
          setSlideDirection(
            VIEW_ORDER[current] > VIEW_ORDER[prev] ? 'from-right' : 'from-left'
          );
        }
        return current;
      });
      window.scrollTo({ top: 0, behavior: 'instant' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (view === 'home') {
      document.title = 'BeatzConnect – Control Your Windows PC from Anywhere';
    } else if (view === 'features') {
      document.title = 'Features – BeatzConnect';
    } else {
      document.title = 'Download & What’s New – BeatzConnect';
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [view]);

  const handleViewChange = useCallback((newView) => {
    setView((prev) => {
      if (newView === prev) return prev;
      setSlideDirection(
        VIEW_ORDER[newView] > VIEW_ORDER[prev] ? 'from-right' : 'from-left'
      );
      return newView;
    });

    const targetPath = viewToPath(newView);
    if (window.location.pathname !== targetPath || window.location.hash) {
      if (window.history.pushState) {
        window.history.pushState({ view: newView }, '', targetPath);
      } else {
        window.location.pathname = targetPath;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <div className="app-shell">
      {sceneReady && (
        <Suspense fallback={null}>
          <Scene3D isVisible={view === 'home'} connectionMode={connectionMode} />
        </Suspense>
      )}
      <Navbar activeView={view} onViewChange={handleViewChange} />

      <div
        key={view}
        className={`view-slide-container ${
          slideDirection === 'from-right'
            ? 'slide-in-right'
            : slideDirection === 'from-left'
            ? 'slide-in-left'
            : ''
        }`}
      >
        {view === 'home' && (
          <HomeView
            connectionMode={connectionMode}
            onModeChange={setConnectionMode}
            onGoToFeatures={() => handleViewChange('features')}
            onGoToDownload={() => handleViewChange('download')}
          />
        )}
        {view === 'features' && (
          <Suspense fallback={null}>
            <FeaturesHub
              connectionMode={connectionMode}
              onModeChange={setConnectionMode}
              onGoToDownload={() => handleViewChange('download')}
            />
          </Suspense>
        )}
        {view === 'download' && (
          <Suspense fallback={null}>
            <DownloadView />
          </Suspense>
        )}
      </div>
    </div>
  );
}
