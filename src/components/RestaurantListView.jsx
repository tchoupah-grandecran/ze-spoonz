import React, { useState } from 'react';
import { MapPin, Clock } from 'lucide-react';

const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée',    bg: '#fef2f2' },
  silver: { color: '#94a3b8', label: 'Argent',    bg: '#f1f5f9' },
  gold:   { color: '#f59e0b', label: 'Or',        bg: '#fffbeb' },
  holy:   { color: '#f59e0b', label: 'Bowl doré', bg: '#fefce8' },
  wood:   { color: '#92400e', label: 'En bois',   bg: '#fef3c7' },
};
const NOTE_ORDER = ['broken', 'wood', 'silver', 'gold', 'holy'];
const SPOON_PATH = 'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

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

const FILTERS = [
  { id: 'all',    label: 'Tous' },
  { id: 'holy',   label: 'Bowl doré' },
  { id: 'gold',   label: 'Or' },
  { id: 'silver', label: 'Argent' },
  { id: 'wood',   label: 'En bois' },
  { id: 'broken', label: 'Cassée' },
];

function getDominantNote(restaurant) {
  return restaurant.dominantNote ?? 'gold';
}

function formatLastVisit(val) {
  if (!val) return null;
  const d    = val?.toDate ? val.toDate() : new Date(val);
  const now  = new Date();
  const days = Math.floor((now - d) / 86_400_000);
  if (days === 0) return "aujourd'hui";
  if (days === 1) return 'hier';
  if (days < 7)  return `il y a ${days}j`;
  if (days < 30) return `il y a ${Math.floor(days / 7)} sem.`;
  if (days < 365) return `il y a ${Math.floor(days / 30)} mois`;
  return `il y a ${Math.floor(days / 365)} an${Math.floor(days / 365) > 1 ? 's' : ''}`;
}

function SpoonIcon({ note, size = 11 }) {
  const cfg = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;
  if (note === 'broken') return (
    <span style={{ position: 'relative', display: 'inline-flex', width: size, height: size, flexShrink: 0 }}>
      <svg viewBox="0 0 512 512" width={size} height={size}
        style={{ transform: 'rotate(180deg)', opacity: 0.45 }} fill="#9ca3af">
        <path d={SPOON_PATH} />
      </svg>
      <svg viewBox="0 0 512 512" width={size} height={size}
        style={{ position: 'absolute', top: 0, left: 0 }}
        stroke="#ef4444" strokeWidth="70" strokeLinecap="round">
        <line x1="80" y1="80" x2="432" y2="432" />
        <line x1="432" y1="80" x2="80" y2="432" />
      </svg>
    </span>
  );
  return (
    <svg viewBox="0 0 512 512" width={size} height={size}
      style={{ transform: 'rotate(180deg)', flexShrink: 0 }} fill={cfg.color}>
      <path d={SPOON_PATH} />
    </svg>
  );
}

// ── Tendance : compare les 3 dernières reviews à la moyenne ──
function TrendBadge({ restaurant }) {
  const count = restaurant.reviewCount ?? 0;
  if (count < 4) return null; // pas assez de données

  // On ne peut calculer la tendance qu'avec les reviews chargées
  // Ici on utilise uniquement dominantNote vs un seuil simple
  // (La tendance précise nécessite useReviews — trop coûteux en liste)
  return null;
}

