import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, LocateFixed } from 'lucide-react';
import ReviewModal from './ReviewModal';

// ─────────────────────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────────────────────

const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée' },
  silver: { color: '#94a3b8', label: 'Argent'  },
  gold:   { color: '#f59e0b', label: 'Or'      },
  holy:   { color: '#f59e0b', label: 'Bowl doré' },
};
const NOTE_ORDER  = ['broken', 'silver', 'gold', 'holy'];
const SPOON_PATH  = 'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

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

const DEFAULT_CENTER = [46.603354, 1.888334]; // Centre France
const DEFAULT_ZOOM   = 6;

// ─────────────────────────────────────────────────────────────
// UTILITAIRES
// ─────────────────────────────────────────────────────────────

function getInitials(name = '') {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

function getDominantNote(restaurant) {
  // Utilise le champ dénormalisé en priorité
  if (restaurant.dominantNote) return restaurant.dominantNote;
  return 'gold';
}

// ─────────────────────────────────────────────────────────────
// ICÔNES
// ─────────────────────────────────────────────────────────────

const createSpoonIcon = (dominantNote) => {
  const cfg   = NOTE_CONFIG[dominantNote] ?? NOTE_CONFIG.gold;
  const color = cfg.color;

  if (dominantNote === 'broken') {
    const html = `
      <div style="display:flex;align-items:center;filter:drop-shadow(2px 4px 3px rgba(0,0,0,0.28))">
        <div style="position:relative;width:28px;height:28px;">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="28" height="28"
            style="transform:rotate(180deg);opacity:0.45;" fill="#9ca3af">
            <path d="${SPOON_PATH}"/>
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
      <div style="filter:drop-shadow(2px 4px 3px rgba(0,0,0,0.28))">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="30" height="30">
          <path fill="#78350f" d="M64 240c0-35.3 28.7-64 64-64h1.6c7.4-36.5 39.7-64 78.4-64c15 0 29 4.1 40.9 11.2C262.2 97.5 289 80 320 80s57.8 17.6 71.1 43.2c12-7.1 26-11.2 40.9-11.2c38.7 0 71 27.5 78.4 64h1.6c35.3 0 64 28.7 64 64c0 11.7-3.1 22.6-8.6 32H72.6c-5.5-9.4-8.6-20.3-8.6-32z"/>
          <path fill="${color}" d="M64 347.4c0-15.1 12.3-27.4 27.4-27.4h457.1c15.1 0 27.4 12.3 27.4 27.4c0 70.5-44.4 130.7-106.7 154.1l-1.7 14.5c-2 16-15.6 28-31.8 28H204.2c-16.1 0-29.8-12-31.8-28l-1.8-14.4C108.4 478.1 64 417.9 64 347.4z"/>
        </svg>
      </div>`;
    return L.divIcon({ html, className: 'spoonz-marker', iconSize:[30,30], iconAnchor:[15,30], popupAnchor:[0,-34] });
  }

  const html = `
    <div style="filter:drop-shadow(2px 4px 3px rgba(0,0,0,0.28))">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="30" height="30"
        style="transform:rotate(180deg);" fill="${color}">
        <path d="${SPOON_PATH}"/>
      </svg>
    </div>`;
  return L.divIcon({ html, className: 'spoonz-marker', iconSize:[30,30], iconAnchor:[15,30], popupAnchor:[0,-34] });
};

// ─────────────────────────────────────────────────────────────
// SOUS-COMPOSANT : gestion du zoom / centre via hooks Leaflet
// ─────────────────────────────────────────────────────────────

function MapController({ restaurants, userPosition }) {
  const map = useMap();
  const initialFitDone = useRef(false);

  // 1. Zoom sur la position utilisateur dès qu'elle est connue
  useEffect(() => {
    if (!userPosition) return;
    map.setView(userPosition, 14, { animate: true });
  }, [userPosition, map]);

  // 2. FitBounds sur les markers si pas de géoloc et markers présents
  useEffect(() => {
    if (initialFitDone.current) return;
    if (userPosition) return; // géoloc prioritaire
    if (!restaurants.length) return;

    const coords = restaurants
      .map(r => Array.isArray(r.coords) ? r.coords : null)
      .filter(Boolean);
    if (!coords.length) return;

    const bounds = L.latLngBounds(coords);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true });
    initialFitDone.current = true;
  }, [restaurants, userPosition, map]);

  return null;
}

