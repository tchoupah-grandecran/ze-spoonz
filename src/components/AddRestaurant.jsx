import React, { useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { Loader2, Search, MapPin, X, Users } from 'lucide-react';
import { useGoogleMaps } from '../hooks/useGoogleMaps';

const CUISINES = [
  { id: 'french',        label: '🇫🇷 Française' },
  { id: 'asian',         label: '🥢 Asiatique' },
  { id: 'italian',       label: '🍕 Italienne' },
  { id: 'mediterranean', label: '🥙 Méditerranéenne' },
  { id: 'american',      label: '🍔 Américaine' },
  { id: 'mexican',       label: '🌮 Mexicaine' },
  { id: 'japanese',      label: '🍜 Japonaise' },
  { id: 'indian',        label: '🫕 Indienne' },
  { id: 'vegetarian',    label: '🥗 Végétarien' },
  { id: 'gastro',        label: '✨ Gastronomique' },
];

// ── Icônes SVG ────────────────────────────────────────────────

const SPOON_COLORS = {
  broken: '#9ca3af',
  wood:   '#92400e',
  silver: '#94a3b8',
  gold:   '#f59e0b',
};

const SpoonIcon = ({ state }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" className="w-8 h-8" fill={SPOON_COLORS[state]}>
    <path d="M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8" />
  </svg>
);

const BrokenSpoonIcon = () => (
  <div className="relative w-8 h-8">
    <SpoonIcon state="broken" />
    <svg viewBox="0 0 24 24" className="absolute inset-0 w-8 h-8" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round">
      <line x1="3" y1="3" x2="21" y2="21" />
    </svg>
  </div>
);

const GoldBowlIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" className="w-8 h-8">
    {/* Nourriture (partie haute) — brun foncé pour contraste sur fond clair */}
    <path
      fill="#78350f"
      d="M64 240c0-35.3 28.7-64 64-64h1.6c7.4-36.5 39.7-64 78.4-64c15 0 29 4.1 40.9 11.2C262.2 97.5 289 80 320 80s57.8 17.6 71.1 43.2c12-7.1 26-11.2 40.9-11.2c38.7 0 71 27.5 78.4 64h1.6c35.3 0 64 28.7 64 64c0 11.7-3.1 22.6-8.6 32H72.6c-5.5-9.4-8.6-20.3-8.6-32z"
    />
    {/* Bowl (partie basse) — or */}
    <path
      fill="#f59e0b"
      d="M64 347.4c0-15.1 12.3-27.4 27.4-27.4h457.1c15.1 0 27.4 12.3 27.4 27.4c0 70.5-44.4 130.7-106.7 154.1l-1.7 14.5c-2 16-15.6 28-31.8 28H204.2c-16.1 0-29.8-12-31.8-28l-1.8-14.4C108.4 478.1 64 417.9 64 347.4z"
    />
  </svg>
);

// ── Définition des notes ──────────────────────────────────────

const NOTES = [
  {
    id: 'broken',
    renderIcon: () => <BrokenSpoonIcon />,
    activeClass: 'border-red-400 bg-red-50 shadow-md shadow-red-100 scale-105',
  },
  {
    id: 'wood',
    renderIcon: () => <SpoonIcon state="wood" />,
    activeClass: 'border-amber-800 bg-amber-50 shadow-md shadow-amber-100 scale-105',
  },
  {
    id: 'silver',
    renderIcon: () => <SpoonIcon state="silver" />,
    activeClass: 'border-slate-400 bg-slate-100 shadow-md shadow-slate-100 scale-105',
  },
  {
    id: 'gold',
    renderIcon: () => <SpoonIcon state="gold" />,
    activeClass: 'border-amber-400 bg-amber-50 shadow-md shadow-amber-100 scale-105',
  },
  {
    id: 'holy',
    renderIcon: () => <GoldBowlIcon />,
    activeClass: 'border-amber-400 bg-amber-50 shadow-md shadow-amber-100 scale-105',
  },
];

// ── Utilitaire ────────────────────────────────────────────────

