import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Loader2, MapPin, Map, List, Settings } from 'lucide-react';
import { useGoogleMaps } from '../hooks/useGoogleMaps';

/**
 * FloatingBar — barre flottante fixe rendue dans App.jsx, par-dessus toutes les vues.
 * 
 * Props :
 *   restaurants      — liste Firestore pour détecter les "Déjà noté"
 *   view             — 'map' | 'list'
 *   onViewChange     — (v) => void
 *   onOpenSettings   — () => void
 *   onRestaurantFound — (existing) => void   — restaurant déjà en base
 *   onNewPlace       — (place) => void        — nouveau lieu Google
 */
export default function FloatingBar({
  restaurants = [],
  view,
  onViewChange,
  onOpenSettings,
  onRestaurantFound,
  onNewPlace,
}) {
  const mapsReady            = useGoogleMaps();
  const [query, setQuery]    = useState('');
  const [sugs, setSugs]      = useState([]);
  const [open, setOpen]      = useState(false);
  const [loading, setLoading] = useState(false);
  const dummyRef             = useRef(null);
  const inputRef             = useRef(null);

  const getAutocomplete = () =>
    mapsReady ? new window.google.maps.places.AutocompleteService() : null;
  const getPlacesService = () =>
    mapsReady && dummyRef.current
      ? new window.google.maps.places.PlacesService(dummyRef.current)
      : null;

  useEffect(() => {
    if (!mapsReady || query.length < 2) { setSugs([]); return; }
    const svc = getAutocomplete();
    if (!svc) return;
    svc.getPlacePredictions(
      { input: query, types: ['establishment'], componentRestrictions: { country: 'fr' } },
      (preds, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && preds) setSugs(preds);
        else setSugs([]);
      }
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, mapsReady]);

  const handleSelect = (prediction) => {
    const svc = getPlacesService();
    if (!svc) return;
    setLoading(true);
    setSugs([]);
    setQuery('');
    setOpen(false);
    svc.getDetails(
      {
        placeId: prediction.place_id,
        fields: ['name', 'formatted_address', 'geometry', 'international_phone_number', 'website', 'rating', 'place_id'],
      },
      (place, status) => {
        setLoading(false);
        if (status !== window.google.maps.places.PlacesServiceStatus.OK || !place) return;
        const existing = restaurants.find(r => r.placeId === place.place_id);
        if (existing) onRestaurantFound?.(existing);
        else onNewPlace?.(place);
      }
    );
  };

  // Ferme le dropdown si clic en dehors
  useEffect(() => {
    const handler = (e) => {
      if (!e.target.closest('[data-floatingbar]')) {
        setOpen(false);
        setSugs([]);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <>
      {/* Nœud fantôme pour PlacesService (doit être dans le DOM) */}
      <div ref={dummyRef} style={{ display: 'none' }} />

      <div
        data-floatingbar=""
        style={{
          position: 'fixed',
          top: 'calc(env(safe-area-inset-top, 0px) + 12px)',
          left: 12, right: 12,   // légèrement réduit pour laisser respirer les ombres latérales
          zIndex: 2000,
          display: 'flex', alignItems: 'center', gap: 8,
          pointerEvents: 'auto',
          padding: '4px 4px',    // espace pour que les ombres ne soient pas clippées par le viewport edge
        }}
      >
        {/* Capsule de recherche */}
        <div style={{
          flex: '1 1 0', minWidth: 0,
          background: 'white', borderRadius: 999,
          boxShadow: '0 4px 20px rgba(0,0,0,0.13)',
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 14px',
        }}>
          {loading
            ? <Loader2 size={15} color="#a8a29e" style={{ flexShrink: 0, animation: 'spin 1s linear infinite' }} />
            : <Search size={15} color="#a8a29e" style={{ flexShrink: 0 }} />
          }
          <input
            ref={inputRef}
            value={query}
            onChange={e => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            placeholder="Chercher ou ajouter une table..."
            style={{
              flex: 1, border: 'none', outline: 'none',
              fontSize: 13, fontWeight: 500, color: '#1c1917',
              background: 'transparent', fontFamily: 'inherit', minWidth: 0,
            }}
          />
          {query && (
            <button
              onClick={() => { setQuery(''); setSugs([]); inputRef.current?.blur(); }}
              style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center' }}
            >
              <X size={13} color="#a8a29e" />
            </button>
          )}
        </div>

        {/* Toggle Map / List */}
        <div style={{
          background: 'white', borderRadius: 999,
          boxShadow: '0 4px 20px rgba(0,0,0,0.13)',
          display: 'flex', alignItems: 'center',
          padding: 4, gap: 2, flexShrink: 0,
        }}>
          {[
            { id: 'map',  Icon: Map },
            { id: 'list', Icon: List },
          ].map(({ id, Icon }) => (
            <button
              key={id}
              onClick={() => onViewChange(id)}
              style={{
                width: 34, height: 34, borderRadius: 999, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: view === id ? '#1c1917' : 'transparent',
                transition: 'background .15s',
              }}
            >
              <Icon size={15} color={view === id ? 'white' : '#a8a29e'} />
            </button>
          ))}
        </div>

        {/* Bouton Settings */}
        <button
          onClick={onOpenSettings}
          style={{
            width: 46, height: 46, borderRadius: 999, border: 'none', cursor: 'pointer',
            background: 'white', boxShadow: '0 4px 20px rgba(0,0,0,0.13)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Settings size={17} color="#78716c" />
        </button>
      </div>

      {/* Dropdown suggestions */}
      {open && sugs.length > 0 && (
        <div
          data-floatingbar=""
          style={{
            position: 'fixed',
            top: 'calc(env(safe-area-inset-top, 0px) + 70px)',
            left: 16, right: 16,
            zIndex: 2000,
            background: 'white', borderRadius: 16,
            boxShadow: '0 8px 30px rgba(0,0,0,0.13)', overflow: 'hidden',
          }}
        >
          {sugs.map((s) => {
            const inDb = restaurants.some(r => r.placeId === s.place_id);
            return (
              <button
                key={s.place_id}
                onClick={() => handleSelect(s)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  width: '100%', padding: '12px 16px', border: 'none',
                  borderBottom: '1px solid #f5f5f4', background: 'white',
                  cursor: 'pointer', textAlign: 'left', gap: 12,
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#fffbeb'}
                onMouseLeave={e => e.currentTarget.style.background = 'white'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <MapPin size={14} color={inDb ? '#f59e0b' : '#a8a29e'} style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#1c1917', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.structured_formatting.main_text}
                    </p>
                    <p style={{ margin: 0, fontSize: 11, color: '#a8a29e', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.structured_formatting.secondary_text}
                    </p>
                  </div>
                </div>
                {inDb && (
                  <span style={{
                    fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                    background: '#fef3c7', color: '#d97706', whiteSpace: 'nowrap', flexShrink: 0,
                  }}>
                    Déjà noté
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}