// ─────────────────────────────────────────────────────────────
// RESTAURANT MARKER
// ─────────────────────────────────────────────────────────────

function RestaurantMarker({ restaurant, onOpenDetail }) {
  const position = Array.isArray(restaurant.coords)
    ? restaurant.coords
    : [restaurant.coords?.lat, restaurant.coords?.lng];
  if (!position[0] || !position[1]) return null;

  const dominant     = getDominantNote(restaurant);
  const cfg          = NOTE_CONFIG[dominant] ?? NOTE_CONFIG.gold;
  const callbackId   = `spoonz_detail_${restaurant.id}`;
  const cuisineLabel = CUISINES.find(c => c.id === restaurant.cuisine)?.label ?? '';
  const reviewCount  = restaurant.reviewCount ?? 0;

  useEffect(() => {
    window[callbackId] = () => onOpenDetail(restaurant);
    return () => { delete window[callbackId]; };
  }, [restaurant, onOpenDetail, callbackId]);

  const popupHTML = `
    <div style="font-family:system-ui,sans-serif;width:220px;padding:14px 14px 12px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:4px;">
        <h3 style="margin:0;font-size:13px;font-weight:900;color:#1c1917;line-height:1.3;flex:1;">${restaurant.name}</h3>
        <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:${cfg.color}20;color:${cfg.color};white-space:nowrap;flex-shrink:0;text-transform:uppercase;letter-spacing:.04em;">${cfg.label}</span>
      </div>
      ${cuisineLabel ? `<p style="margin:0 0 10px;font-size:11px;font-weight:700;color:#a8a29e;text-transform:uppercase;letter-spacing:.06em;">${cuisineLabel}</p>` : '<div style="margin-bottom:10px;"></div>'}
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:11px;font-weight:700;color:#a8a29e;">${reviewCount} avis</span>
        <button onclick="window['${callbackId}']()" style="display:flex;align-items:center;gap:3px;padding:6px 10px;border-radius:8px;background:#1c1917;color:white;font-size:11px;font-weight:700;border:none;cursor:pointer;">
          Plus d'infos
          <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
        </button>
      </div>
    </div>`;

  return (
    <Marker position={position} icon={createSpoonIcon(dominant)}>
      <Popup closeButton={false} className="spoonz-popup">
        <div dangerouslySetInnerHTML={{ __html: popupHTML }} />
      </Popup>
    </Marker>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────

export default function MapComponent({ restaurants = [], modal, onModalChange, onOpenDetail }) {
  const [userPosition, setUserPosition] = useState(null);
  const [locating, setLocating]         = useState(false);
  const mapRef = useRef(null);

  // Géolocalisation automatique au premier chargement
  useEffect(() => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserPosition([coords.latitude, coords.longitude]);
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000, maximumAge: 60_000 }
    );
  }, []);

  const handleLocate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserPosition([coords.latitude, coords.longitude]);
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000 }
    );
  };

  const handleOpenDetail = useCallback((restaurant) => {
    onOpenDetail?.(restaurant);
  }, [onOpenDetail]);

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: -16 }} className="relative">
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

      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        zoomControl={false}
        className="w-full h-full"
        ref={mapRef}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />

        <MapController restaurants={restaurants} userPosition={userPosition} />

        {/* Marqueur position utilisateur */}
        {userPosition && (
          <Marker
            position={userPosition}
            icon={L.divIcon({
              html: `<div style="width:14px;height:14px;border-radius:50%;background:#3b82f6;border:3px solid white;box-shadow:0 0 0 4px rgba(59,130,246,0.25);"></div>`,
              className: 'spoonz-marker',
              iconSize: [14, 14],
              iconAnchor: [7, 7],
            })}
          />
        )}

        {restaurants.map(r => (
          <RestaurantMarker key={r.id} restaurant={r} onOpenDetail={handleOpenDetail} />
        ))}
      </MapContainer>

      {/* Bouton "Me localiser" */}
      <button
        onClick={handleLocate}
        style={{
          position: 'absolute',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)',
          right: 16,
          zIndex: 500,
          width: 44, height: 44,
          borderRadius: '50%',
          background: 'white',
          border: 'none',
          boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        {locating
          ? <Loader2 size={18} color="#3b82f6" style={{ animation: 'spin 1s linear infinite' }} />
          : <LocateFixed size={18} color="#3b82f6" />
        }
      </button>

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