function getInitials(name = '') {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

// ── Composant principal ───────────────────────────────────────

export default function AddRestaurant({ onSaveSuccess }) {
  const mapsReady = useGoogleMaps();

  // Google Places
  const [placeQuery, setPlaceQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const autocompleteService = useRef(null);
  const placesService = useRef(null);
  const dummyDiv = useRef(null);

  // Formulaire
  const [note, setNote] = useState(null);
  const [cuisine, setCuisine] = useState(null);
  const [comment, setComment] = useState('');

  // Membres
  const [memberSearch, setMemberSearch] = useState('');
  const [memberSuggestions, setMemberSuggestions] = useState([]);
  const [companions, setCompanions] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);

  // UI
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Init Google Places
  useEffect(() => {
    if (!mapsReady) return;
    autocompleteService.current = new window.google.maps.places.AutocompleteService();
    placesService.current = new window.google.maps.places.PlacesService(dummyDiv.current);
  }, [mapsReady]);

  // Suggestions restaurants
  useEffect(() => {
    if (!autocompleteService.current || placeQuery.length < 2) {
      setSuggestions([]);
      return;
    }
    autocompleteService.current.getPlacePredictions(
      { input: placeQuery, types: ['establishment'], componentRestrictions: { country: 'fr' } },
      (predictions, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
          setSuggestions(predictions);
        } else {
          setSuggestions([]);
        }
      }
    );
  }, [placeQuery]);

  const handleSelectPlace = (prediction) => {
    setSuggestions([]);
    setPlaceQuery('');
    placesService.current.getDetails(
      { placeId: prediction.place_id, fields: ['name', 'formatted_address', 'geometry'] },
      (place, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && place) {
          setSelectedPlace(place);
          setError('');
        } else {
          setError("Impossible de récupérer les détails du lieu.");
        }
      }
    );
  };

  const handleClearPlace = () => {
    setSelectedPlace(null);
    setPlaceQuery('');
    setSuggestions([]);
  };

  // Recherche membres Firestore
  useEffect(() => {
    if (memberSearch.length < 2) {
      setMemberSuggestions([]);
      return;
    }
    const search = async () => {
      setLoadingMembers(true);
      try {
        const q = query(
          collection(db, 'users'),
          where('displayNameLower', '>=', memberSearch.toLowerCase()),
          where('displayNameLower', '<=', memberSearch.toLowerCase() + '\uf8ff')
        );
        const snap = await getDocs(q);
        const results = snap.docs
          .map(doc => ({ uid: doc.id, ...doc.data() }))
          .filter(u => u.uid !== auth.currentUser?.uid)
          .filter(u => !companions.find(c => c.uid === u.uid));
        setMemberSuggestions(results);
      } catch (e) {
        console.error("Erreur recherche membres :", e);
      } finally {
        setLoadingMembers(false);
      }
    };
    const timeout = setTimeout(search, 300);
    return () => clearTimeout(timeout);
  }, [memberSearch, companions]);

  const addCompanion = (user) => {
    setCompanions(prev => [...prev, user]);
    setMemberSearch('');
    setMemberSuggestions([]);
    setShowMemberDropdown(false);
  };

  const removeCompanion = (uid) => {
    setCompanions(prev => prev.filter(c => c.uid !== uid));
  };

  const handleSubmit = async () => {
    if (!selectedPlace?.geometry) {
      setError("Sélectionne un restaurant dans la liste suggérée.");
      return;
    }
    if (!note) {
      setError("Choisis une note pour ce restaurant.");
      return;
    }

    const lat = selectedPlace.geometry.location.lat();
    const lng = selectedPlace.geometry.location.lng();

    setLoading(true);
    try {
      await addDoc(collection(db, 'restaurants'), {
        name: selectedPlace.name ?? 'Inconnu',
        address: selectedPlace.formatted_address ?? '',
        coords: [lat, lng],
        note,
        cuisine,
        comment: comment.trim(),
        companions: companions.map(c => ({ uid: c.uid, displayName: c.displayName })),
        userId: auth.currentUser?.uid,
        createdAt: serverTimestamp(),
      });
      onSaveSuccess();
    } catch (err) {
      console.error("Erreur Firestore :", err);
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setLoading(false);
    }
  };

  if (!mapsReady) {
    return (
      <div className="flex items-center justify-center h-full py-20">
        <Loader2 className="animate-spin w-6 h-6 text-stone-400" />
      </div>
    );
  }

  return (
    <div style={{
  position: 'fixed',
  top: 0, left: 0, right: 0, bottom: 0,
  overflowY: 'auto',
  background: 'var(--bg)',
  paddingTop: 'calc(env(safe-area-inset-top, 0px) + 120px)',
  paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 32px)',
  paddingLeft: 16,
  paddingRight: 16,
}}>
      <div ref={dummyDiv} style={{ display: 'none' }} />

      <div className="w-full max-w-md mx-auto bg-[var(--surface)] border border-stone-200 rounded-3xl p-6 shadow-xl space-y-6">
        <h2 className="text-xl font-black text-stone-900">Nouvelle table</h2>

        {error && (
          <div className="p-3 bg-red-50 text-red-800 text-xs font-bold rounded-xl text-center">
            {error}
          </div>
        )}

        {/* ── Restaurant ── */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide block">
            Restaurant
          </label>

          {!selectedPlace ? (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4 pointer-events-none z-10" />
              <input
                type="text"
                value={placeQuery}
                onChange={(e) => setPlaceQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-stone-50 border-2 border-stone-200 rounded-xl text-sm focus:outline-none focus:border-amber-400"
                placeholder="Nom du restaurant..."
              />
              {suggestions.length > 0 && (
                <ul className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden">
                  {suggestions.map((s) => (
                    <li
                      key={s.place_id}
                      onClick={() => handleSelectPlace(s)}
                      className="px-4 py-3 text-sm cursor-pointer hover:bg-amber-50 border-b border-stone-100 last:border-0"
                    >
                      <span className="font-bold text-stone-800">{s.structured_formatting.main_text}</span>
                      <span className="text-stone-400 text-xs ml-1">{s.structured_formatting.secondary_text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between p-2.5 bg-amber-50 border border-amber-200 rounded-xl">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                {selectedPlace.name}
                <span className="font-normal text-amber-600">{selectedPlace.formatted_address}</span>
              </div>
              <button
                type="button"
                onClick={handleClearPlace}
                className="text-amber-400 hover:text-amber-700 ml-2 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="border-t border-stone-100" />

        {/* ── Note ── */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide block">
            Note
          </label>
          <div className="grid grid-cols-5 gap-2">
            {NOTES.map(({ id, renderIcon, activeClass }) => (
              <button
                key={id}
                type="button"
                onClick={() => setNote(id)}
                className={`flex items-center justify-center py-3 px-1 rounded-xl border-2 transition-all ${
                  note === id ? activeClass : 'border-stone-200 bg-stone-50'
                }`}
              >
                <div className="flex items-center justify-center w-8 h-8">
                  {renderIcon()}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-stone-100" />

        {/* ── Cuisine ── */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide block">
            Type de cuisine
          </label>
          <div className="grid grid-cols-2 gap-2">
            {CUISINES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setCuisine(cuisine === id ? null : id)}
                className={`py-2.5 px-3 rounded-xl border-2 text-sm transition-all text-left ${
                  cuisine === id
                    ? 'border-teal-400 bg-teal-50 text-teal-800 font-bold'
                    : 'border-stone-200 bg-stone-50 text-stone-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-stone-100" />

        {/* ── Commentaire ── */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide block">
            Commentaire
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            className="w-full p-3 bg-stone-50 border-2 border-stone-200 rounded-xl text-sm focus:outline-none focus:border-amber-400 resize-none"
            placeholder="Ton avis sur cette adresse..."
          />
        </div>

        <div className="border-t border-stone-100" />

        {/* ── Avec qui ── */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-stone-500 uppercase tracking-wide block flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Avec qui ?
          </label>

          {companions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {companions.map((c) => (
                <div
                  key={c.uid}
                  className="flex items-center gap-1.5 pl-1.5 pr-2 py-1 bg-stone-100 border border-stone-200 rounded-full text-xs font-medium text-stone-700"
                >
                  <div className="w-5 h-5 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-[9px] font-bold">
                    {getInitials(c.displayName)}
                  </div>
                  {c.displayName}
                  <button
                    type="button"
                    onClick={() => removeCompanion(c.uid)}
                    className="text-stone-400 hover:text-red-500 ml-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4 pointer-events-none z-10" />
            {loadingMembers && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-stone-400" />
            )}
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => { setMemberSearch(e.target.value); setShowMemberDropdown(true); }}
              onFocus={() => setShowMemberDropdown(true)}
              onBlur={() => setTimeout(() => setShowMemberDropdown(false), 150)}
              className="w-full pl-10 pr-4 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-sm focus:outline-none focus:border-amber-400"
              placeholder="Rechercher un membre..."
            />
            {showMemberDropdown && memberSuggestions.length > 0 && (
              <ul className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden">
                {memberSuggestions.map((u) => (
                  <li
                    key={u.uid}
                    onMouseDown={() => addCompanion(u)}
                    className="flex items-center gap-2.5 px-3 py-2.5 cursor-pointer hover:bg-amber-50 border-b border-stone-100 last:border-0"
                  >
                    <div className="w-7 h-7 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-xs font-bold shrink-0">
                      {getInitials(u.displayName)}
                    </div>
                    <span className="text-sm text-stone-800">{u.displayName}</span>
                  </li>
                ))}
              </ul>
            )}
            {showMemberDropdown && memberSearch.length >= 2 && memberSuggestions.length === 0 && !loadingMembers && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg px-4 py-3 text-xs text-stone-400">
                Aucun membre trouvé
              </div>
            )}
          </div>
        </div>

        {/* ── Submit ── */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="w-full py-4 bg-stone-900 text-white font-black rounded-xl disabled:opacity-50 flex items-center justify-center"
        >
          {loading ? <Loader2 className="animate-spin w-5 h-5" /> : 'Partager la découverte'}
        </button>
      </div>
    </div>
  );
}