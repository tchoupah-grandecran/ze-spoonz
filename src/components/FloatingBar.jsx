import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, X, Loader2, MapPin, Map, List, Plus } from 'lucide-react';
import { useGoogleMaps } from '../hooks/useGoogleMaps';

const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée',     bg: '#fef2f2' },
  silver: { color: '#94a3b8', label: 'Argent',     bg: '#f1f5f9' },
  gold:   { color: '#f59e0b', label: 'Or',         bg: '#fffbeb' },
  holy:   { color: '#f59e0b', label: 'Bowl doré',  bg: '#fffbeb' },
  wood:   { color: '#92400e', label: 'En bois',    bg: '#fef3c7' },
};

const SPOON_PATH =
  'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

/* ─── Icône cuillère ──────────────────────────────────────── */
function SpoonIcon({ note, size = 14 }) {
  const cfg = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;

  if (note === 'broken') {
    return (
      <span style={{ position: 'relative', display: 'inline-flex', width: size, height: size, flexShrink: 0 }}>
        <svg viewBox="0 0 512 512" width={size} height={size}
          style={{ transform: 'rotate(180deg)', opacity: 0.4 }} fill="#9ca3af">
          <path d={SPOON_PATH} />
        </svg>
        <svg viewBox="0 0 512 512" width={size} height={size}
          style={{ position: 'absolute', top: 0, left: 0 }}
          stroke="#ef4444" strokeWidth="72" strokeLinecap="round">
          <line x1="80" y1="80" x2="432" y2="432" />
          <line x1="432" y1="80" x2="80" y2="432" />
        </svg>
      </span>
    );
  }
  return (
    <svg viewBox="0 0 512 512" width={size} height={size}
      style={{ transform: 'rotate(180deg)', flexShrink: 0 }} fill={cfg.color}>
      <path d={SPOON_PATH} />
    </svg>
  );
}

/* ─── Chip note (cuillère + label) ───────────────────────── */
function NoteChip({ note }) {
  const cfg = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '3px 8px 3px 6px', borderRadius: 999,
      background: cfg.bg, flexShrink: 0,
    }}>
      <SpoonIcon note={note} size={11} />
      <span style={{ fontSize: 11, fontWeight: 700, color: cfg.color, lineHeight: 1 }}>
        {cfg.label}
      </span>
    </span>
  );
}

/* ─── Séparateur de section ───────────────────────────────── */
function SectionLabel({ children }) {
  return (
    <div style={{
      padding: '10px 16px 4px',
      fontSize: 10, fontWeight: 800, color: '#c4b5a0',
      textTransform: 'uppercase', letterSpacing: '0.08em',
    }}>
      {children}
    </div>
  );
}

