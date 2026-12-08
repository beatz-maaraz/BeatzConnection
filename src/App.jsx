import { useState, useEffect, useCallback } from 'react';
import Scene3D from './components/Scene3D';
import Navbar from './components/Navbar';
import HomeView from './components/HomeView';
import FeaturesHub from './components/FeaturesHub';
import DownloadView from './components/DownloadView';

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
      <Scene3D isVisible={view === 'home'} connectionMode={connectionMode} />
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
          <FeaturesHub
            connectionMode={connectionMode}
            onModeChange={setConnectionMode}
            onGoToDownload={() => handleViewChange('download')}
          />
        )}
        {view === 'download' && <DownloadView />}
      </div>
    </div>
  );
}
