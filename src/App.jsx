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

function parseHashToView(hash) {
  if (hash === '#features') return 'features';
  if (hash === '#download' || hash === '#changelog') return 'download';
  return 'home';
}

export default function App() {
  const [view, setView] = useState(() => parseHashToView(window.location.hash));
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
    const handleHashChange = () => {
      const current = parseHashToView(window.location.hash);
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

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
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

    if (newView === 'home') {
      if (window.history.pushState) {
        window.history.pushState(null, '', window.location.pathname);
      } else {
        window.location.hash = '';
      }
    } else {
      window.location.hash = `#${newView}`;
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
