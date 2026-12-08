import { useRef, useEffect, useState, useCallback } from 'react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'download', label: 'Download', href: '#download' },
];

export default function Navbar({ activeView, onViewChange }) {
  const pillGroupRef = useRef(null);
  const itemRefs = useRef({});
  const [indicatorStyle, setIndicatorStyle] = useState({
    x: 0,
    width: 0,
    opacity: 0,
  });

  const updateIndicator = useCallback(() => {
    const target = itemRefs.current[activeView];
    if (target && pillGroupRef.current) {
      const x = target.offsetLeft;
      const width = target.offsetWidth;
      setIndicatorStyle({
        x,
        width,
        opacity: 1,
      });
    }
  }, [activeView]);

  useEffect(() => {
    const rafId = requestAnimationFrame(updateIndicator);
    const onResize = () => requestAnimationFrame(updateIndicator);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [updateIndicator]);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <a
          href="#home"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            onViewChange('home');
          }}
        >
          <span>BeatzConnect</span>
        </a>

        <nav className="nav-pills" ref={pillGroupRef} aria-label="Primary">
          <div
            className="nav-indicator"
            style={{
              transform: `translateX(${indicatorStyle.x}px)`,
              width: `${indicatorStyle.width}px`,
              opacity: indicatorStyle.opacity,
            }}
          />
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <a
                key={item.id}
                ref={(el) => {
                  itemRefs.current[item.id] = el;
                }}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={isActive ? 'active' : ''}
                onClick={(e) => {
                  e.preventDefault();
                  onViewChange(item.id);
                }}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <a
          href="#download"
          className="btn nav-cta"
          onClick={(e) => {
            e.preventDefault();
            onViewChange('download');
          }}
        >
          Get Started
        </a>
      </div>
    </header>
  );
}
