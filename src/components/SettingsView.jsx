import React, { useState, useRef } from 'react';
import { auth, db, storage } from '../firebase';
import { updateProfile } from 'firebase/auth';
import { doc, updateDoc, getDocs, query, collection } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { ChevronLeft, Camera, Loader2, Check, LogOut } from 'lucide-react';

// ─── CONFIG (miroir MapComponent) ────────────────────────────
const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée' },
  wood:   { color: '#92400e', label: 'En bois' },
  silver: { color: '#94a3b8', label: 'Argent'  },
  gold:   { color: '#f59e0b', label: 'Or'      },
  holy:   { color: '#f59e0b', label: 'Bowl doré' },
};
const NOTE_ORDER = ['broken', 'wood', 'silver', 'gold', 'holy'];
const SPOON_SVG_PATH = 'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

function getInitials(name = '') {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

function formatMemberSince(val) {
  if (!val) return '—';
  const d = val?.toDate ? val.toDate() : new Date(val);
  return d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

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

// ─── STAT CARD ────────────────────────────────────────────────
function StatCard({ value, label, accent, icon }) {
  return (
    <div style={{
      flex: 1,
      background: '#fafaf9',
      border: '1.5px solid #f5f5f4',
      borderRadius: 16,
      padding: '14px 12px',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
      minWidth: 0,
    }}>
      {icon && <div style={{ marginBottom: 2 }}>{icon}</div>}
      <span style={{ fontSize: 24, fontWeight: 900, color: accent ?? '#1c1917', lineHeight: 1 }}>
        {value}
      </span>
      <span style={{ fontSize: 10, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: 'center' }}>
        {label}
      </span>
    </div>
  );
}

// ─── COMPOSANT PRINCIPAL ──────────────────────────────────────
export default function SettingsView({ profile, restaurants, onBack, onLogout, onProfileUpdate }) {
  const user = auth.currentUser;

  // Stats calculées
  const restosAdded = restaurants.filter(r =>
    r.reviews?.some(rv => rv.userId === user?.uid)
  ).length;

  const allUserReviews = restaurants.flatMap(r =>
    (r.reviews ?? []).filter(rv => rv.userId === user?.uid)
  );
  const notesPosted = allUserReviews.length;

  // Nom modifiable
  const [displayName, setDisplayName]   = useState(user?.displayName ?? '');
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameLoading, setNameLoading]   = useState(false);
  const [nameSuccess, setNameSuccess]   = useState(false);
  const [nameError, setNameError]       = useState('');
  const nameInputRef = useRef(null);

  // Photo
  const [photoURL, setPhotoURL]         = useState(user?.photoURL ?? null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError]     = useState('');
  const fileInputRef = useRef(null);

  // ─── Mise à jour rétroactive des reviews ─────────────────────
  const updateReviewsInAllRestaurants = async (updates) => {
    const q = query(collection(db, 'restaurants'));
    const snap = await getDocs(q);
    const writes = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const reviews = data.reviews ?? [];
      let changed = false;
      const updatedReviews = reviews.map((r) => {
        if (r.userId !== user.uid) return r;
        changed = true;
        return { ...r, ...updates };
      });
      if (changed) {
        writes.push(updateDoc(doc(db, 'restaurants', docSnap.id), { reviews: updatedReviews }));
      }
    });
    await Promise.all(writes);
  };

  const handleSaveName = async () => {
    if (!displayName.trim()) { setNameError('Le nom ne peut pas être vide.'); return; }
    setNameLoading(true); setNameError(''); setNameSuccess(false);
    try {
      await updateProfile(user, { displayName: displayName.trim() });
      await updateDoc(doc(db, 'utilisateurs', user.uid), { displayName: displayName.trim() });
      await updateReviewsInAllRestaurants({ displayName: displayName.trim() });
      onProfileUpdate?.({ ...profile, displayName: displayName.trim() });
      setNameSuccess(true);
      setIsEditingName(false);
      setTimeout(() => setNameSuccess(false), 2500);
    } catch (e) {
      console.error(e);
      setNameError('Impossible de sauvegarder.');
    } finally {
      setNameLoading(false);
    }
  };

  const handleNameKeyDown = (e) => {
    if (e.key === 'Enter') handleSaveName();
    if (e.key === 'Escape') {
      setDisplayName(user?.displayName ?? '');
      setIsEditingName(false);
      setNameError('');
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setPhotoError('Photo trop lourde (max 5 Mo).'); return; }
    setPhotoLoading(true); setPhotoError('');
    try {
      const storageRef = ref(storage, `avatars/${user.uid}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await updateProfile(user, { photoURL: url });
      await updateDoc(doc(db, 'utilisateurs', user.uid), { photoURL: url });
      await updateReviewsInAllRestaurants({ photoURL: url });
      setPhotoURL(url);
      onProfileUpdate?.({ ...profile, photoURL: url });
    } catch (e) {
      console.error(e);
      setPhotoError("Impossible de changer la photo.");
    } finally {
      setPhotoLoading(false);
    }
  };

  const initials    = getInitials(user?.displayName ?? '');
  const memberSince = formatMemberSince(profile?.createdAt);

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: '#fafaf9',
      zIndex: 20,
      display: 'flex', flexDirection: 'column',
      overflowY: 'auto',
      paddingTop: 'env(safe-area-inset-top, 0px)',
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .name-input::placeholder { color: #d4d4d4; }
        .name-input:focus { outline: none; }
      `}</style>

      {/* ── HEADER ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '16px 16px 12px',
        background: '#fafaf9',
        position: 'sticky', top: 0, zIndex: 1,
        borderBottom: '1px solid #f5f5f4',
      }}>
        <button onClick={onBack} style={{
          width: 36, height: 36, borderRadius: 999,
          background: 'white', border: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', flexShrink: 0,
        }}>
          <ChevronLeft size={18} color="#1c1917" />
        </button>
        <h1 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: '#1c1917' }}>
          Mon profil
        </h1>
      </div>

      <div style={{
        padding: '24px 20px',
        display: 'flex', flexDirection: 'column', gap: 24,
        maxWidth: 480, width: '100%', margin: '0 auto',
      }}>

        {/* ── GÉLULE PROFIL ── */}
        <div style={{
          background: 'white',
          border: '1.5px solid #f0efee',
          borderRadius: 999,
          padding: '10px 20px 10px 10px',
          display: 'flex', alignItems: 'center', gap: 14,
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>

          {/* Avatar */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: '#ede9fe',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20, fontWeight: 900, color: '#6d28d9',
              overflow: 'hidden',
              border: '3px solid white',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            }}>
              {photoLoading ? (
                <Loader2 size={20} color="#6d28d9" style={{ animation: 'spin 1s linear infinite' }} />
              ) : photoURL ? (
                <img src={photoURL} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : initials}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={photoLoading}
              style={{
                position: 'absolute', bottom: 0, right: 0,
                width: 22, height: 22, borderRadius: '50%',
                background: '#1c1917', border: '2px solid white',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: photoLoading ? 'not-allowed' : 'pointer',
                boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
              }}>
              <Camera size={11} color="white" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              style={{ display: 'none' }}
            />
          </div>

          {/* Infos texte */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>

            {/* Ligne nom + crayon/coche */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {isEditingName ? (
                <>
                  <input
  ref={nameInputRef}
  autoFocus
  className="name-input"
  value={displayName}
  onChange={e => { setDisplayName(e.target.value); setNameError(''); }}
  onKeyDown={handleNameKeyDown}
  size={Math.max(1, displayName.length)}
  style={{
    fontSize: 16, fontWeight: 900, color: '#1c1917',
    background: 'transparent', border: 'none',
    padding: 0, fontFamily: 'inherit',
    width: 'auto', minWidth: '1ch', maxWidth: '100%',
    borderBottom: '1.5px solid #e7e5e4',
    paddingBottom: 1,
  }}
/>
                  <button
                    onClick={handleSaveName}
                    disabled={nameLoading}
                    style={{
                      background: 'none', border: 'none', padding: 2,
                      cursor: nameLoading ? 'not-allowed' : 'pointer',
                      flexShrink: 0, display: 'flex', alignItems: 'center',
                    }}>
                    {nameLoading
                      ? <Loader2 size={15} color="#10b981" style={{ animation: 'spin 1s linear infinite' }} />
                      : <Check size={15} color="#10b981" strokeWidth={3} />
                    }
                  </button>
                </>
              ) : (
                <>
  <span style={{
    fontSize: 16, fontWeight: 900, color: '#1c1917',
    lineHeight: 1.2,
    // ← plus de flex:1 ni minWidth:0 ni overflow/ellipsis
  }}>
    {displayName || '—'}
  </span>
  <button
    onClick={() => {
      setIsEditingName(true);
      setTimeout(() => nameInputRef.current?.focus(), 0);
    }}
    style={{
      background: 'none', border: 'none', padding: 2,
      cursor: 'pointer', flexShrink: 0,
      display: 'flex', alignItems: 'center',
    }}>
    <svg viewBox="0 0 24 24" width={13} height={13} fill="none"
      stroke="#c4c4c0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  </button>
                </>
              )}
            </div>

            {/* Erreurs inline */}
            {nameError && (
              <p style={{ margin: 0, fontSize: 10, fontWeight: 700, color: '#dc2626', lineHeight: 1.2 }}>
                {nameError}
              </p>
            )}
            {photoError && (
              <p style={{ margin: 0, fontSize: 10, fontWeight: 700, color: '#dc2626', lineHeight: 1.2 }}>
                {photoError}
              </p>
            )}

            {/* Email */}
            <p style={{
              margin: 0, fontSize: 12, fontWeight: 500,
              color: '#1c1917', opacity: 0.6,
              lineHeight: 1.3,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {user?.email}
            </p>

            {/* Membre depuis */}
            <p style={{ margin: 0, fontSize: 11, color: '#a8a29e', fontWeight: 600, lineHeight: 1.3 }}>
              membre depuis {memberSince}
            </p>

          </div>
        </div>

{/* ── STATS ── */}
<div style={{
  background: 'white',
  border: '1.5px solid #f0efee',
  borderRadius: 20,
  overflow: 'hidden',
  boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
}}>

  {/* Ligne du haut : anneau + restos */}
  <div style={{ display: 'flex', borderBottom: '1px solid #f5f5f4' }}>

    {/* Anneau — notes données */}
    <div style={{
      flex: 1,
      padding: '20px 16px',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
      borderRight: '1px solid #f5f5f4',
    }}>
      {(() => {
        const goal = Math.max(20, Math.ceil(notesPosted / 20) * 20);
        const pct  = notesPosted === 0 ? 0 : Math.min(notesPosted / goal, 1);
        const R = 30, stroke = 5;
        const circ = 2 * Math.PI * R;
        const dash = pct * circ;
        return (
          <div style={{ position: 'relative', width: 80, height: 80 }}>
            <svg width={80} height={80} style={{ transform: 'rotate(-90deg)' }}>
              {/* Track */}
              <circle cx={40} cy={40} r={R}
                fill="none" stroke="#f5f5f4" strokeWidth={stroke} />
              {/* Progress */}
              <circle cx={40} cy={40} r={R}
                fill="none" stroke="#1c1917" strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={`${dash} ${circ}`}
                style={{ transition: 'stroke-dasharray 1s cubic-bezier(.4,0,.2,1)' }}
              />
            </svg>
            {/* Chiffre centré */}
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ fontSize: 22, fontWeight: 900, color: '#1c1917', lineHeight: 1 }}>
                {notesPosted}
              </span>
            </div>
          </div>
        );
      })()}
      <span style={{ fontSize: 10, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.07em', textAlign: 'center' }}>
        Notes données
      </span>
    </div>

    {/* Restos ajoutés */}
    <div style={{
      flex: 1,
      padding: '20px 16px',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
        <span style={{ fontSize: 36, fontWeight: 900, color: '#1c1917', lineHeight: 1 }}>
          {restosAdded}
        </span>
        <div style={{ display: 'flex', gap: 2, marginTop: 4 }}>
          {Array.from({ length: Math.min(restosAdded, 5) }).map((_, i) => (
            <svg key={i} viewBox="0 0 512 512" width={8} height={8}
              style={{ transform: 'rotate(180deg)', opacity: 0.3 + i * 0.14 }}
              fill="#1c1917">
              <path d={SPOON_SVG_PATH} />
            </svg>
          ))}
        </div>
      </div>
      <span style={{ fontSize: 10, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.07em', textAlign: 'center' }}>
        Restos ajoutés
      </span>
    </div>
  </div>

  {/* Distribution des notes */}
  {allUserReviews.length > 0 && (() => {
    const counts = NOTE_ORDER.reduce((acc, n) => {
      acc[n] = allUserReviews.filter(r => r.note === n).length;
      return acc;
    }, {});
    const max = Math.max(...Object.values(counts), 1);
    const NOTE_LABELS = {
      broken: 'Cassée', wood: 'Bois', silver: 'Argent', gold: 'Or', holy: 'Graal',
    };
    const NOTE_COLORS = {
      broken: '#ef4444', wood: '#92400e', silver: '#94a3b8', gold: '#f59e0b', holy: '#f59e0b',
    };
    return (
      <div style={{ padding: '16px 18px 18px' }}>
        <p style={{ margin: '0 0 12px', fontSize: 10, fontWeight: 700, color: '#c4c4c0', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
          Répartition de tes notes
        </p>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 56 }}>
          {NOTE_ORDER.map(n => {
            const count = counts[n];
            const heightPct = count / max;
            const color = NOTE_COLORS[n];
            return (
              <div key={n} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                {count > 0 && (
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#1c1917' }}>{count}</span>
                )}
                <div style={{
                  width: '100%',
                  height: count === 0 ? 3 : `${Math.max(heightPct * 36, 6)}px`,
                  borderRadius: 4,
                  background: count === 0 ? '#f5f5f4' : color,
                  opacity: count === 0 ? 1 : 0.85,
                  transition: 'height .6s cubic-bezier(.4,0,.2,1)',
                }} />
                <span style={{ fontSize: 9, fontWeight: 700, color: count > 0 ? color : '#d4d4d4', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {NOTE_LABELS[n]}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  })()}

</div>

        {/* ── DÉCONNEXION ── */}
        <button
          onClick={onLogout}
          style={{
            width: '100%', padding: '14px',
            borderRadius: 14, border: '1.5px solid #fee2e2',
            background: '#fff5f5', color: '#dc2626',
            fontWeight: 800, fontSize: 14,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            cursor: 'pointer',
          }}
        >
          <LogOut size={16} color="#dc2626" />
          Se déconnecter
        </button>

      </div>
    </div>
  );
}