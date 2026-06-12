import React, { useState, useRef } from 'react';
import { auth, db, storage } from '../firebase';
import { updateProfile } from 'firebase/auth';
import { doc, updateDoc, getDocs, query, collection } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { ChevronLeft, Camera, Loader2, Check, LogOut, Users, ListChecks, ChevronRight } from 'lucide-react';
import { BadgeGrid } from './BadgeGrid';

const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée' },
  silver: { color: '#94a3b8', label: 'Argent'  },
  gold:   { color: '#f59e0b', label: 'Or'      },
  holy:   { color: '#f59e0b', label: 'Bowl doré' },
};
const NOTE_ORDER = ['broken', 'silver', 'gold', 'holy'];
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

// ─── COMPOSANT PRINCIPAL ──────────────────────────────────────
export default function SettingsView({ profile, restaurants, onBack, onLogout, onProfileUpdate, onOpenGroups, onOpenListes }) {
  const user = auth.currentUser;

  const restosAdded = restaurants.filter(r => r.createdBy === user?.uid).length;

  // Note : nécessite que les reviews soient chargées par ailleurs pour
  // un calcul exact. On utilise un fallback simple basé sur reviewCount global
  // ou les badges déjà calculés côté serveur.
  const notesPosted = profile?.notesPosted ?? 0;
  const earnedBadges = profile?.badges ?? [];

  const [displayName, setDisplayName]   = useState(user?.displayName ?? '');
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameLoading, setNameLoading]   = useState(false);
  const [nameSuccess, setNameSuccess]   = useState(false);
  const [nameError, setNameError]       = useState('');
  const nameInputRef = useRef(null);

  const [photoURL, setPhotoURL]         = useState(user?.photoURL ?? null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError]     = useState('');
  const fileInputRef = useRef(null);

  const handleSaveName = async () => {
    if (!displayName.trim()) { setNameError('Le nom ne peut pas être vide.'); return; }
    setNameLoading(true); setNameError(''); setNameSuccess(false);
    try {
      await updateProfile(user, { displayName: displayName.trim() });
      await updateDoc(doc(db, 'utilisateurs', user.uid), { displayName: displayName.trim() });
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
      position: 'fixed', inset: 0, background: '#fafaf9', zIndex: 20,
      display: 'flex', flexDirection: 'column', overflowY: 'auto',
      paddingTop: 'env(safe-area-inset-top, 0px)',
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .name-input::placeholder { color: #d4d4d4; }
        .name-input:focus { outline: none; }
      `}</style>

      {/* HEADER */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '16px 16px 12px', background: '#fafaf9',
        position: 'sticky', top: 0, zIndex: 1, borderBottom: '1px solid #f5f5f4',
      }}>
        <button onClick={onBack} style={{
          width: 36, height: 36, borderRadius: 999, background: 'white', border: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', flexShrink: 0,
        }}>
          <ChevronLeft size={18} color="#1c1917" />
        </button>
        <h1 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: '#1c1917' }}>Mon profil</h1>
      </div>

      <div style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 480, width: '100%', margin: '0 auto' }}>

        {/* GÉLULE PROFIL */}
        <div style={{
          background: 'white', border: '1.5px solid #f0efee', borderRadius: 999,
          padding: '10px 20px 10px 10px', display: 'flex', alignItems: 'center', gap: 14,
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%', background: '#ede9fe',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20, fontWeight: 900, color: '#6d28d9', overflow: 'hidden',
              border: '3px solid white', boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            }}>
              {photoLoading ? (
                <Loader2 size={20} color="#6d28d9" style={{ animation: 'spin 1s linear infinite' }} />
              ) : photoURL ? (
                <img src={photoURL} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : initials}
            </div>
            <button onClick={() => fileInputRef.current?.click()} disabled={photoLoading} style={{
              position: 'absolute', bottom: 0, right: 0,
              width: 22, height: 22, borderRadius: '50%',
              background: '#1c1917', border: '2px solid white',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: photoLoading ? 'not-allowed' : 'pointer',
              boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
            }}>
              <Camera size={11} color="white" />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
          </div>

          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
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
                      background: 'transparent', border: 'none', padding: 0, fontFamily: 'inherit',
                      width: 'auto', minWidth: '1ch', maxWidth: '100%',
                      borderBottom: '1.5px solid #e7e5e4', paddingBottom: 1,
                    }}
                  />
                  <button onClick={handleSaveName} disabled={nameLoading} style={{
                    background: 'none', border: 'none', padding: 2,
                    cursor: nameLoading ? 'not-allowed' : 'pointer',
                    flexShrink: 0, display: 'flex', alignItems: 'center',
                  }}>
                    {nameLoading
                      ? <Loader2 size={15} color="#10b981" style={{ animation: 'spin 1s linear infinite' }} />
                      : <Check size={15} color="#10b981" strokeWidth={3} />}
                  </button>
                </>
              ) : (
                <>
                  <span style={{ fontSize: 16, fontWeight: 900, color: '#1c1917', lineHeight: 1.2 }}>
                    {displayName || '—'}
                  </span>
                  <button onClick={() => { setIsEditingName(true); setTimeout(() => nameInputRef.current?.focus(), 0); }} style={{
                    background: 'none', border: 'none', padding: 2, cursor: 'pointer', flexShrink: 0,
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

            {nameError && <p style={{ margin: 0, fontSize: 10, fontWeight: 700, color: '#dc2626', lineHeight: 1.2 }}>{nameError}</p>}
            {photoError && <p style={{ margin: 0, fontSize: 10, fontWeight: 700, color: '#dc2626', lineHeight: 1.2 }}>{photoError}</p>}

            <p style={{ margin: 0, fontSize: 12, fontWeight: 500, color: '#1c1917', opacity: 0.6, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.email}
            </p>
            <p style={{ margin: 0, fontSize: 11, color: '#a8a29e', fontWeight: 600, lineHeight: 1.3 }}>
              membre depuis {memberSince}
            </p>
          </div>
        </div>

        {/* RACCOURCIS : GROUPES / LISTES */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onOpenGroups} style={{
            flex: 1, display: 'flex', alignItems: 'center', gap: 10,
            padding: '14px 16px', borderRadius: 16,
            background: 'white', border: '1.5px solid #f0efee',
            boxShadow: '0 2px 12px rgba(0,0,0,0.04)', cursor: 'pointer', textAlign: 'left',
          }}>
            <div style={{ width: 36, height: 36, borderRadius: 12, background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Users size={16} color="#d97706" />
            </div>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#1c1917', flex: 1 }}>Groupes</span>
            <ChevronRight size={14} color="#d4d4d4" />
          </button>
          <button onClick={onOpenListes} style={{
            flex: 1, display: 'flex', alignItems: 'center', gap: 10,
            padding: '14px 16px', borderRadius: 16,
            background: 'white', border: '1.5px solid #f0efee',
            boxShadow: '0 2px 12px rgba(0,0,0,0.04)', cursor: 'pointer', textAlign: 'left',
          }}>
            <div style={{ width: 36, height: 36, borderRadius: 12, background: '#f0fdfa', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <ListChecks size={16} color="#0f766e" />
            </div>
            <span style={{ fontSize: 13, fontWeight: 800, color: '#1c1917', flex: 1 }}>Listes</span>
            <ChevronRight size={14} color="#d4d4d4" />
          </button>
        </div>

        {/* STATS */}
        <div style={{ background: 'white', border: '1.5px solid #f0efee', borderRadius: 20, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex' }}>
            <div style={{ flex: 1, padding: '20px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, borderRight: '1px solid #f5f5f4' }}>
              <span style={{ fontSize: 36, fontWeight: 900, color: '#1c1917', lineHeight: 1 }}>{restosAdded}</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.07em', textAlign: 'center' }}>
                Restos ajoutés
              </span>
            </div>
            <div style={{ flex: 1, padding: '20px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <span style={{ fontSize: 36, fontWeight: 900, color: '#1c1917', lineHeight: 1 }}>{earnedBadges.length}</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.07em', textAlign: 'center' }}>
                Badges débloqués
              </span>
            </div>
          </div>
        </div>

        {/* BADGES */}
        <div>
          <p style={{ margin: '0 0 12px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Badges
          </p>
          <BadgeGrid earnedBadges={earnedBadges} />
        </div>

        {/* DÉCONNEXION */}
        <button onClick={onLogout} style={{
          width: '100%', padding: '14px', borderRadius: 14,
          border: '1.5px solid #fee2e2', background: '#fff5f5', color: '#dc2626',
          fontWeight: 800, fontSize: 14,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer',
        }}>
          <LogOut size={16} color="#dc2626" />
          Se déconnecter
        </button>
      </div>
    </div>
  );
}