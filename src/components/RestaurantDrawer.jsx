import React, { useEffect, useRef, useState } from 'react';
import { X, MapPin, Phone, Globe, Star, ChevronRight, ExternalLink } from 'lucide-react';

// ─── CONFIG (miroir MapComponent) ────────────────────────────
const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée',      bg: '#fef2f2' },
  wood:   { color: '#92400e', label: 'En bois',     bg: '#fef3c7' },
  silver: { color: '#94a3b8', label: 'Argent',      bg: '#f1f5f9' },
  gold:   { color: '#f59e0b', label: 'Or',          bg: '#fffbeb' },
  holy:   { color: '#f59e0b', label: 'Bowl doré',   bg: '#fefce8' },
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

// ─── UTILITAIRES ─────────────────────────────────────────────

function getDominantNote(reviews = []) {
  if (!reviews.length) return 'gold';
  return [...reviews].sort(
    (a, b) => NOTE_ORDER.indexOf(b.note) - NOTE_ORDER.indexOf(a.note)
  )[0].note;
}

function getInitials(name = '') {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

function formatDate(val) {
  if (!val) return '';
  const d = val?.toDate ? val.toDate() : new Date(val);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

// ─── SPOON ICON ───────────────────────────────────────────────
function SpoonIcon({ note, size = 14 }) {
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

// ─── NOTE DISTRIBUTION BAR ────────────────────────────────────
function NoteDistribution({ reviews }) {
  if (!reviews.length) return null;
  const total = reviews.length;
  const counts = NOTE_ORDER.reduce((acc, n) => {
    acc[n] = reviews.filter(r => r.note === n).length;
    return acc;
  }, {});

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {[...NOTE_ORDER].reverse().map(n => {
        const count = counts[n];
        if (!count) return null;
        const pct = Math.round((count / total) * 100);
        const cfg = NOTE_CONFIG[n];
        return (
          <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, width: 80, flexShrink: 0 }}>
              <SpoonIcon note={n} size={12} />
              <span style={{ fontSize: 11, fontWeight: 700, color: cfg.color }}>{cfg.label}</span>
            </div>
            <div style={{ flex: 1, height: 6, background: '#f5f5f4', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: 999,
                background: cfg.color,
                width: `${pct}%`,
                transition: 'width .6s cubic-bezier(.4,0,.2,1)',
              }} />
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#a8a29e', width: 24, textAlign: 'right', flexShrink: 0 }}>
              {count}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── REVIEW CARD ──────────────────────────────────────────────
function ReviewCard({ review }) {
  const cfg = NOTE_CONFIG[review.note] ?? NOTE_CONFIG.gold;
  const initials = getInitials(review.displayName);

  return (
    <div style={{
      background: '#fafaf9',
      borderRadius: 16,
      padding: '14px 14px 12px',
      border: '1.5px solid #f5f5f4',
    }}>
      {/* Header : avatar + nom + note */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        {/* Avatar */}
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: '#ede9fe',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            overflow: 'hidden', fontSize: 11, fontWeight: 700, color: '#6d28d9',
          }}>
            {review.photoURL
              ? <img src={review.photoURL} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : initials}
          </div>
          <div style={{
            position: 'absolute', bottom: -2, right: -2,
            width: 16, height: 16, borderRadius: '50%',
            background: 'white', border: `1.5px solid ${cfg.color}30`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          }}>
            <SpoonIcon note={review.note} size={8} />
          </div>
        </div>

        {/* Nom + date */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 800, color: '#1c1917' }}>
            {review.displayName}
          </p>
          <p style={{ margin: 0, fontSize: 10, color: '#a8a29e', fontWeight: 600 }}>
            {formatDate(review.createdAt)}
          </p>
        </div>

        {/* Badge note */}
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 10, fontWeight: 800,
          padding: '3px 8px', borderRadius: 999,
          background: cfg.bg, color: cfg.color,
          textTransform: 'uppercase', letterSpacing: '0.05em',
          flexShrink: 0,
        }}>
          <SpoonIcon note={review.note} size={9} />
          {cfg.label}
        </span>
      </div>

      {/* Commentaire */}
      {review.comment && (
        <p style={{
          margin: 0, fontSize: 13, color: '#57534e',
          lineHeight: 1.5, fontStyle: 'italic',
        }}>
          « {review.comment} »
        </p>
      )}
    </div>
  );
}

// ─── DRAWER PRINCIPAL ─────────────────────────────────────────
export default function RestaurantDrawer({ restaurant, onClose }) {
  const [visible, setVisible] = useState(false);
  const scrollRef = useRef(null);

  // Animation d'entrée
  useEffect(() => {
    if (restaurant) {
      requestAnimationFrame(() => setVisible(true));
    } else {
      setVisible(false);
    }
  }, [restaurant]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 300); // attend la transition
  };

  if (!restaurant) return null;

  const reviews      = restaurant.reviews ?? [];
  const dominant     = getDominantNote(reviews);
  const cfg          = NOTE_CONFIG[dominant];
  const cuisineLabel = CUISINES.find(c => c.id === restaurant.cuisine)?.label ?? null;

  // Trier les reviews du plus récent au plus ancien
  const sortedReviews = [...reviews].sort((a, b) => {
    const da = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
    const db_ = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
    return db_ - da;
  });

  return (
    <>
      <style>{`
        @keyframes drawerIn {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
        @keyframes drawerOut {
          from { transform: translateY(0); }
          to   { transform: translateY(100%); }
        }
        .drawer-scroll::-webkit-scrollbar { display: none; }
      `}</style>

      {/* Backdrop */}
      <div
        onClick={handleClose}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.4)',
          backdropFilter: 'blur(3px)',
          zIndex: 4000,
          opacity: visible ? 1 : 0,
          transition: 'opacity .3s ease',
        }}
      />

      {/* Drawer */}
      <div
        style={{
          position: 'fixed',
          left: 0, right: 0, bottom: 0,
          zIndex: 4001,
          background: 'white',
          borderRadius: '24px 24px 0 0',
          boxShadow: '0 -8px 40px rgba(0,0,0,0.18)',
          maxHeight: '90vh',
          display: 'flex', flexDirection: 'column',
          transform: visible ? 'translateY(0)' : 'translateY(100%)',
          transition: 'transform .32s cubic-bezier(.4,0,.2,1)',
        }}
      >
        {/* Handle */}
        <div style={{
          width: 36, height: 4, background: '#e7e5e4',
          borderRadius: 99, margin: '14px auto 0', flexShrink: 0,
        }} />

        {/* Scrollable content */}
        <div
          ref={scrollRef}
          className="drawer-scroll"
          style={{ overflowY: 'auto', flex: 1, paddingBottom: 'env(safe-area-inset-bottom, 24px)' }}
        >
          {/* ── HEADER ── */}
          <div style={{ padding: '16px 20px 0' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 6 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                {cuisineLabel && (
                  <p style={{ margin: '0 0 4px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {cuisineLabel}
                  </p>
                )}
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: '#1c1917', lineHeight: 1.2 }}>
                  {restaurant.name}
                </h2>
              </div>

              {/* Badge note dominante */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: cfg.bg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <SpoonIcon note={dominant} size={24} />
                </div>
                <span style={{ fontSize: 9, fontWeight: 800, color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {cfg.label}
                </span>
              </div>
            </div>

            {/* Adresse */}
            {restaurant.address && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 14 }}>
                <MapPin size={13} color="#a8a29e" style={{ flexShrink: 0, marginTop: 1 }} />
                <p style={{ margin: 0, fontSize: 12, color: '#78716c', lineHeight: 1.4 }}>
                  {restaurant.address}
                </p>
              </div>
            )}

            {/* Liens : téléphone + site */}
            {(restaurant.phone || restaurant.website || restaurant.googleRating) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
                {restaurant.googleRating && (
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    fontSize: 12, fontWeight: 700,
                    padding: '6px 10px', borderRadius: 10,
                    background: '#fffbeb', color: '#92400e',
                  }}>
                    <Star size={12} fill="#f59e0b" color="#f59e0b" />
                    {restaurant.googleRating} Google
                  </span>
                )}
                {restaurant.phone && (
                  <a href={`tel:${restaurant.phone}`} style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    fontSize: 12, fontWeight: 700,
                    padding: '6px 10px', borderRadius: 10,
                    background: '#f5f5f4', color: '#57534e',
                    textDecoration: 'none',
                  }}>
                    <Phone size={12} color="#a8a29e" />
                    {restaurant.phone}
                  </a>
                )}
                {restaurant.website && (
                  <a href={restaurant.website} target="_blank" rel="noopener noreferrer" style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    fontSize: 12, fontWeight: 700,
                    padding: '6px 10px', borderRadius: 10,
                    background: '#f5f5f4', color: '#57534e',
                    textDecoration: 'none',
                  }}>
                    <Globe size={12} color="#a8a29e" />
                    Site web
                    <ExternalLink size={10} color="#a8a29e" />
                  </a>
                )}
              </div>
            )}

            <div style={{ height: 1, background: '#f5f5f4', marginBottom: 20 }} />
          </div>

          {/* ── STATISTIQUES NOTES ── */}
          {reviews.length > 0 && (
            <div style={{ padding: '0 20px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 14 }}>
                <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Notes
                </p>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#d4d4d4' }}>
                  {reviews.length} avis
                </span>
              </div>
              <NoteDistribution reviews={reviews} />
              <div style={{ height: 1, background: '#f5f5f4', marginTop: 20 }} />
            </div>
          )}

          {/* ── AVIS ── */}
          <div style={{ padding: '0 20px 32px' }}>
            <p style={{ margin: '0 0 14px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Avis de la communauté
            </p>

            {sortedReviews.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 0' }}>
                <svg viewBox="0 0 512 512" width={36} height={36}
                  style={{ transform: 'rotate(180deg)', opacity: 0.12, display: 'block', margin: '0 auto 12px' }}
                  fill="#a8a29e">
                  <path d={SPOON_SVG_PATH} />
                </svg>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#d4d4d4' }}>
                  Aucun avis pour l'instant
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {sortedReviews.map((r, i) => (
                  <ReviewCard key={i} review={r} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bouton fermer fixe en haut à droite */}
        <button
          onClick={handleClose}
          style={{
            position: 'absolute', top: 16, right: 16,
            width: 32, height: 32, borderRadius: '50%',
            background: '#f5f5f4', border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={15} color="#78716c" />
        </button>
      </div>
    </>
  );
}