/* ─── Ligne de résultat local ─────────────────────────────── */
function LocalRow({ restaurant, onClick }) {
  const [hovered, setHovered] = useState(false);
  const note = restaurant.dominantNote ?? 'gold';

  /* Compte les notes pour afficher un mini-résumé */
  const noteCount = restaurant.notes?.length ?? 0;

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        width: '100%', padding: '11px 16px',
        border: 'none', borderBottom: '1px solid #f5f5f4',
        background: hovered ? (NOTE_CONFIG[note]?.bg ?? '#fffbeb') : 'white',
        cursor: 'pointer', textAlign: 'left', gap: 12,
        transition: 'background .12s',
      }}
    >
      {/* Icône + texte */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        {/* Disque coloré avec cuillère */}
        <span style={{
          width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
          background: NOTE_CONFIG[note]?.bg ?? '#fffbeb',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <SpoonIcon note={note} size={15} />
        </span>

        <div style={{ minWidth: 0 }}>
          <p style={{
            margin: 0, fontSize: 13, fontWeight: 700, color: '#1c1917',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {restaurant.name}
          </p>
          <p style={{
            margin: 0, fontSize: 11, color: '#a8a29e',
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {restaurant.address}
          </p>
        </div>
      </div>

      {/* Note chip + compteur */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        {noteCount > 0 && (
          <span style={{ fontSize: 10, color: '#c4b5a0', fontWeight: 600 }}>
            {noteCount} note{noteCount > 1 ? 's' : ''}
          </span>
        )}
        <NoteChip note={note} />
      </div>
    </button>
  );
}

/* ─── Ligne de résultat Google ────────────────────────────── */
function GoogleRow({ prediction, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        width: '100%', padding: '11px 16px',
        border: 'none', borderBottom: '1px solid #f5f5f4',
        background: hovered ? '#f9f9f8' : 'white',
        cursor: 'pointer', textAlign: 'left',
        transition: 'background .12s',
      }}
    >
      {/* Disque "ajouter" */}
      <span style={{
        width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
        background: '#f5f5f4',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Plus size={13} color="#a8a29e" />
      </span>

      <div style={{ minWidth: 0 }}>
        <p style={{
          margin: 0, fontSize: 13, fontWeight: 700, color: '#1c1917',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {prediction.structured_formatting.main_text}
        </p>
        <p style={{
          margin: 0, fontSize: 11, color: '#a8a29e',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>
          {prediction.structured_formatting.secondary_text}
        </p>
      </div>

      <span style={{
        marginLeft: 'auto', flexShrink: 0,
        fontSize: 10, fontWeight: 700, color: '#d4d4d4',
        border: '1px solid #e5e5e5', borderRadius: 999,
        padding: '2px 7px',
      }}>
        Ajouter
      </span>
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════ */
/*  Composant principal                                        */
/* ═══════════════════════════════════════════════════════════ */
export default function FloatingBar({
  restaurants = [],
  view,
  onViewChange,
  onOpenSettings,
  onRestaurantFound,
  onNewPlace,
}) {
  const mapsReady = useGoogleMaps();
  const [query, setQuery]         = useState('');
  const [open, setOpen]           = useState(false);
  const [googleSugs, setGoogleSugs] = useState([]);
  const [loading, setLoading]     = useState(false);
  const dummyRef  = useRef(null);
  const inputRef  = useRef(null);

  /* ── Recherche locale (priorité absolue) ─────────────────── */
  const localResults = useMemo(() => {
    if (query.length < 2) return [];
    const q = query.toLowerCase();
    return restaurants
      .filter(r =>
        r.name?.toLowerCase().includes(q) ||
        r.address?.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [query, restaurants]);

  /* ── Recherche Google Places ─────────────────────────────── */
  useEffect(() => {
    if (!mapsReady || query.length < 2) { setGoogleSugs([]); return; }

    const localPlaceIds = new Set(localResults.map(r => r.placeId).filter(Boolean));
    const svc = new window.google.maps.places.AutocompleteService();

    svc.getPlacePredictions(
      {
        input: query,
        types: ['establishment'],
        componentRestrictions: { country: 'fr' },
      },
      (preds, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && preds) {
          setGoogleSugs(preds.filter(p => !localPlaceIds.has(p.place_id)).slice(0, 4));
        } else {
          setGoogleSugs([]);
        }
      }
    );
  }, [query, mapsReady, localResults]);

  const hasResults = localResults.length > 0 || googleSugs.length > 0;

  /* ── Handlers sélection ──────────────────────────────────── */
  const handleSelectLocal = (restaurant) => {
    setQuery(''); setOpen(false); setGoogleSugs([]);
    onRestaurantFound?.(restaurant);
  };

  const handleSelectGoogle = (prediction) => {
    if (!dummyRef.current) return;
    setLoading(true);
    setGoogleSugs([]); setQuery(''); setOpen(false);

    const svc = new window.google.maps.places.PlacesService(dummyRef.current);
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

  /* ── Fermeture hors clic ─────────────────────────────────── */
  useEffect(() => {
    const handler = (e) => {
      if (!e.target.closest('[data-floatingbar]')) {
        setOpen(false); setGoogleSugs([]);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /* ── Rendu ───────────────────────────────────────────────── */
  return (
    <>
      <div ref={dummyRef} style={{ display: 'none' }} />

      {/* Barre principale */}
      <div
        data-floatingbar=""
        style={{
          position: 'fixed',
          top: 'calc(env(safe-area-inset-top, 0px) + 12px)',
          left: 12, right: 12,
          zIndex: 2000,
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '4px 4px',
        }}
      >
        {/* Capsule recherche */}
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
            placeholder="Chercher ou ajouter une table…"
            style={{
              flex: 1, border: 'none', outline: 'none',
              fontSize: 13, fontWeight: 500, color: '#1c1917',
              background: 'transparent', fontFamily: 'inherit', minWidth: 0,
            }}
          />
          {query && (
            <button
              onClick={() => { setQuery(''); setGoogleSugs([]); inputRef.current?.blur(); }}
              style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}
            >
              <X size={13} color="#a8a29e" />
            </button>
          )}
        </div>

        {/* Toggle Map / List */}
        <div style={{
          background: 'white', borderRadius: 999,
          boxShadow: '0 4px 20px rgba(0,0,0,0.13)',
          display: 'flex', alignItems: 'center', padding: 4, gap: 2, flexShrink: 0,
        }}>
          {[{ id: 'map', Icon: Map }, { id: 'list', Icon: List }].map(({ id, Icon }) => (
            <button key={id} onClick={() => onViewChange(id)} style={{
              width: 34, height: 34, borderRadius: 999, border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: view === id ? '#1c1917' : 'transparent',
              transition: 'background .15s',
            }}>
              <Icon size={15} color={view === id ? 'white' : '#a8a29e'} />
            </button>
          ))}
        </div>

        {/* Settings */}
        <button onClick={onOpenSettings} style={{
          width: 46, height: 46, borderRadius: 999, border: 'none', cursor: 'pointer',
          background: 'white', boxShadow: '0 4px 20px rgba(0,0,0,0.13)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <svg viewBox="0 0 24 24" width={17} height={17} fill="none"
            stroke="#78716c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
          </svg>
        </button>
      </div>

      {/* ── Dropdown ── */}
      {open && hasResults && (
        <div
          data-floatingbar=""
          style={{
            position: 'fixed',
            top: 'calc(env(safe-area-inset-top, 0px) + 70px)',
            left: 16, right: 16,
            zIndex: 2000,
            background: 'white', borderRadius: 16,
            boxShadow: '0 8px 30px rgba(0,0,0,0.13)',
            overflow: 'hidden',
          }}
        >
          {localResults.length > 0 && (
            <>
              <SectionLabel>Dans la base</SectionLabel>
              {localResults.map(r => (
                <LocalRow
                  key={r.id}
                  restaurant={r}
                  onClick={() => handleSelectLocal(r)}
                />
              ))}
            </>
          )}

          {googleSugs.length > 0 && (
            <>
              {/* Séparateur visuel si les deux sections coexistent */}
              {localResults.length > 0 && (
                <div style={{ height: 1, background: '#f0ece8', margin: '4px 0' }} />
              )}
              <SectionLabel>Ajouter un nouveau lieu</SectionLabel>
              {googleSugs.map(s => (
                <GoogleRow
                  key={s.place_id}
                  prediction={s}
                  onClick={() => handleSelectGoogle(s)}
                />
              ))}
            </>
          )}
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}