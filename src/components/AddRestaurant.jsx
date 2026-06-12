import React, { useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { Loader2, Search, MapPin, X, Users } from 'lucide-react';
import { useGoogleMaps } from '../hooks/useGoogleMaps';

// ─── CONFIG ──────────────────────────────────────────────────
const CUISINES = [
  { id: 'french',        label: 'Française' },
  { id: 'asian',         label: 'Asiatique' },
  { id: 'italian',       label: 'Italienne' },
  { id: 'mediterranean', label: 'Méditerranéenne' },
  { id: 'american',      label: 'Américaine' },
  { id: 'mexican',       label: 'Mexicaine' },
  { id: 'japanese',      label: 'Japonaise' },
  { id: 'indian',        label: 'Indienne' },
  { id: 'vegetarian',    label: 'Végétarien' },
  { id: 'gastro',        label: 'Gastronomique' },
];

const SPOON_SVG_PATH =
  'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

const NOTE_CONFIG = {
  broken: { color: '#ef4444', activeBg: '#fef2f2', activeBorder: '#ef4444', label: 'Cassée' },
  wood:   { color: '#92400e', activeBg: '#fef3c7', activeBorder: '#92400e', label: 'En bois' },
  silver: { color: '#94a3b8', activeBg: '#f1f5f9', activeBorder: '#94a3b8', label: 'Argent' },
  gold:   { color: '#f59e0b', activeBg: '#fffbeb', activeBorder: '#f59e0b', label: 'Or' },
  holy:   { color: '#f59e0b', activeBg: '#fefce8', activeBorder: '#f59e0b', label: 'Bowl doré' },
};

// ─── SPOON ICONS ─────────────────────────────────────────────
function SpoonIcon({ color, size = 32 }) {
  return (
    <svg viewBox="0 0 512 512" width={size} height={size}
      style={{ transform: 'rotate(180deg)', display: 'block' }} fill={color}>
      <path d={SPOON_SVG_PATH} />
    </svg>
  );
}

function BrokenSpoonIcon({ size = 32 }) {
  return (
    <span style={{ position: 'relative', display: 'inline-flex', width: size, height: size, flexShrink: 0 }}>
      <svg viewBox="0 0 512 512" width={size} height={size}
        style={{ transform: 'rotate(180deg)', opacity: 0.45 }} fill="#9ca3af">
        <path d={SPOON_SVG_PATH} />
      </svg>
      <svg viewBox="0 0 512 512" width={size} height={size}
        style={{ position: 'absolute', top: 0, left: 0 }}
        stroke="#ef4444" strokeWidth="70" strokeLinecap="round">
        <line x1="80" y1="80" x2="432" y2="432" />
        <line x1="432" y1="80" x2="80" y2="432" />
      </svg>
    </span>
  );
}

function HolyBowlIcon({ size = 32 }) {
  return (
    <svg viewBox="0 0 640 640" width={size} height={size} style={{ display: 'block' }}>
      <path fill="#78350f"
        d="M64 240c0-35.3 28.7-64 64-64h1.6c7.4-36.5 39.7-64 78.4-64c15 0 29 4.1 40.9 11.2C262.2 97.5 289 80 320 80s57.8 17.6 71.1 43.2c12-7.1 26-11.2 40.9-11.2c38.7 0 71 27.5 78.4 64h1.6c35.3 0 64 28.7 64 64c0 11.7-3.1 22.6-8.6 32H72.6c-5.5-9.4-8.6-20.3-8.6-32z" />
      <path fill="#f59e0b"
        d="M64 347.4c0-15.1 12.3-27.4 27.4-27.4h457.1c15.1 0 27.4 12.3 27.4 27.4c0 70.5-44.4 130.7-106.7 154.1l-1.7 14.5c-2 16-15.6 28-31.8 28H204.2c-16.1 0-29.8-12-31.8-28l-1.8-14.4C108.4 478.1 64 417.9 64 347.4z" />
    </svg>
  );
}

// ─── NOTE BUTTON ─────────────────────────────────────────────
function NoteButton({ id, active, onClick }) {
  const cfg = NOTE_CONFIG[id];
  return (
    <button
      type="button"
      onClick={() => onClick(id)}
      style={{
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        gap: 6, padding: '12px 4px',
        borderRadius: 'var(--radius-sm)',
        border: active ? `2px solid ${cfg.activeBorder}` : '2px solid var(--color-border)',
        background: active ? cfg.activeBg : 'var(--color-bg)',
        cursor: 'pointer',
        transition: 'all var(--transition-base)',
        transform: active ? 'scale(1.06)' : 'scale(1)',
        boxShadow: active ? `0 4px 12px ${cfg.color}30` : 'none',
      }}
    >
      <div style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {id === 'broken' && <BrokenSpoonIcon size={28} />}
        {id === 'holy'   && <HolyBowlIcon size={28} />}
        {id !== 'broken' && id !== 'holy' && <SpoonIcon color={cfg.color} size={28} />}
      </div>
      <span style={{
        fontFamily: 'var(--font-body)',
        fontSize: 9, fontWeight: 700,
        color: active ? cfg.color : 'var(--color-muted)',
        textTransform: 'uppercase', letterSpacing: '0.04em',
        textAlign: 'center',
      }}>
        {cfg.label}
      </span>
    </button>
  );
}

// ─── UTILS ───────────────────────────────────────────────────
function getInitials(name = '') {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

function SectionLabel({ children, icon }) {
  return (
    <p style={{
      margin: '0 0 10px',
      fontFamily: 'var(--font-body)',
      fontSize: 11, fontWeight: 700,
      color: 'var(--color-muted)',
      textTransform: 'uppercase', letterSpacing: '0.07em',
      display: 'flex', alignItems: 'center', gap: 5,
    }}>
      {icon}
      {children}
    </p>
  );
}

function Divider() {
  return <div style={{ height: 1, background: 'var(--color-border)' }} />;
}

// ─── MAIN COMPONENT ──────────────────────────────────────────
export default function AddRestaurant({ onSaveSuccess }) {
  const mapsReady = useGoogleMaps();

  // Google Places
  const [placeQuery, setPlaceQuery]     = useState('');
  const [suggestions, setSuggestions]   = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const autocompleteService = useRef(null);
  const placesService       = useRef(null);
  const dummyDiv            = useRef(null);

  // Form
  const [note, setNote]       = useState(null);
  const [cuisine, setCuisine] = useState(null);
  const [comment, setComment] = useState('');

  // Companions
  const [memberSearch, setMemberSearch]           = useState('');
  const [memberSuggestions, setMemberSuggestions] = useState([]);
  const [companions, setCompanions]               = useState([]);
  const [loadingMembers, setLoadingMembers]       = useState(false);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);

  // UI
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  // Init Google Places
  useEffect(() => {
    if (!mapsReady) return;
    autocompleteService.current = new window.google.maps.places.AutocompleteService();
    placesService.current       = new window.google.maps.places.PlacesService(dummyDiv.current);
  }, [mapsReady]);

  // Restaurant suggestions
  useEffect(() => {
    if (!autocompleteService.current || placeQuery.length < 2) { setSuggestions([]); return; }
    autocompleteService.current.getPlacePredictions(
      { input: placeQuery, types: ['establishment'], componentRestrictions: { country: 'fr' } },
      (predictions, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions)
          setSuggestions(predictions);
        else setSuggestions([]);
      }
    );
  }, [placeQuery]);

  const handleSelectPlace = (prediction) => {
    setSuggestions([]); setPlaceQuery('');
    placesService.current.getDetails(
      { placeId: prediction.place_id, fields: ['name', 'formatted_address', 'geometry'] },
      (place, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && place) {
          setSelectedPlace(place); setError('');
        } else {
          setError('Impossible de récupérer les détails du lieu.');
        }
      }
    );
  };

  const handleClearPlace = () => { setSelectedPlace(null); setPlaceQuery(''); setSuggestions([]); };

  // Member search
  useEffect(() => {
    if (memberSearch.length < 2) { setMemberSuggestions([]); return; }
    const search = async () => {
      setLoadingMembers(true);
      try {
        const q = query(
          collection(db, 'users'),
          where('displayNameLower', '>=', memberSearch.toLowerCase()),
          where('displayNameLower', '<=', memberSearch.toLowerCase() + '\uf8ff')
        );
        const snap = await getDocs(q);
        setMemberSuggestions(
          snap.docs
            .map(d => ({ uid: d.id, ...d.data() }))
            .filter(u => u.uid !== auth.currentUser?.uid)
            .filter(u => !companions.find(c => c.uid === u.uid))
        );
      } catch (e) {
        console.error('Erreur recherche membres :', e);
      } finally {
        setLoadingMembers(false);
      }
    };
    const t = setTimeout(search, 300);
    return () => clearTimeout(t);
  }, [memberSearch, companions]);

  const addCompanion    = (u) => { setCompanions(prev => [...prev, u]); setMemberSearch(''); setMemberSuggestions([]); setShowMemberDropdown(false); };
  const removeCompanion = (uid) => setCompanions(prev => prev.filter(c => c.uid !== uid));

  const handleSubmit = async () => {
    if (!selectedPlace?.geometry) { setError('Sélectionne un restaurant dans la liste suggérée.'); return; }
    if (!note)                    { setError('Choisis une note pour ce restaurant.'); return; }
    const lat = selectedPlace.geometry.location.lat();
    const lng = selectedPlace.geometry.location.lng();
    setLoading(true);
    try {
      await addDoc(collection(db, 'restaurants'), {
        name:       selectedPlace.name ?? 'Inconnu',
        address:    selectedPlace.formatted_address ?? '',
        coords:     [lat, lng],
        note, cuisine,
        comment:    comment.trim(),
        companions: companions.map(c => ({ uid: c.uid, displayName: c.displayName })),
        userId:     auth.currentUser?.uid,
        createdAt:  serverTimestamp(),
      });
      onSaveSuccess();
    } catch (err) {
      console.error('Erreur Firestore :', err);
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setLoading(false);
    }
  };

  // ─── Input style helper ───────────────────────────────────
  const inputStyle = {
    width: '100%',
    padding: '11px 14px',
    paddingLeft: 38,
    fontFamily: 'var(--font-body)',
    fontSize: 13, fontWeight: 500,
    color: 'var(--color-text-title)',
    background: 'var(--color-bg)',
    border: '2px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color var(--transition-base)',
  };

  if (!mapsReady) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '80px 0' }}>
        <Loader2 size={24} color="var(--color-muted)" style={{ animation: 'spin 1s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{
      position: 'fixed', inset: 0,
      overflowY: 'auto',
      background: 'var(--color-bg)',
      paddingTop: 'calc(env(safe-area-inset-top, 0px) + 120px)',
      paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 32px)',
      paddingLeft: 16, paddingRight: 16,
    }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div ref={dummyDiv} style={{ display: 'none' }} />

      <div style={{
        width: '100%', maxWidth: 480, margin: '0 auto',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        padding: 24,
        boxShadow: 'var(--shadow-float)',
        display: 'flex', flexDirection: 'column', gap: 20,
      }}>

        {/* Title */}
        <h2 style={{
          margin: 0,
          fontFamily: 'var(--font-display)',
          fontSize: '1.25rem', fontWeight: 700,
          color: 'var(--color-text-title)',
        }}>
          Nouvelle table
        </h2>

        {/* Error */}
        {error && (
          <div style={{
            padding: '10px 14px',
            background: '#fef2f2', color: '#dc2626',
            fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700,
            borderRadius: 'var(--radius-sm)',
            border: '1px solid #fecaca',
            textAlign: 'center',
          }}>
            {error}
          </div>
        )}

        {/* ── Restaurant ───────────────────────────────────── */}
        <div>
          <SectionLabel>Restaurant</SectionLabel>
          {!selectedPlace ? (
            <div style={{ position: 'relative' }}>
              <Search size={15} color="var(--color-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', zIndex: 1 }} />
              <input
                type="text"
                value={placeQuery}
                onChange={e => setPlaceQuery(e.target.value)}
                placeholder="Nom du restaurant..."
                style={inputStyle}
                onFocus={e  => e.currentTarget.style.borderColor = 'var(--color-primary)'}
                onBlur={e   => e.currentTarget.style.borderColor = 'var(--color-border)'}
              />
              {suggestions.length > 0 && (
                <ul style={{
                  position: 'absolute', top: '100%', left: 0, right: 0,
                  zIndex: 50, marginTop: 4,
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-float)',
                  overflow: 'hidden',
                  listStyle: 'none', padding: 0, margin: 0,
                }}>
                  {suggestions.map(s => (
                    <li
                      key={s.place_id}
                      onClick={() => handleSelectPlace(s)}
                      style={{
                        padding: '12px 16px',
                        fontFamily: 'var(--font-body)', fontSize: 13,
                        cursor: 'pointer',
                        borderBottom: '1px solid var(--color-border)',
                        transition: 'background var(--transition-base)',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--color-bg)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <span style={{ fontWeight: 700, color: 'var(--color-text-title)' }}>
                        {s.structured_formatting.main_text}
                      </span>
                      <span style={{ color: 'var(--color-muted)', fontSize: 11, marginLeft: 6 }}>
                        {s.structured_formatting.secondary_text}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '10px 12px',
              background: 'rgba(230,179,37,0.08)',
              border: '1.5px solid rgba(230,179,37,0.3)',
              borderRadius: 'var(--radius-sm)',
              gap: 10,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <MapPin size={13} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 700, color: '#8B6B0C', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {selectedPlace.name}
                </span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: 11, color: 'var(--color-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {selectedPlace.formatted_address}
                </span>
              </div>
              <button type="button" onClick={handleClearPlace} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 2, flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                <X size={13} color="var(--color-muted)" />
              </button>
            </div>
          )}
        </div>

        <Divider />

        {/* ── Note ─────────────────────────────────────────── */}
        <div>
          <SectionLabel>Note</SectionLabel>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
            {Object.keys(NOTE_CONFIG).map(id => (
              <NoteButton key={id} id={id} active={note === id} onClick={setNote} />
            ))}
          </div>
        </div>

        <Divider />

        {/* ── Cuisine ──────────────────────────────────────── */}
        <div>
          <SectionLabel>Type de cuisine</SectionLabel>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {CUISINES.map(({ id, label }) => {
              const active = cuisine === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCuisine(active ? null : id)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    textAlign: 'left',
                    fontFamily: 'var(--font-body)', fontSize: 13,
                    border: active ? '2px solid #14b8a6' : '2px solid var(--color-border)',
                    background: active ? '#f0fdfa' : 'var(--color-bg)',
                    color: active ? '#0f766e' : 'var(--color-text-body)',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all var(--transition-base)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <Divider />

        {/* ── Commentaire ──────────────────────────────────── */}
        <div>
          <SectionLabel>Commentaire</SectionLabel>
          <textarea
            value={comment}
            onChange={e => setComment(e.target.value)}
            rows={3}
            placeholder="Ton avis sur cette adresse..."
            style={{
              width: '100%', padding: 12,
              fontFamily: 'var(--font-body)', fontSize: 13,
              color: 'var(--color-text-title)',
              background: 'var(--color-bg)',
              border: '2px solid var(--color-border)',
              borderRadius: 'var(--radius-sm)',
              resize: 'none', outline: 'none',
              boxSizing: 'border-box',
              transition: 'border-color var(--transition-base)',
            }}
            onFocus={e => e.currentTarget.style.borderColor = 'var(--color-primary)'}
            onBlur={e  => e.currentTarget.style.borderColor = 'var(--color-border)'}
          />
        </div>

        <Divider />

        {/* ── Avec qui ─────────────────────────────────────── */}
        <div>
          <SectionLabel icon={<Users size={13} color="var(--color-muted)" />}>
            Avec qui ?
          </SectionLabel>

          {/* Selected companions */}
          {companions.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              {companions.map(c => (
                <div key={c.uid} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  paddingLeft: 6, paddingRight: 8, paddingTop: 4, paddingBottom: 4,
                  background: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-pill)',
                  fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: 600,
                  color: 'var(--color-text-body)',
                }}>
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%',
                    background: '#ede9fe', color: '#6d28d9',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 9, fontWeight: 700,
                  }}>
                    {getInitials(c.displayName)}
                  </div>
                  {c.displayName}
                  <button
                    type="button"
                    onClick={() => removeCompanion(c.uid)}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', color: 'var(--color-muted)' }}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Member search input */}
          <div style={{ position: 'relative' }}>
            <Search size={15} color="var(--color-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', zIndex: 1 }} />
            {loadingMembers && (
              <Loader2 size={15} color="var(--color-muted)" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', animation: 'spin 1s linear infinite' }} />
            )}
            <input
              type="text"
              value={memberSearch}
              onChange={e => { setMemberSearch(e.target.value); setShowMemberDropdown(true); }}
              onFocus={() => setShowMemberDropdown(true)}
              onBlur={() => setTimeout(() => setShowMemberDropdown(false), 150)}
              placeholder="Rechercher un membre..."
              style={{ ...inputStyle, paddingRight: 38 }}
              onFocus_={e  => e.currentTarget.style.borderColor = 'var(--color-primary)'}
              onBlur_={e   => e.currentTarget.style.borderColor = 'var(--color-border)'}
            />

            {showMemberDropdown && memberSuggestions.length > 0 && (
              <ul style={{
                position: 'absolute', top: '100%', left: 0, right: 0,
                zIndex: 50, marginTop: 4,
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-float)',
                overflow: 'hidden', listStyle: 'none', padding: 0, margin: 0,
              }}>
                {memberSuggestions.map(u => (
                  <li
                    key={u.uid}
                    onMouseDown={() => addCompanion(u)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 14px',
                      cursor: 'pointer',
                      borderBottom: '1px solid var(--color-border)',
                      transition: 'background var(--transition-base)',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--color-bg)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%',
                      background: '#ede9fe', color: '#6d28d9',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, flexShrink: 0,
                      fontFamily: 'var(--font-body)',
                    }}>
                      {getInitials(u.displayName)}
                    </div>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--color-text-title)' }}>
                      {u.displayName}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {showMemberDropdown && memberSearch.length >= 2 && memberSuggestions.length === 0 && !loadingMembers && (
              <div style={{
                position: 'absolute', top: '100%', left: 0, right: 0,
                zIndex: 50, marginTop: 4,
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-float)',
                padding: '12px 16px',
                fontFamily: 'var(--font-body)', fontSize: 12,
                color: 'var(--color-muted)',
              }}>
                Aucun membre trouvé
              </div>
            )}
          </div>
        </div>

        {/* ── Submit ───────────────────────────────────────── */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          style={{
            width: '100%', padding: 16,
            borderRadius: 'var(--radius-md)',
            border: 'none',
            background: loading ? 'var(--color-border)' : 'var(--color-text-title)',
            color: '#fff',
            fontFamily: 'var(--font-body)', fontWeight: 900, fontSize: 15,
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            transition: 'background var(--transition-base), transform var(--transition-base)',
            boxShadow: loading ? 'none' : '0 4px 16px rgba(45,37,32,0.2)',
          }}
          onMouseEnter={e => { if (!loading) { e.currentTarget.style.background = '#3d342f'; e.currentTarget.style.transform = 'translateY(-1px)'; }}}
          onMouseLeave={e => { e.currentTarget.style.background = loading ? 'var(--color-border)' : 'var(--color-text-title)'; e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          {loading
            ? <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> Enregistrement…</>
            : 'Partager la découverte'}
        </button>

      </div>
    </div>
  );
}