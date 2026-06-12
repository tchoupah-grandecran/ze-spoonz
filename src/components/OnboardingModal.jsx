import React, { useState, useEffect } from 'react';
import { MapPin, Utensils, PlusCircle, ChevronRight, X } from 'lucide-react';

// ─── Spoon SVG path (shared across the app) ──────────────────
const SPOON_SVG_PATH =
  'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

function SlideIcon({ index }) {
  if (index === 0) return (
    <svg viewBox="0 0 512 512" width={40} height={40} fill="var(--color-primary)" style={{ transform: 'rotate(180deg)' }}>
      <path d={SPOON_SVG_PATH} />
    </svg>
  );
  if (index === 1) return <MapPin size={40} color="var(--color-accent)" strokeWidth={1.5} />;
  if (index === 2) return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg viewBox="0 0 512 512" width={32} height={32} fill="var(--color-primary)" style={{ transform: 'rotate(180deg)' }}>
        <path d={SPOON_SVG_PATH} />
      </svg>
      {/* Broken spoon */}
      <span style={{ position: 'relative', display: 'inline-flex', width: 32, height: 32 }}>
        <svg viewBox="0 0 512 512" width={32} height={32} fill="var(--color-muted)" style={{ transform: 'rotate(180deg)', opacity: 0.45 }}>
          <path d={SPOON_SVG_PATH} />
        </svg>
        <svg viewBox="0 0 512 512" width={32} height={32} style={{ position: 'absolute', top: 0, left: 0 }}
          stroke="var(--color-accent)" strokeWidth="70" strokeLinecap="round">
          <line x1="80" y1="80" x2="432" y2="432" />
          <line x1="432" y1="80" x2="80" y2="432" />
        </svg>
      </span>
    </div>
  );
  return <PlusCircle size={40} color="var(--color-primary)" strokeWidth={1.5} />;
}

export default function OnboardingModal() {
  const [isOpen, setIsOpen]         = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (!localStorage.getItem('ze_spoonz_onboarding_seen')) setIsOpen(true);
  }, []);

  const handleClose = () => {
    localStorage.setItem('ze_spoonz_onboarding_seen', 'true');
    setIsOpen(false);
  };

  const slides = [
    {
      title: 'Bienvenue sur Ze Spoonz',
      description:
        'Le guide ultime des restos testés, validés ou recalés par la bande. Plus jamais de panne d\'inspiration.',
    },
    {
      title: 'La carte des pépites',
      description:
        'Explore la carte interactive pour dénicher les spots secrets autour de toi. Filtre selon l\'humeur du jour.',
    },
    {
      title: 'Le verdict de la bande',
      description:
        'Pas de chichis ni de faux avis. Soit le resto vaut la Cuillère d\'Or, soit il prend la Cuillère Cassée. Cash et sans filtre.',
    },
    {
      title: 'Ajoute ton repaire',
      description:
        'Tu as testé une tuerie locale hier soir ? Ajoute l\'adresse, pose ton verdict et partage le plan instantanément.',
    },
  ];

  if (!isOpen) return null;

  const isLast = currentSlide === slides.length - 1;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9000,
      background: 'rgba(45, 37, 32, 0.55)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20,
    }}>
      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(20px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes slideSwitch {
          from { opacity: 0; transform: translateX(10px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>

      <div style={{
        width: '100%', maxWidth: 360,
        background: 'var(--color-surface)',
        borderRadius: 'var(--radius-xl)',
        padding: '32px 28px 28px',
        boxShadow: 'var(--shadow-popup)',
        border: '1px solid var(--color-border)',
        position: 'relative',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        textAlign: 'center',
        animation: 'modalIn .35s var(--ease-out-expo) both',
      }}>
        {/* Close */}
        <button
          onClick={handleClose}
          style={{
            position: 'absolute', top: 16, right: 16,
            width: 32, height: 32, borderRadius: '50%',
            background: 'var(--color-bg)', border: '1px solid var(--color-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: 'var(--color-muted)',
            transition: 'background var(--transition-base)',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--color-border)'}
          onMouseLeave={e => e.currentTarget.style.background = 'var(--color-bg)'}
        >
          <X size={14} />
        </button>

        {/* Icon area */}
        <div style={{
          width: 88, height: 88,
          background: 'var(--color-bg)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 24,
          boxShadow: 'inset 0 2px 6px rgba(45,37,32,0.04)',
        }}>
          <SlideIcon index={currentSlide} />
        </div>

        {/* Text — keyed so animation fires on slide change */}
        <div key={currentSlide} style={{ animation: 'slideSwitch .25s var(--ease-out-expo) both' }}>
          <h2 style={{
            margin: '0 0 10px',
            fontFamily: 'var(--font-display)',
            fontSize: '1.375rem',
            fontWeight: 700,
            color: 'var(--color-text-title)',
            lineHeight: 1.25,
            letterSpacing: '-0.02em',
          }}>
            {slides[currentSlide].title}
          </h2>
          <p style={{
            margin: 0,
            fontFamily: 'var(--font-body)',
            fontSize: '0.875rem',
            color: 'var(--color-text-body)',
            lineHeight: 1.65,
            minHeight: 64,
          }}>
            {slides[currentSlide].description}
          </p>
        </div>

        {/* Dots */}
        <div style={{ display: 'flex', gap: 6, margin: '24px 0 20px' }}>
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              style={{
                height: 6, borderRadius: 999, border: 'none', cursor: 'pointer',
                width: i === currentSlide ? 24 : 6,
                background: i === currentSlide ? 'var(--color-primary)' : 'var(--color-border)',
                transition: 'all var(--transition-base)',
                padding: 0,
              }}
            />
          ))}
        </div>

        {/* CTA */}
        <button
          onClick={() => isLast ? handleClose() : setCurrentSlide(s => s + 1)}
          style={{
            width: '100%',
            padding: '14px 0',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            background: 'var(--color-text-title)',
            color: '#fff',
            fontFamily: 'var(--font-body)',
            fontSize: '0.9375rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            transition: 'background var(--transition-base), transform var(--transition-base)',
            boxShadow: '0 4px 16px rgba(45,37,32,0.18)',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#3d342f'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'var(--color-text-title)'; e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          {isLast ? "C'est parti" : <>Suivant <ChevronRight size={15} /></>}
        </button>
      </div>
    </div>
  );
}