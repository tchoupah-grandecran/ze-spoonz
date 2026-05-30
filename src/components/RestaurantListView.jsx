import React, { useState } from 'react';
import { ChevronRight, MapPin } from 'lucide-react';

// ─── mirrors from MapComponent ───────────────────────────────
const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée',      bg: '#fef2f2' },
  wood:   { color: '#92400e', label: 'En bois',     bg: '#fef3c7' },
  silver: { color: '#94a3b8', label: 'Argent',      bg: '#f1f5f9' },
  gold:   { color: '#f59e0b', label: 'Or',          bg: '#fffbeb' },
  holy:   { color: '#f59e0b', label: 'Bowl doré', bg: '#fefce8' },
};
const NOTE_ORDER = ['broken', 'wood', 'silver', 'gold', 'holy'];

const SPOON_SVG_PATH =
  'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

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

function getDominantNote(reviews = []) {
  if (!reviews.length) return 'gold';
  return [...reviews].sort(
    (a, b) => NOTE_ORDER.indexOf(b.note) - NOTE_ORDER.indexOf(a.note)
  )[0].note;
}

function getInitials(name = '') {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

function SpoonIcon({ note, size = 16 }) {
  const cfg = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;
  if (note === 'broken') return (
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
  return (
    <svg viewBox="0 0 512 512" width={size} height={size}
      style={{ transform: 'rotate(180deg)', flexShrink: 0 }} fill={cfg.color}>
      <path d={SPOON_SVG_PATH} />
    </svg>
  );
}

function ReviewAvatar({ review }) {
  const cfg = NOTE_CONFIG[review.note] ?? NOTE_CONFIG.gold;
  const initials = getInitials(review.displayName);
  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <div style={{
        width: 28, height: 28, borderRadius: '50%',
        background: '#ede9fe', border: '2px solid white',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden', fontSize: 9, fontWeight: 700, color: '#6d28d9',
      }}>
        {review.photoURL
          ? <img src={review.photoURL} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : initials}
      </div>
      <div style={{
        position: 'absolute', bottom: -3, right: -3,
        width: 14, height: 14, borderRadius: '50%',
        background: 'white', border: `1.5px solid ${cfg.color}30`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
      }}>
        <SpoonIcon note={review.note} size={7} />
      </div>
    </div>
  );
}

function RestaurantCard({ restaurant, onOpenDetail, index }) {
  const reviews      = restaurant.reviews ?? [];
  const dominant     = getDominantNote(reviews);
  const cfg          = NOTE_CONFIG[dominant];
  const lastThree    = [...reviews].reverse().slice(0, 3);
  const cuisineLabel = CUISINES.find(c => c.id === restaurant.cuisine)?.label ?? null;

  const noteCounts = NOTE_ORDER.reduce((acc, n) => {
    acc[n] = reviews.filter(r => r.note === n).length;
    return acc;
  }, {});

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

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
        {cuisineLabel && <span style={{ fontSize: 11, fontWeight: 700, color: '#78716c' }}>{cuisineLabel}</span>}
        {cuisineLabel && restaurant.address && <span style={{ fontSize: 11, color: '#d4d4d4' }}>·</span>}
        {restaurant.address && (
          <span style={{ fontSize: 11, color: '#a8a29e', display: 'flex', alignItems: 'center', gap: 3 }}>
            <MapPin size={10} color="#d4d4d4" />
            {restaurant.address.split(',').slice(0, 2).join(',')}
          </span>
        )}
      </div>

      <div style={{ height: 1, background: '#f5f5f4', marginBottom: 10 }} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {lastThree.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {lastThree.map((r, i) => (
                <div key={i} style={{ marginLeft: i === 0 ? 0 : -8, zIndex: lastThree.length - i }}>
                  <ReviewAvatar review={r} />
                </div>
              ))}
              <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, color: '#a8a29e' }}>
                {reviews.length} avis
              </span>
            </div>
          ) : (
            <span style={{ fontSize: 11, color: '#d4d4d4', fontWeight: 600 }}>Aucune note</span>
          )}
        </div>
      </div>
    </button>
  );
}

const FILTERS = [
  { id: 'all',    label: 'Tous' },
  { id: 'gold',   label: 'Or' },
  { id: 'holy',   label: 'Bowl doré' },
  { id: 'silver', label: 'Argent' },
  { id: 'wood',   label: 'En bois' },
  { id: 'broken', label: 'Cassée' },
];

export default function RestaurantListView({ restaurants = [], onOpenDetail }) {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all'
    ? restaurants
    : restaurants.filter(r => getDominantNote(r.reviews) === filter);

  return (
    <>
      <style>{`
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      {/*
        ── FILTER CHIPS ────────────────────────────────────────────
        sticky: colle au top du scroll container (la div liste dans App.jsx).
        La div liste a déjà paddingTop = 70px (hauteur SearchBar), donc
        top: 0 ici = juste sous la SearchBar flottante, sans double offset.
      */}
      <div style={{
        position: 'sticky',
        top: 0,
        zIndex: 9,
        background: 'linear-gradient(to bottom, #fafaf9 82%, transparent)',
        // Padding vertical généreux = espace pour les ombres haut/bas
        // Pas d'overflow ici — c'est le conteneur "safe" pour les ombres
        paddingTop: 10,
        paddingBottom: 14,
      }}>
        {/*
          Le scroll horizontal est sur un wrapper SÉPARÉ des chips.
          Règle CSS : un élément avec overflow:auto crée un BFC qui clip
          tout ce qui dépasse, padding compris. Solution : l'élément qui
          scroll ne contient pas directement les chips — il contient un
          inner div avec du padding qui donne de l'air aux ombres.
        */}
        <div style={{
          overflowX: 'auto',
          overflowY: 'visible',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
        }}>
          <div style={{
            display: 'flex', gap: 6,
            // Padding intérieur : les ombres des chips "vivent" dans cet espace
            // Le scroll container voit ce padding et ne le clip pas
            padding: '6px 16px 16px',
            width: 'max-content',
            minWidth: '100%',
          }}>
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
                  fontSize: 12, fontWeight: 700,
                  cursor: 'pointer', transition: 'all .15s',
                  background: active ? '#1c1917' : 'white',
                  color: active ? 'white' : '#78716c',
                  boxShadow: active
                    ? '0 4px 12px rgba(28,25,23,0.22)'
                    : '0 1px 4px rgba(0,0,0,0.07)',
                  transform: active ? 'scale(1.04)' : 'scale(1)',
                }}
              >
                {f.id !== 'all' && <SpoonIcon note={f.id} size={11} />}
                {f.label}
              </button>
            );
          })}
          </div>  {/* inner padding div */}
        </div>    {/* scroll div */}
      </div>      {/* sticky wrapper */}

      {/* ── CARDS ─────────────────────────────────────────────── */}
      <div style={{ padding: '4px 16px 40px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 60, gap: 12 }}>
            <svg viewBox="0 0 512 512" width={40} height={40}
              style={{ transform: 'rotate(180deg)', opacity: 0.15 }} fill="#a8a29e">
              <path d={SPOON_SVG_PATH} />
            </svg>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#a8a29e' }}>Aucun restaurant ici</p>
            <p style={{ margin: 0, fontSize: 12, color: '#d4d4d4', fontWeight: 600 }}>
              {filter === 'all' ? 'Ajoute le premier !' : 'Essaie un autre filtre'}
            </p>
          </div>
        ) : (
          filtered.map((r, i) => (
            <RestaurantCard
              key={r.id}
              restaurant={r}
              onOpenDetail={onOpenDetail}
              index={i}
            />
          ))
        )}
      </div>
    </>
  );
}