function RestaurantCard({ restaurant, onOpenDetail, index }) {
  const dominant     = getDominantNote(restaurant);
  const cfg          = NOTE_CONFIG[dominant] ?? NOTE_CONFIG.gold;
  const cuisineLabel = CUISINES.find(c => c.id === restaurant.cuisine)?.label ?? null;
  const reviewCount  = restaurant.reviewCount ?? 0;
  const lastVisit    = formatLastVisit(restaurant.lastReviewAt);

  return (
    <button
      onClick={() => onOpenDetail?.(restaurant)}
      style={{
        display: 'block', width: '100%', textAlign: 'left',
        background: 'white', border: 'none', borderRadius: 20,
        boxShadow: '0 2px 16px rgba(0,0,0,0.07)', padding: '16px',
        cursor: 'pointer',
        animation: 'cardIn .3s ease both',
        animationDelay: `${index * 40}ms`,
        transition: 'box-shadow .15s, transform .15s',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.13)';
        e.currentTarget.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = '0 2px 16px rgba(0,0,0,0.07)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      {/* Ligne 1 : nom + badge note */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, marginBottom: 6 }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 900, color: '#1c1917', lineHeight: 1.3, flex: 1 }}>
          {restaurant.name}
        </h3>
        <span style={{
          flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 10, fontWeight: 800, padding: '3px 8px', borderRadius: 999,
          background: cfg.bg, color: cfg.color,
          textTransform: 'uppercase', letterSpacing: '0.05em',
        }}>
          <SpoonIcon note={dominant} size={9} />
          {cfg.label}
        </span>
      </div>

      {/* Ligne 2 : cuisine + adresse */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
        {cuisineLabel && (
          <span style={{ fontSize: 11, fontWeight: 700, color: '#78716c' }}>{cuisineLabel}</span>
        )}
        {cuisineLabel && restaurant.address && (
          <span style={{ fontSize: 11, color: '#d4d4d4' }}>·</span>
        )}
        {restaurant.address && (
          <span style={{ fontSize: 11, color: '#a8a29e', display: 'flex', alignItems: 'center', gap: 3 }}>
            <MapPin size={10} color="#d4d4d4" />
            {restaurant.address.split(',').slice(0, 2).join(',')}
          </span>
        )}
      </div>

      <div style={{ height: 1, background: '#f5f5f4', marginBottom: 10 }} />

      {/* Ligne 3 : compteurs + dernière visite */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>

        {/* Nombre d'avis */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: reviewCount > 0 ? '#1c1917' : '#d4d4d4' }}>
            {reviewCount > 0 ? `${reviewCount} avis` : 'Aucune note'}
          </span>

          {/* Mini distribution visuelle des notes */}
          {reviewCount > 0 && restaurant.noteDistribution && (
            <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', height: 12 }}>
              {NOTE_ORDER.map(n => {
                const count = restaurant.noteDistribution?.[n] ?? 0;
                if (!count) return null;
                const h = Math.max(3, Math.round((count / reviewCount) * 12));
                return (
                  <div key={n} style={{
                    width: 3, height: h, borderRadius: 2,
                    background: NOTE_CONFIG[n].color, opacity: 0.7,
                  }} />
                );
              })}
            </div>
          )}
        </div>

        {/* Dernière visite */}
        {lastVisit && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#a8a29e', fontWeight: 600 }}>
            <Clock size={10} color="#d4d4d4" />
            {lastVisit}
          </span>
        )}
      </div>
    </button>
  );
}

export default function RestaurantListView({ restaurants = [], onOpenDetail }) {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all'
    ? restaurants
    : restaurants.filter(r => getDominantNote(r) === filter);

  return (
    <>
      <style>{`
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* ── Filtres ── */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 9,
        background: 'linear-gradient(to bottom, #fafaf9 82%, transparent)',
        paddingTop: 10, paddingBottom: 14,
      }}>
        <div style={{ overflowX: 'auto', overflowY: 'visible', scrollbarWidth: 'none' }}>
          <div style={{ display: 'flex', gap: 6, padding: '6px 16px 16px', width: 'max-content', minWidth: '100%' }}>
            {FILTERS.map(f => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  style={{
                    flexShrink: 0,
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: '7px 13px', borderRadius: 999, border: 'none',
                    fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    background: active ? '#1c1917' : 'white',
                    color: active ? 'white' : '#78716c',
                    boxShadow: active ? '0 4px 12px rgba(28,25,23,0.22)' : '0 1px 4px rgba(0,0,0,0.07)',
                    transform: active ? 'scale(1.04)' : 'scale(1)',
                    transition: 'all .15s',
                  }}
                >
                  {f.id !== 'all' && <SpoonIcon note={f.id} size={11} />}
                  {f.label}
                  {/* Compteur */}
                  {f.id !== 'all' && (
                    <span style={{
                      fontSize: 10, fontWeight: 800,
                      color: active ? 'rgba(255,255,255,0.6)' : '#d4d4d4',
                    }}>
                      {restaurants.filter(r => getDominantNote(r) === f.id).length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Cards ── */}
      <div style={{ padding: '4px 16px 40px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 60, gap: 12 }}>
            <svg viewBox="0 0 512 512" width={40} height={40}
              style={{ transform: 'rotate(180deg)', opacity: 0.15 }} fill="#a8a29e">
              <path d={SPOON_PATH} />
            </svg>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#a8a29e' }}>Aucun restaurant ici</p>
            <p style={{ margin: 0, fontSize: 12, color: '#d4d4d4', fontWeight: 600 }}>
              {filter === 'all' ? 'Ajoute le premier !' : 'Essaie un autre filtre'}
            </p>
          </div>
        ) : (
          filtered.map((r, i) => (
            <RestaurantCard key={r.id} restaurant={r} onOpenDetail={onOpenDetail} index={i} />
          ))
        )}
      </div>
    </>
  );
}