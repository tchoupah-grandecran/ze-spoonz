import React, { useState } from 'react';
import { Loader2, ThumbsUp, ThumbsDown, Camera, X as XIcon } from 'lucide-react';
import { addReview, createRestaurantWithReview } from '../services/reviewService';

// ─────────────────────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────────────────────

const SPOON_PATH = 'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

const POSITIVE_NOTES = [
  {
    id: 'silver',
    color: '#94a3b8',
    label: 'À faire une fois',
    sublabel: 'Correct, sans plus',
  },
  {
    id: 'gold',
    color: '#f59e0b',
    label: 'On peut y retourner',
    sublabel: 'Une bonne adresse',
  },
  {
    id: 'holy',
    color: '#f59e0b',
    label: 'Tous les jours s\'il faut',
    sublabel: 'Une pépite absolue',
  },
];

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
// ICÔNE CUILLÈRE
// ─────────────────────────────────────────────────────────────

function SpoonIcon({ note, size = 28 }) {
  if (note === 'broken') return (
    <span style={{ position: 'relative', display: 'inline-flex', width: size, height: size }}>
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

  if (note === 'holy') return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width={size} height={size}>
      <path fill="#78350f" d="M64 240c0-35.3 28.7-64 64-64h1.6c7.4-36.5 39.7-64 78.4-64c15 0 29 4.1 40.9 11.2C262.2 97.5 289 80 320 80s57.8 17.6 71.1 43.2c12-7.1 26-11.2 40.9-11.2c38.7 0 71 27.5 78.4 64h1.6c35.3 0 64 28.7 64 64c0 11.7-3.1 22.6-8.6 32H72.6c-5.5-9.4-8.6-20.3-8.6-32z"/>
      <path fill="#f59e0b" d="M64 347.4c0-15.1 12.3-27.4 27.4-27.4h457.1c15.1 0 27.4 12.3 27.4 27.4c0 70.5-44.4 130.7-106.7 154.1l-1.7 14.5c-2 16-15.6 28-31.8 28H204.2c-16.1 0-29.8-12-31.8-28l-1.8-14.4C108.4 478.1 64 417.9 64 347.4z"/>
    </svg>
  );

  const colors = { silver: '#94a3b8', gold: '#f59e0b' };
  return (
    <svg viewBox="0 0 512 512" width={size} height={size}
      style={{ transform: 'rotate(180deg)' }} fill={colors[note] ?? '#f59e0b'}>
      <path d={SPOON_PATH} />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPOSANT
// ─────────────────────────────────────────────────────────────

/**
 * Props :
 *   mode                — 'new_resto' | 'add_note'
 *   place               — GooglePlace (mode new_resto)
 *   existingRestaurant  — { id, name, address, cuisine } (mode add_note)
 *   onClose             — () => void
 *   onSuccess           — () => void
 */
export default function ReviewModal({ mode, place, existingRestaurant, onClose, onSuccess }) {
  // Étape 1 : null | true | false
  const [recommended, setRecommended] = useState(null);

  // Étape 2 (si recommended === true)
  const [note, setNote]       = useState(null);
  const [comment, setComment] = useState('');
  const [cuisine, setCuisine] = useState(existingRestaurant?.cuisine ?? null);
  const [dishPhotoFile, setDishPhotoFile]       = useState(null);
  const [dishPhotoPreview, setDishPhotoPreview] = useState(null);
  const fileInputRef = React.useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const restaurantName    = mode === 'add_note' ? existingRestaurant?.name    : place?.name;
  const restaurantAddress = mode === 'add_note' ? existingRestaurant?.address : place?.formatted_address;

  // ── Soumission ────────────────────────────────────────────

  const handleSubmit = async () => {
    if (recommended === null) { setError('Indique si tu recommandes ce restaurant.'); return; }
    if (recommended && !note)  { setError('Choisis un niveau de recommandation.');    return; }

    setLoading(true);
    setError('');

    try {
      const reviewData = {
        recommended,
        note:    recommended ? note : 'broken',
        comment,
        dishPhotoFile,
      };

      if (mode === 'add_note') {
        await addReview(existingRestaurant.id, reviewData);
      } else {
        await createRestaurantWithReview(
          { place, cuisine },
          reviewData
        );
      }
      onSuccess();
    } catch (e) {
      console.error(e);
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setLoading(false);
    }
  };

  // ── Rendu ─────────────────────────────────────────────────

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 3000,
        background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 480,
          background: '#fff', borderRadius: '24px 24px 0 0',
          padding: '24px 20px calc(env(safe-area-inset-bottom, 0px) + 32px)',
          boxShadow: '0 -8px 40px rgba(0,0,0,0.15)',
          maxHeight: '92vh', overflowY: 'auto',
        }}
      >
        {/* Handle */}
        <div style={{ width: 36, height: 4, background: '#e7e5e4', borderRadius: 99, margin: '0 auto 20px' }} />

        {/* Header */}
        <p style={{ margin: '0 0 2px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {mode === 'add_note' ? 'Ajoute ta note' : 'Nouveau restaurant'}
        </p>
        <h2 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 900, color: '#1c1917' }}>
          {restaurantName}
        </h2>
        {restaurantAddress && (
          <p style={{ margin: '0 0 24px', fontSize: 12, color: '#a8a29e' }}>
            {restaurantAddress}
          </p>
        )}

        {/* Cuisine (mode new_resto uniquement) */}
        {mode === 'new_resto' && (
          <div style={{ marginBottom: 24 }}>
            <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Type de cuisine
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {CUISINES.map(({ id, label }) => (
                <button key={id} type="button" onClick={() => setCuisine(cuisine === id ? null : id)} style={{
                  padding: '10px 12px', borderRadius: 10, textAlign: 'left', fontSize: 13,
                  border: cuisine === id ? '2px solid #14b8a6' : '2px solid #e7e5e4',
                  background: cuisine === id ? '#f0fdfa' : '#fafaf9',
                  color: cuisine === id ? '#0f766e' : '#57534e',
                  fontWeight: cuisine === id ? 700 : 500, cursor: 'pointer',
                }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── ÉTAPE 1 : Recommande ou pas ── */}
        <div style={{ marginBottom: 24 }}>
          <p style={{ margin: '0 0 12px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Tu recommandes ?
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>

            {/* Oui */}
            <button
              type="button"
              onClick={() => { setRecommended(true); setNote(null); }}
              style={{
                padding: '16px 12px',
                borderRadius: 14,
                border: recommended === true ? '2px solid #22c55e' : '2px solid #e7e5e4',
                background: recommended === true ? '#f0fdf4' : '#fafaf9',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                cursor: 'pointer', transition: 'all .15s',
                transform: recommended === true ? 'scale(1.02)' : 'scale(1)',
              }}
            >
              <ThumbsUp size={22} color={recommended === true ? '#22c55e' : '#a8a29e'}
                fill={recommended === true ? '#22c55e' : 'none'} />
              <span style={{ fontSize: 13, fontWeight: 800, color: recommended === true ? '#16a34a' : '#78716c' }}>
                Je recommande
              </span>
            </button>

            {/* Non */}
            <button
              type="button"
              onClick={() => { setRecommended(false); setNote(null); }}
              style={{
                padding: '16px 12px',
                borderRadius: 14,
                border: recommended === false ? '2px solid #ef4444' : '2px solid #e7e5e4',
                background: recommended === false ? '#fef2f2' : '#fafaf9',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                cursor: 'pointer', transition: 'all .15s',
                transform: recommended === false ? 'scale(1.02)' : 'scale(1)',
              }}
            >
              <ThumbsDown size={22} color={recommended === false ? '#ef4444' : '#a8a29e'}
                fill={recommended === false ? '#ef4444' : 'none'} />
              <span style={{ fontSize: 13, fontWeight: 800, color: recommended === false ? '#dc2626' : '#78716c' }}>
                Je déconseille
              </span>
            </button>
          </div>
        </div>

        {/* ── ÉTAPE 2 : Niveau (si recommended) ── */}
        {recommended === true && (
          <div style={{ marginBottom: 24, animation: 'slideDown .2s ease' }}>
            <p style={{ margin: '0 0 12px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Quel niveau ?
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {POSITIVE_NOTES.map(({ id, color, label, sublabel }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setNote(id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    padding: '14px 16px', borderRadius: 14,
                    border: note === id ? `2px solid ${color}` : '2px solid #e7e5e4',
                    background: note === id ? `${color}15` : '#fafaf9',
                    cursor: 'pointer', transition: 'all .15s',
                    transform: note === id ? 'scale(1.01)' : 'scale(1)',
                  }}
                >
                  <SpoonIcon note={id} size={26} />
                  <div style={{ textAlign: 'left' }}>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: note === id ? color : '#1c1917' }}>
                      {label}
                    </p>
                    <p style={{ margin: 0, fontSize: 11, color: '#a8a29e', fontWeight: 600 }}>
                      {sublabel}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message cuillère cassée */}
        {recommended === false && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '14px 16px', borderRadius: 14,
            background: '#fef2f2', border: '2px solid #fecaca',
            marginBottom: 24,
          }}>
            <SpoonIcon note="broken" size={26} />
            <div>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#dc2626' }}>Cuillère cassée</p>
              <p style={{ margin: 0, fontSize: 11, color: '#f87171', fontWeight: 600 }}>À éviter pour la bande</p>
            </div>
          </div>
        )}

        {/* Commentaire */}
        {recommended !== null && (
          <div style={{ marginBottom: 24 }}>
            <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Commentaire <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(facultatif)</span>
            </p>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              rows={3}
              placeholder="Ton avis en quelques mots…"
              style={{
                width: '100%', padding: '12px', borderRadius: 12, fontSize: 13,
                border: '2px solid #e7e5e4', background: '#fafaf9',
                resize: 'none', outline: 'none',
                boxSizing: 'border-box', fontFamily: 'inherit', color: '#1c1917',
              }}
            />
          </div>
        )}

        {/* Photo du plat */}
        {recommended !== null && (
          <div style={{ marginBottom: 24 }}>
            <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Photo du plat <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(facultatif)</span>
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 5 * 1024 * 1024) return; // 5 Mo max, silencieux
                setDishPhotoFile(file);
                setDishPhotoPreview(URL.createObjectURL(file));
              }}
              style={{ display: 'none' }}
            />

            {dishPhotoPreview ? (
              <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', height: 160 }}>
                <img src={dishPhotoPreview} alt="Aperçu" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button
                  type="button"
                  onClick={() => {
                    setDishPhotoFile(null);
                    setDishPhotoPreview(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  style={{
                    position: 'absolute', top: 8, right: 8,
                    width: 28, height: 28, borderRadius: '50%',
                    background: 'rgba(28,25,23,0.6)', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <XIcon size={14} color="white" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  width: '100%', padding: '20px',
                  borderRadius: 14, border: '2px dashed #e7e5e4',
                  background: '#fafaf9',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                  cursor: 'pointer',
                }}
              >
                <Camera size={22} color="#a8a29e" />
                <span style={{ fontSize: 12, fontWeight: 700, color: '#a8a29e' }}>
                  Ajouter une photo
                </span>
              </button>
            )}
          </div>
        )}

        {/* Erreur */}
        {error && (
          <div style={{ padding: '10px 14px', background: '#fef2f2', color: '#dc2626', fontSize: 12, fontWeight: 700, borderRadius: 10, marginBottom: 16 }}>
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading || recommended === null || (recommended && !note)}
          style={{
            width: '100%', padding: '16px', borderRadius: 14,
            background: loading || recommended === null || (recommended && !note) ? '#e7e5e4' : '#1c1917',
            color: loading || recommended === null || (recommended && !note) ? '#a8a29e' : 'white',
            fontWeight: 900, fontSize: 15, border: 'none',
            cursor: loading || recommended === null || (recommended && !note) ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            transition: 'all .15s',
          }}
        >
          {loading
            ? <><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> Enregistrement…</>
            : 'Partager ma note'
          }
        </button>
      </div>

      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}