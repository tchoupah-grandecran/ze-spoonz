import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { db, auth } from '../firebase';
import {
  collection, doc, addDoc, updateDoc,
  arrayUnion, serverTimestamp,
} from 'firebase/firestore';
import { Loader2 } from 'lucide-react';

// ─────────────────────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────────────────────

const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée' },
  wood:   { color: '#92400e', label: 'En bois' },
  silver: { color: '#94a3b8', label: 'Argent'  },
  gold:   { color: '#f59e0b', label: 'Or'      },
  holy:   { color: '#f59e0b', label: 'Bowl doré' },
};
const NOTE_ORDER = ['broken', 'wood', 'silver', 'gold', 'holy'];
const SPOON_SVG_PATH = 'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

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

// ─────────────────────────────────────────────────────────────
// UTILITAIRES
// ─────────────────────────────────────────────────────────────

function getInitials(name = '') {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

function getDominantNote(reviews = []) {
  if (!reviews.length) return 'gold';
  return [...reviews].sort(
    (a, b) => NOTE_ORDER.indexOf(b.note) - NOTE_ORDER.indexOf(a.note)
  )[0].note;
}

// ─────────────────────────────────────────────────────────────
// ICÔNES LEAFLET
// ─────────────────────────────────────────────────────────────

const createSpoonIcon = (dominantNote) => {
  const cfg = NOTE_CONFIG[dominantNote] ?? NOTE_CONFIG.gold;
  const color = cfg.color;

  if (dominantNote === 'broken') {
    const html = `
      <div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(2px 4px 3px rgba(0,0,0,0.28))">
        <div style="position:relative;width:28px;height:28px;">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="28" height="28"
            style="transform:rotate(180deg);display:block;opacity:0.45;" fill="#9ca3af">
            <path d="${SPOON_SVG_PATH}"/>
          </svg>
          <svg viewBox="0 0 28 28" width="28" height="28"
            style="position:absolute;top:0;left:0;"
            stroke="#ef4444" stroke-width="3.5" stroke-linecap="round">
            <line x1="5" y1="5" x2="23" y2="23"/>
            <line x1="23" y1="5" x2="5" y2="23"/>
          </svg>
        </div>
      </div>`;
    return L.divIcon({ html, className: 'spoonz-marker', iconSize:[28,28], iconAnchor:[14,28], popupAnchor:[0,-32] });
  }

  if (dominantNote === 'holy') {
    const html = `
      <div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(2px 4px 3px rgba(0,0,0,0.28))">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="30" height="30">
          <path fill="#78350f" d="M64 240c0-35.3 28.7-64 64-64h1.6c7.4-36.5 39.7-64 78.4-64c15 0 29 4.1 40.9 11.2C262.2 97.5 289 80 320 80s57.8 17.6 71.1 43.2c12-7.1 26-11.2 40.9-11.2c38.7 0 71 27.5 78.4 64h1.6c35.3 0 64 28.7 64 64c0 11.7-3.1 22.6-8.6 32H72.6c-5.5-9.4-8.6-20.3-8.6-32z"/>
          <path fill="${color}" d="M64 347.4c0-15.1 12.3-27.4 27.4-27.4h457.1c15.1 0 27.4 12.3 27.4 27.4c0 70.5-44.4 130.7-106.7 154.1l-1.7 14.5c-2 16-15.6 28-31.8 28H204.2c-16.1 0-29.8-12-31.8-28l-1.8-14.4C108.4 478.1 64 417.9 64 347.4z"/>
        </svg>
      </div>`;
    return L.divIcon({ html, className: 'spoonz-marker', iconSize:[30,30], iconAnchor:[15,30], popupAnchor:[0,-34] });
  }

  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(2px 4px 3px rgba(0,0,0,0.28))">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="30" height="30"
        style="transform:rotate(180deg);display:block;" fill="${color}">
        <path d="${SPOON_SVG_PATH}"/>
      </svg>
    </div>`;
  return L.divIcon({ html, className: 'spoonz-marker', iconSize:[30,30], iconAnchor:[15,30], popupAnchor:[0,-34] });
};

// ─────────────────────────────────────────────────────────────
// NOTE SELECTOR
// ─────────────────────────────────────────────────────────────

function SpoonBadge({ note, size = 14 }) {
  const cfg = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;
  if (note === 'broken') return (
    <span style={{ position:'relative', display:'inline-block', width:size, height:size }}>
      <svg viewBox="0 0 512 512" width={size} height={size} style={{ transform:'rotate(180deg)', opacity:0.5 }} fill="#9ca3af">
        <path d={SPOON_SVG_PATH}/>
      </svg>
      <svg viewBox="0 0 512 512" width={size} height={size} style={{ position:'absolute', top:0, left:0 }} stroke="#ef4444" strokeWidth="60" strokeLinecap="round">
        <line x1="80" y1="80" x2="432" y2="432"/>
        <line x1="432" y1="80" x2="80" y2="432"/>
      </svg>
    </span>
  );
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} style={{ transform:'rotate(180deg)' }} fill={cfg.color}>
      <path d={SPOON_SVG_PATH}/>
    </svg>
  );
}

function NoteSelector({ value, onChange }) {
  const notes = [
    { id: 'broken', activeColor: '#ef4444' },
    { id: 'wood',   activeColor: '#92400e' },
    { id: 'silver', activeColor: '#94a3b8' },
    { id: 'gold',   activeColor: '#f59e0b' },
    { id: 'holy',   activeColor: '#f59e0b' },
  ];
  return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:8 }}>
      {notes.map(({ id, activeColor }) => {
        const active = value === id;
        const cfg = NOTE_CONFIG[id];
        return (
          <button key={id} type="button" onClick={() => onChange(id)} style={{
            display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
            gap:4, padding:'10px 4px', borderRadius:12,
            border: active ? `2px solid ${activeColor}` : '2px solid #e7e5e4',
            background: active ? activeColor + '15' : '#fafaf9',
            cursor:'pointer', transition:'all .15s',
            transform: active ? 'scale(1.06)' : 'scale(1)',
          }}>
            <SpoonBadge note={id} size={22}/>
            <span style={{ fontSize:9, fontWeight:700, color: active ? activeColor : '#a8a29e', textTransform:'uppercase', letterSpacing:'0.04em' }}>
              {cfg.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// REVIEW MODAL
// ─────────────────────────────────────────────────────────────

function ReviewModal({ mode, place, existingRestaurant, onClose, onSuccess }) {
  const [note, setNote]       = useState(null);
  const [cuisine, setCuisine] = useState(existingRestaurant?.cuisine ?? null);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const user = auth.currentUser;

  const handleSubmit = async () => {
    if (!note) { setError('Choisis une note.'); return; }
    setLoading(true);
    setError('');
    try {
      const review = {
        userId: user.uid,
        displayName: user.displayName ?? 'Anonyme',
        photoURL: user.photoURL ?? null,
        note,
        comment: comment.trim(),
        createdAt: new Date(),
      };
      if (mode === 'add_note') {
        await updateDoc(doc(db, 'restaurants', existingRestaurant.id), { reviews: arrayUnion(review) });
      } else {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        await addDoc(collection(db, 'restaurants'), {
          placeId: place.place_id,
          name: place.name,
          address: place.formatted_address ?? '',
          phone: place.international_phone_number ?? '',
          website: place.website ?? '',
          googleRating: place.rating ?? null,
          coords: [lat, lng],
          cuisine: cuisine ?? null,
          reviews: [review],
          createdAt: serverTimestamp(),
        });
      }
      onSuccess();
    } catch (e) {
      console.error(e);
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position:'fixed', inset:0, zIndex:3000,
      background:'rgba(0,0,0,0.45)', backdropFilter:'blur(4px)',
      display:'flex', alignItems:'flex-end', justifyContent:'center',
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        width:'100%', maxWidth:480,
        background:'#fff', borderRadius:'24px 24px 0 0',
        padding:'24px 20px 40px',
        boxShadow:'0 -8px 40px rgba(0,0,0,0.15)',
        maxHeight:'90vh', overflowY:'auto',
      }}>
        <div style={{ width:36, height:4, background:'#e7e5e4', borderRadius:99, margin:'0 auto 20px' }}/>
        <div style={{ marginBottom:20 }}>
          <p style={{ margin:0, fontSize:11, fontWeight:700, color:'#a8a29e', textTransform:'uppercase', letterSpacing:'0.06em' }}>
            {mode === 'add_note' ? 'Ajoute ta note' : 'Nouveau restaurant'}
          </p>
          <h2 style={{ margin:'4px 0 0', fontSize:18, fontWeight:900, color:'#1c1917' }}>
            {mode === 'add_note' ? existingRestaurant?.name : place?.name}
          </h2>
          {(mode === 'add_note' ? existingRestaurant?.address : place?.formatted_address) && (
            <p style={{ margin:'4px 0 0', fontSize:12, color:'#a8a29e' }}>
              {mode === 'add_note' ? existingRestaurant.address : place.formatted_address}
            </p>
          )}
        </div>
        {error && (
          <div style={{ padding:'10px 14px', background:'#fef2f2', color:'#dc2626', fontSize:12, fontWeight:700, borderRadius:10, marginBottom:16 }}>
            {error}
          </div>
        )}
        {mode === 'new_resto' && (
          <div style={{ marginBottom:20 }}>
            <p style={{ margin:'0 0 10px', fontSize:11, fontWeight:700, color:'#a8a29e', textTransform:'uppercase', letterSpacing:'0.06em' }}>
              Type de cuisine
            </p>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
              {CUISINES.map(({ id, label }) => (
                <button key={id} type="button" onClick={() => setCuisine(cuisine === id ? null : id)} style={{
                  padding:'10px 12px', borderRadius:10, textAlign:'left', fontSize:13,
                  border: cuisine === id ? '2px solid #14b8a6' : '2px solid #e7e5e4',
                  background: cuisine === id ? '#f0fdfa' : '#fafaf9',
                  color: cuisine === id ? '#0f766e' : '#57534e',
                  fontWeight: cuisine === id ? 700 : 500, cursor:'pointer',
                }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        <div style={{ marginBottom:20 }}>
          <p style={{ margin:'0 0 10px', fontSize:11, fontWeight:700, color:'#a8a29e', textTransform:'uppercase', letterSpacing:'0.06em' }}>
            Ta note
          </p>
          <NoteSelector value={note} onChange={setNote}/>
        </div>
        <div style={{ marginBottom:24 }}>
          <p style={{ margin:'0 0 10px', fontSize:11, fontWeight:700, color:'#a8a29e', textTransform:'uppercase', letterSpacing:'0.06em' }}>
            Commentaire
          </p>
          <textarea value={comment} onChange={e => setComment(e.target.value)} rows={3}
            placeholder="Ton avis sur cette adresse…"
            style={{ width:'100%', padding:'12px', borderRadius:12, fontSize:13, border:'2px solid #e7e5e4', background:'#fafaf9', resize:'none', outline:'none', boxSizing:'border-box', fontFamily:'inherit', color:'#1c1917' }}
          />
        </div>
        <button type="button" onClick={handleSubmit} disabled={loading} style={{
          width:'100%', padding:'16px', borderRadius:14,
          background: loading ? '#d4d4d4' : '#1c1917',
          color:'white', fontWeight:900, fontSize:15, border:'none',
          cursor: loading ? 'not-allowed' : 'pointer',
          display:'flex', alignItems:'center', justifyContent:'center', gap:8,
        }}>
          {loading ? <><Loader2 size={18} style={{ animation:'spin 1s linear infinite' }}/> Enregistrement…</> : 'Partager ma note'}
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// RESTAURANT MARKER
// ─────────────────────────────────────────────────────────────

function RestaurantMarker({ restaurant, onOpenDetail }) {
  const position = Array.isArray(restaurant.coords)
    ? restaurant.coords
    : [restaurant.coords?.lat, restaurant.coords?.lng];
  if (!position[0] || !position[1]) return null;

  const reviews   = restaurant.reviews ?? [];
  const lastThree = [...reviews].reverse().slice(0, 3);
  const dominant  = getDominantNote(reviews);
  const cfg       = NOTE_CONFIG[dominant] ?? NOTE_CONFIG.gold;
  const callbackId = `spoonz_detail_${restaurant.id}`;

  useEffect(() => {
    window[callbackId] = () => onOpenDetail(restaurant);
    return () => { delete window[callbackId]; };
  }, [restaurant, onOpenDetail, callbackId]);

  const reviewsHTML = lastThree.map(r => {
    const noteCfg = NOTE_CONFIG[r.note] ?? NOTE_CONFIG.gold;
    const initials = getInitials(r.displayName);
    const avatar = r.photoURL
      ? `<img src="${r.photoURL}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;"/>`
      : `<span style="font-size:10px;font-weight:700;color:#6d28d9;">${initials}</span>`;
    return `
      <div style="position:relative;flex-shrink:0;">
        <div style="width:32px;height:32px;border-radius:50%;background:#ede9fe;border:2px solid white;display:flex;align-items:center;justify-content:center;overflow:hidden;">
          ${avatar}
        </div>
        <div style="position:absolute;bottom:-3px;right:-3px;width:16px;height:16px;border-radius:50%;background:white;border:1.5px solid ${noteCfg.color}20;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,0.15);">
          <svg viewBox="0 0 512 512" width="9" height="9" style="transform:rotate(180deg);" fill="${noteCfg.color}">
            <path d="${SPOON_SVG_PATH}"/>
          </svg>
        </div>
      </div>`;
  }).join('');

  const cuisineLabel = restaurant.cuisine
    ? (CUISINES.find(c => c.id === restaurant.cuisine)?.label ?? restaurant.cuisine)
    : '';

  const popupHTML = `
    <div style="font-family:system-ui,sans-serif;width:220px;padding:14px 14px 12px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:4px;">
        <h3 style="margin:0;font-size:13px;font-weight:900;color:#1c1917;line-height:1.3;flex:1;">${restaurant.name}</h3>
        <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:${cfg.color}20;color:${cfg.color};white-space:nowrap;flex-shrink:0;text-transform:uppercase;letter-spacing:.04em;">${cfg.label}</span>
      </div>
      ${cuisineLabel ? `<p style="margin:0 0 10px;font-size:11px;font-weight:700;color:#a8a29e;text-transform:uppercase;letter-spacing:.06em;">${cuisineLabel}</p>` : '<div style="margin-bottom:10px;"></div>'}
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:4px;">
          ${reviewsHTML || '<span style="font-size:11px;color:#d4d4d4;">Aucune note</span>'}
        </div>
        <button onclick="window['${callbackId}']()" style="display:flex;align-items:center;gap:3px;padding:6px 10px;border-radius:8px;background:#1c1917;color:white;font-size:11px;font-weight:700;border:none;cursor:pointer;flex-shrink:0;">
          Plus d'infos
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
        </button>
      </div>
    </div>`;

  return (
    <Marker position={position} icon={createSpoonIcon(dominant)}>
      <Popup closeButton={false} className="spoonz-popup">
        <div dangerouslySetInnerHTML={{ __html: popupHTML }}/>
      </Popup>
    </Marker>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────

/**
 * MapComponent ne gère plus le listener Firestore ni la SearchBar —
 * les deux sont remontés dans App.jsx.
 * 
 * Props :
 *   restaurants   — tableau passé par App (déjà chargé)
 *   modal         — état du modal { mode, place?, restaurant? } | null
 *   onModalChange — (modal) => void
 *   onOpenSettings
 */
export default function MapComponent({ restaurants = [], modal, onModalChange, onOpenSettings, onOpenDetail }) {
  const defaultPosition = [47.4740, -0.5530];

  const handleOpenDetail = useCallback((restaurant) => {
    onOpenDetail?.(restaurant);
  }, [onOpenDetail]);

  return (
    <div style={{ position:'fixed', top:0, left:0, right:0, bottom:-16 }} className="relative">
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .spoonz-marker { background:transparent !important; border:none !important; }
        .leaflet-popup-content-wrapper {
          border-radius:16px !important;
          box-shadow:0 8px 30px rgba(0,0,0,0.12) !important;
          padding:0 !important; overflow:hidden;
        }
        .leaflet-popup-content { margin:0 !important; }
        .leaflet-popup-tip-container { display:none !important; }
      `}</style>

      <MapContainer center={defaultPosition} zoom={15} zoomControl={false} className="w-full h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        {restaurants.map(r => (
          <RestaurantMarker key={r.id} restaurant={r} onOpenDetail={handleOpenDetail}/>
        ))}
      </MapContainer>

      {/* Modal ajout / note — déclenché depuis FloatingBar via App */}
      {modal && (
        <ReviewModal
          mode={modal.mode}
          place={modal.place}
          existingRestaurant={modal.restaurant}
          onClose={() => onModalChange(null)}
          onSuccess={() => onModalChange(null)}
        />
      )}
    </div>
  );
}