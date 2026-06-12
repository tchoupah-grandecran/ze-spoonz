// ═══════════════════════════════════════════════════════════════
//  SCHÉMA DE DONNÉES — Sessions de vote
// ═══════════════════════════════════════════════════════════════

/*
  FIRESTORE — Collection `sessions`
  ───────────────────────────────────────────────────────────────
  sessions/{sessionId}
  {
    id:          string        // = code court (ex: "K7XR2M")
    code:        string        // idem, pour lisibilité
    title:       string        // "On mange où samedi ?"
    createdBy:   string        // userId du créateur
    createdAt:   Timestamp
    status:      "voting" | "closed"
    members:     string[]      // userIds des participants

    restaurants: [             // snapshot au moment de la création (max 5)
      {
        id:           string   // id Firestore du resto
        name:         string
        address:      string
        dominantNote: string   // "gold" | "silver" | "broken" | ...
        notes: [               // max 2 notes pour la carte de vote
          { authorName: string, comment: string }
        ]
      }
    ]
  }

  REALTIME DATABASE — `sessions/{sessionId}/votes`
  ───────────────────────────────────────────────────────────────
  sessions/
    K7XR2M/
      votes/
        uid_alice/
          resto_abc123: true   // a aimé
          resto_def456: false  // n'a pas aimé
          resto_ghi789: true
        uid_bob/
          resto_abc123: false
          resto_def456: true
          ...

  Pourquoi RTDB pour les votes ?
  → onValue() est push-based, latence < 100 ms, parfait pour
    le compteur "X/Y ont voté" en temps réel sans polling.
  → Firestore onSnapshot aurait aussi fonctionné mais coûte
    plus en lectures pour des updates fréquents.
*/


// ═══════════════════════════════════════════════════════════════
//  FIRESTORE RULES  (firestore.rules)
// ═══════════════════════════════════════════════════════════════

/*
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Sessions de vote
    match /sessions/{sessionId} {

      // Lecture : tout utilisateur authentifié peut lire
      // (nécessaire pour rejoindre via code)
      allow read: if request.auth != null;

      // Création : utilisateur connecté, il doit être dans members
      allow create: if request.auth != null
        && request.resource.data.createdBy == request.auth.uid
        && request.auth.uid in request.resource.data.members
        && request.resource.data.restaurants.size() >= 2
        && request.resource.data.restaurants.size() <= 5;

      // Mise à jour : restreinte selon le champ modifié
      allow update: if request.auth != null && (
        // Tout membre peut s'ajouter (joinSession)
        (
          request.resource.data.diff(resource.data).affectedKeys()
            .hasOnly(['members'])
          && request.auth.uid in request.resource.data.members
        )
        ||
        // Seul le créateur peut clore la session
        (
          request.resource.data.diff(resource.data).affectedKeys()
            .hasOnly(['status'])
          && resource.data.createdBy == request.auth.uid
          && request.resource.data.status == 'closed'
        )
      );

      // Suppression : créateur uniquement
      allow delete: if request.auth != null
        && resource.data.createdBy == request.auth.uid;
    }
  }
}
*/


// ═══════════════════════════════════════════════════════════════
//  REALTIME DATABASE RULES  (database.rules.json)
// ═══════════════════════════════════════════════════════════════

/*
{
  "rules": {
    "sessions": {
      "$sessionId": {
        "votes": {
          "$userId": {
            // Chaque user ne peut écrire que ses propres votes
            ".write": "auth != null && auth.uid === $userId",
            // Tout membre authentifié peut lire les votes (pour les résultats)
            ".read":  "auth != null"
          }
        }
      }
    }
  }
}
*/


// ═══════════════════════════════════════════════════════════════
//  INTÉGRATION dans App.jsx
// ═══════════════════════════════════════════════════════════════
/*
  1. Importer SessionVoteButton dans App.jsx :

     import { SessionVoteButton } from './components/SessionVote';

  2. L'ajouter dans le rendu, juste avant </div> final :

     {showFloatingBar && (
       <SessionVoteButton
         restaurants={restaurants}
         visible={true}
       />
     )}

  3. S'assurer que rtdb est exporté depuis firebase.js :

     import { getDatabase } from 'firebase/database';
     export const rtdb = getDatabase(app);

  4. Le FAB apparaît en bas à droite (or/ambre), distinct
     du FloatingBar existant. Il ouvre la bottom-sheet.
*/


// ═══════════════════════════════════════════════════════════════
//  INDEX FIRESTORE recommandé (facultatif mais utile si
//  vous filtrez les sessions par createdBy + status)
// ═══════════════════════════════════════════════════════════════
/*
  Collection: sessions
  Champs indexés en composite :
    - createdBy   ASC
    - status      ASC
    - createdAt   DESC
*/

/**
 * ═══════════════════════════════════════════════════════════════
 *  SESSION DE VOTE — "On mange où ?"
 *  Fichier : src/components/SessionVote/index.jsx
 *
 *  Architecture :
 *   • Firestore  → sessions/{sessionId}  (métadonnées, statut, restos)
 *   • RTDB       → sessions/{sessionId}/votes/{userId}  (votes live)
 *
 *  Exports :
 *   • SessionVoteButton   — FAB qui ouvre le flow
 *   • SessionVoteModal    — Création / rejoindre une session
 *   • VoteSwipeScreen     — Écran de vote Tinder-like
 *   • SessionResultScreen — Résultats en temps réel
 * ═══════════════════════════════════════════════════════════════
 */

import React, {
  useState, useEffect, useRef, useCallback, useMemo,
} from 'react';
import {
  Users, ChevronRight, X, Check, Clock, Trophy,
  Copy, Share2, Loader2, RefreshCw, Search, MapPin,
} from 'lucide-react';

/* ── Firebase imports (adapter selon votre config) ─────────── */
import { db, rtdb, auth } from '../firebase';
import {
  collection, doc, setDoc, getDoc, updateDoc,
  onSnapshot, serverTimestamp, arrayUnion,
} from 'firebase/firestore';
import { ref, set, onValue, off, push } from 'firebase/database';

/* ─────────────────────────────────────────────────────────────
   CONSTANTES
───────────────────────────────────────────────────────────── */
const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée',    bg: '#fef2f2' },
  silver: { color: '#94a3b8', label: 'Argent',    bg: '#f1f5f9' },
  gold:   { color: '#f59e0b', label: 'Or',        bg: '#fffbeb' },
  holy:   { color: '#f59e0b', label: 'Bowl doré', bg: '#fffbeb' },
  wood:   { color: '#92400e', label: 'En bois',   bg: '#fef3c7' },
};

const SPOON_PATH =
  'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

/* ─────────────────────────────────────────────────────────────
   UTILS
───────────────────────────────────────────────────────────── */
function generateCode() {
  /* Code court lisible : 6 chars alphanumériques maj */
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function SpoonIcon({ note, size = 14 }) {
  const cfg = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;
  if (note === 'broken') {
    return (
      <span style={{ position: 'relative', display: 'inline-flex', width: size, height: size, flexShrink: 0 }}>
        <svg viewBox="0 0 512 512" width={size} height={size}
          style={{ transform: 'rotate(180deg)', opacity: 0.4 }} fill="#9ca3af">
          <path d={SPOON_PATH} />
        </svg>
        <svg viewBox="0 0 512 512" width={size} height={size}
          style={{ position: 'absolute', top: 0, left: 0 }}
          stroke="#ef4444" strokeWidth="72" strokeLinecap="round">
          <line x1="80" y1="80" x2="432" y2="432" />
          <line x1="432" y1="80" x2="80" y2="432" />
        </svg>
      </span>
    );
  }
  return (
    <svg viewBox="0 0 512 512" width={size} height={size}
      style={{ transform: 'rotate(180deg)', flexShrink: 0 }} fill={cfg.color}>
      <path d={SPOON_PATH} />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   HOOK — état d'une session en temps réel
───────────────────────────────────────────────────────────── */
export function useSession(sessionId) {
  const [session, setSession] = useState(null);
  const [votes, setVotes]     = useState({});   // { userId: { restoId: true/false } }
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;

    /* Firestore : métadonnées session */
    const unsub = onSnapshot(doc(db, 'sessions', sessionId), (snap) => {
      setSession(snap.exists() ? { id: snap.id, ...snap.data() } : null);
      setLoading(false);
    });

    /* RTDB : votes live */
    const votesRef = ref(rtdb, `sessions/${sessionId}/votes`);
    onValue(votesRef, (snap) => {
      setVotes(snap.val() ?? {});
    });

    return () => {
      unsub();
      off(votesRef);
    };
  }, [sessionId]);

  /* Calcul des scores agrégés */
  const scores = useMemo(() => {
    if (!session?.restaurants) return {};
    const result = {};
    session.restaurants.forEach(r => { result[r.id] = 0; });

    Object.values(votes).forEach(userVotes => {
      Object.entries(userVotes).forEach(([restoId, liked]) => {
        if (liked && result[restoId] !== undefined) result[restoId]++;
      });
    });
    return result;
  }, [votes, session]);

  /* Nombre de votants ayant terminé */
  const doneCount = useMemo(() => {
    if (!session?.restaurants) return 0;
    return Object.values(votes).filter(uv =>
      session.restaurants.every(r => r.id in uv)
    ).length;
  }, [votes, session]);

  return { session, votes, scores, doneCount, loading };
}

/* ─────────────────────────────────────────────────────────────
   HOOK — actions sur une session
───────────────────────────────────────────────────────────── */
export function useSessionActions() {
  const user = auth.currentUser;

  const createSession = useCallback(async ({ title, restaurants }) => {
    if (!user) throw new Error('Non connecté');
    const code = generateCode();
    const id   = code; // le code est l'ID public

    await setDoc(doc(db, 'sessions', id), {
      id,
      code,
      title: title || 'On mange où ?',
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      status: 'voting',            // voting | closed
      members: [user.uid],
      restaurants: restaurants.map(r => ({
        id: r.id,
        name: r.name,
        address: r.address,
        dominantNote: r.dominantNote ?? 'gold',
        notes: r.notes ?? [],
      })),
    });

    return id;
  }, [user]);

  const joinSession = useCallback(async (code) => {
    if (!user) throw new Error('Non connecté');
    const id   = code.toUpperCase().trim();
    const snap = await getDoc(doc(db, 'sessions', id));
    if (!snap.exists()) throw new Error('Session introuvable');
    await updateDoc(doc(db, 'sessions', id), {
      members: arrayUnion(user.uid),
    });
    return id;
  }, [user]);

  const castVote = useCallback(async (sessionId, restoId, liked) => {
    if (!user) return;
    await set(
      ref(rtdb, `sessions/${sessionId}/votes/${user.uid}/${restoId}`),
      liked
    );
  }, [user]);

  const closeSession = useCallback(async (sessionId) => {
    await updateDoc(doc(db, 'sessions', sessionId), { status: 'closed' });
  }, []);

  return { createSession, joinSession, castVote, closeSession };
}

/* ─────────────────────────────────────────────────────────────
   COMPOSANT — Création de session (étape 1 : choisir les restos)
   Supporte la base interne + recherche Google Places
───────────────────────────────────────────────────────────── */
function CreateSessionStep({ restaurants, onCreated, onCancel }) {
  const [selected, setSelected]     = useState([]);
  const [title, setTitle]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [googleSugs, setGoogleSugs] = useState([]);
  const [resolving, setResolving]   = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const dummyRef                    = useRef(null);
  const searchRef                   = useRef(null);
  const { createSession }           = useSessionActions();

  /* ── Filtre local sur la base ── */
  const localFiltered = useMemo(() => {
    if (searchQuery.length < 2) return restaurants;
    const q = searchQuery.toLowerCase();
    return restaurants.filter(r =>
      r.name?.toLowerCase().includes(q) || r.address?.toLowerCase().includes(q)
    );
  }, [searchQuery, restaurants]);

  /* ── Suggestions Google Places ── */
  useEffect(() => {
    if (!window.google || searchQuery.length < 2) { setGoogleSugs([]); return; }
    const localIds = new Set(restaurants.map(r => r.placeId).filter(Boolean));
    const svc = new window.google.maps.places.AutocompleteService();
    svc.getPlacePredictions(
      { input: searchQuery, types: ['establishment'], componentRestrictions: { country: 'fr' } },
      (preds, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && preds) {
          setGoogleSugs(preds.filter(p => !localIds.has(p.place_id)).slice(0, 4));
        } else {
          setGoogleSugs([]);
        }
      }
    );
  }, [searchQuery, restaurants]);

  /* ── Résoudre un place Google en objet session-compatible ── */
  const resolveGooglePlace = (prediction) => {
    if (!dummyRef.current) return;
    setResolving(true);
    const svc = new window.google.maps.places.PlacesService(dummyRef.current);
    svc.getDetails(
      { placeId: prediction.place_id, fields: ['name', 'formatted_address', 'place_id'] },
      (place, status) => {
        setResolving(false);
        if (status !== window.google.maps.places.PlacesServiceStatus.OK || !place) return;
        /* Objet léger — pas en base Firestore, juste pour cette session */
        const external = {
          id: `ext_${place.place_id}`,   // préfixe pour distinguer
          name: place.name,
          address: place.formatted_address,
          dominantNote: 'gold',           // neutre : pas encore noté
          notes: [],
          _isExternal: true,              // flag utile pour l'UI
        };
        setSelected(prev => prev.length < 5 ? [...prev, external] : prev);
        setSearchQuery('');
        setGoogleSugs([]);
        setSearchOpen(false);
      }
    );
  };

  const toggle = (r) => {
    setSelected(prev =>
      prev.find(x => x.id === r.id)
        ? prev.filter(x => x.id !== r.id)
        : prev.length < 5 ? [...prev, r] : prev
    );
  };

  const handleCreate = async () => {
    if (selected.length < 2) return;
    setLoading(true);
    try {
      const id = await createSession({ title, restaurants: selected });
      onCreated(id);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const isFull = selected.length >= 5;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Nœud fantôme pour PlacesService */}
      <div ref={dummyRef} style={{ display: 'none' }} />

      {/* Header */}
      <div style={{ padding: '20px 20px 12px', borderBottom: '1px solid #f5f5f4' }}>
        <p style={{ margin: '0 0 4px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
          Nouvelle session
        </p>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#1c1917' }}>
          On mange où ?
        </h2>
      </div>

      {/* Titre optionnel */}
      <div style={{ padding: '14px 20px 0' }}>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Nom de la session (optionnel)"
          style={{
            width: '100%', boxSizing: 'border-box',
            padding: '10px 14px', borderRadius: 12,
            border: '1.5px solid #e7e5e4', fontSize: 13,
            fontWeight: 500, color: '#1c1917', outline: 'none',
            fontFamily: 'inherit',
          }}
        />
      </div>

      {/* Barre de recherche hybride */}
      <div style={{ padding: '12px 20px 0', position: 'relative' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '9px 12px', borderRadius: 12,
          border: '1.5px solid #e7e5e4', background: 'white',
        }}>
          {resolving
            ? <Loader2 size={14} color="#a8a29e" style={{ flexShrink: 0, animation: 'spin 1s linear infinite' }} />
            : <Search size={14} color="#a8a29e" style={{ flexShrink: 0 }} />
          }
          <input
            ref={searchRef}
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            placeholder={isFull ? '5/5 — sélection complète' : 'Filtrer ou ajouter un lieu…'}
            disabled={isFull}
            style={{
              flex: 1, border: 'none', outline: 'none',
              fontSize: 13, fontWeight: 500, color: '#1c1917',
              background: 'transparent', fontFamily: 'inherit',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(''); setGoogleSugs([]); }}
              style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0, display: 'flex' }}
            >
              <X size={12} color="#a8a29e" />
            </button>
          )}
        </div>

        {/* Dropdown suggestions Google */}
        {searchOpen && googleSugs.length > 0 && (
          <div style={{
            position: 'absolute', left: 20, right: 20, top: '100%',
            background: 'white', borderRadius: 12, zIndex: 10,
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)', overflow: 'hidden',
            border: '1px solid #f0ece8',
          }}>
            <div style={{ padding: '6px 12px 3px', fontSize: 10, fontWeight: 800, color: '#c4b5a0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Ajouter hors base
            </div>
            {googleSugs.map(s => (
              <button
                key={s.place_id}
                onClick={() => resolveGooglePlace(s)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  width: '100%', padding: '9px 12px',
                  border: 'none', borderTop: '1px solid #f5f5f4',
                  background: 'white', cursor: 'pointer', textAlign: 'left',
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#fafaf9'}
                onMouseLeave={e => e.currentTarget.style.background = 'white'}
              >
                <MapPin size={13} color="#d4d4d4" style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#1c1917', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {s.structured_formatting.main_text}
                  </p>
                  <p style={{ margin: 0, fontSize: 11, color: '#a8a29e', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {s.structured_formatting.secondary_text}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Instruction */}
      <p style={{ margin: '10px 20px 6px', fontSize: 12, color: '#a8a29e', fontWeight: 600 }}>
        {selected.length === 0
          ? 'Choisis 2 à 5 tables à soumettre au vote'
          : `${selected.length}/5 sélectionné${selected.length > 1 ? 's' : ''}`
        }
      </p>

      {/* Liste restos — base filtrée + sélectionnés externes en tête */}
      <div
        style={{ flex: 1, overflowY: 'auto', padding: '0 20px' }}
        onClick={() => setSearchOpen(false)}
      >
        {/* Restos externes sélectionnés (hors base) */}
        {selected.filter(r => r._isExternal).map(r => (
          <button
            key={r.id}
            onClick={(e) => { e.stopPropagation(); toggle(r); }}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              width: '100%', padding: '11px 12px', marginBottom: 6,
              borderRadius: 12, border: '2px solid #f59e0b',
              background: '#fffbeb', cursor: 'pointer', textAlign: 'left', gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span style={{
                width: 30, height: 30, borderRadius: '50%',
                background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <MapPin size={14} color="#f59e0b" />
              </span>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#1c1917', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {r.name}
                </p>
                <p style={{ margin: '1px 0 0', fontSize: 10, fontWeight: 700, color: '#f59e0b' }}>
                  Hors base · non noté
                </p>
              </div>
            </div>
            <span style={{
              width: 22, height: 22, borderRadius: '50%',
              background: '#f59e0b', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Check size={12} color="white" strokeWidth={3} />
            </span>
          </button>
        ))}

        {/* Séparateur si mix externe + base */}
        {selected.some(r => r._isExternal) && localFiltered.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0 8px' }}>
            <div style={{ flex: 1, height: 1, background: '#f0ece8' }} />
            <span style={{ fontSize: 10, color: '#c4b5a0', fontWeight: 700 }}>Dans la base</span>
            <div style={{ flex: 1, height: 1, background: '#f0ece8' }} />
          </div>
        )}

        {/* Restos de la base */}
        {localFiltered.map(r => {
          const isSelected = !!selected.find(x => x.id === r.id);
          const note = r.dominantNote ?? 'gold';
          const cfg  = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;
          const disabled = !isSelected && isFull;

          return (
            <button
              key={r.id}
              onClick={(e) => { e.stopPropagation(); toggle(r); }}
              disabled={disabled}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                width: '100%', padding: '11px 12px', marginBottom: 6,
                borderRadius: 12, border: `2px solid ${isSelected ? cfg.color : '#f0ece8'}`,
                background: isSelected ? cfg.bg : 'white',
                cursor: disabled ? 'default' : 'pointer',
                opacity: disabled ? 0.45 : 1,
                transition: 'all .15s', textAlign: 'left', gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <span style={{
                  width: 30, height: 30, borderRadius: '50%',
                  background: cfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <SpoonIcon note={note} size={14} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#1c1917', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.name}
                  </p>
                  <p style={{ margin: 0, fontSize: 11, color: '#a8a29e', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.address}
                  </p>
                </div>
              </div>
              <span style={{
                width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                background: isSelected ? cfg.color : '#f0ece8',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background .15s',
              }}>
                {isSelected && <Check size={12} color="white" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>

      {/* CTA */}
      <div style={{ padding: '16px 20px', borderTop: '1px solid #f5f5f4' }}>
        <button
          onClick={handleCreate}
          disabled={selected.length < 2 || loading}
          style={{
            width: '100%', padding: '14px',
            borderRadius: 14, border: 'none',
            background: selected.length >= 2 ? '#1c1917' : '#e7e5e4',
            color: selected.length >= 2 ? 'white' : '#a8a29e',
            fontSize: 14, fontWeight: 800, cursor: selected.length >= 2 ? 'pointer' : 'default',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            transition: 'all .15s',
          }}
        >
          {loading
            ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
            : <>Créer la session · {selected.length}/5 <ChevronRight size={16} /></>
          }
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   COMPOSANT — Partage du code (étape 2)
───────────────────────────────────────────────────────────── */
function ShareCodeStep({ sessionId, onStartVoting }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(sessionId).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '36px 24px', gap: 20 }}>
      <div style={{
        width: 64, height: 64, borderRadius: '50%',
        background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Share2 size={26} color="#f59e0b" />
      </div>

      <div style={{ textAlign: 'center' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: '#1c1917' }}>
          Session créée !
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: '#a8a29e', maxWidth: 260 }}>
          Partage ce code à tes amis. Ils le saisissent dans l'app pour rejoindre.
        </p>
      </div>

      {/* Code */}
      <button
        onClick={handleCopy}
        style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '16px 28px', borderRadius: 16,
          background: '#1c1917', border: 'none', cursor: 'pointer',
        }}
      >
        <span style={{ fontSize: 28, fontWeight: 900, color: 'white', letterSpacing: '0.15em', fontVariantNumeric: 'tabular-nums' }}>
          {sessionId}
        </span>
        {copied
          ? <Check size={18} color="#4ade80" strokeWidth={3} />
          : <Copy size={16} color="#a8a29e" />
        }
      </button>
      <p style={{ margin: '-10px 0 0', fontSize: 11, color: '#c4b5a0' }}>
        {copied ? 'Copié !' : 'Appuie pour copier'}
      </p>

      {/* CTA */}
      <button
        onClick={onStartVoting}
        style={{
          marginTop: 8, width: '100%',
          padding: '14px', borderRadius: 14, border: 'none',
          background: '#f59e0b', color: 'white',
          fontSize: 14, fontWeight: 800, cursor: 'pointer',
        }}
      >
        Commencer à voter →
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   COMPOSANT — Rejoindre une session
───────────────────────────────────────────────────────────── */
function JoinSessionStep({ onJoined, onCancel }) {
  const [code, setCode]     = useState('');
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const { joinSession }     = useSessionActions();

  const handleJoin = async () => {
    if (code.length < 4) return;
    setLoading(true); setError('');
    try {
      const id = await joinSession(code);
      onJoined(id);
    } catch (e) {
      setError(e.message ?? 'Session introuvable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '36px 24px', gap: 18 }}>
      <div style={{
        width: 64, height: 64, borderRadius: '50%',
        background: '#f0f9ff', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Users size={26} color="#38bdf8" />
      </div>

      <div style={{ textAlign: 'center' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: '#1c1917' }}>
          Rejoindre une session
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: '#a8a29e' }}>
          Saisis le code partagé par ton ami
        </p>
      </div>

      <input
        value={code}
        onChange={e => setCode(e.target.value.toUpperCase())}
        placeholder="CODE"
        maxLength={8}
        style={{
          width: '100%', boxSizing: 'border-box',
          padding: '14px', borderRadius: 14, border: '2px solid #e7e5e4',
          fontSize: 24, fontWeight: 900, textAlign: 'center',
          letterSpacing: '0.2em', color: '#1c1917',
          outline: 'none', fontFamily: 'inherit',
        }}
        onFocus={e => { e.target.style.borderColor = '#f59e0b'; }}
        onBlur={e => { e.target.style.borderColor = '#e7e5e4'; }}
      />

      {error && (
        <p style={{ margin: 0, fontSize: 12, color: '#ef4444', fontWeight: 600 }}>{error}</p>
      )}

      <button
        onClick={handleJoin}
        disabled={code.length < 4 || loading}
        style={{
          width: '100%', padding: '14px', borderRadius: 14, border: 'none',
          background: code.length >= 4 ? '#1c1917' : '#e7e5e4',
          color: code.length >= 4 ? 'white' : '#a8a29e',
          fontSize: 14, fontWeight: 800,
          cursor: code.length >= 4 ? 'pointer' : 'default',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}
      >
        {loading
          ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
          : 'Rejoindre →'
        }
      </button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   COMPOSANT — Carte swipeable (vote)
───────────────────────────────────────────────────────────── */
function VoteCard({ restaurant, onVote, index, total }) {
  const [drag, setDrag]     = useState({ x: 0, active: false });
  const startX              = useRef(0);
  const cardRef             = useRef(null);
  const note = restaurant.dominantNote ?? 'gold';
  const cfg  = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;

  /* ── Gesture handlers ── */
  const onPointerDown = (e) => {
    startX.current = e.clientX;
    setDrag({ x: 0, active: true });
    cardRef.current?.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!drag.active) return;
    setDrag(d => ({ ...d, x: e.clientX - startX.current }));
  };

  const onPointerUp = () => {
    if (!drag.active) return;
    const threshold = 80;
    if (drag.x > threshold)       onVote(true);
    else if (drag.x < -threshold) onVote(false);
    else setDrag({ x: 0, active: false });
  };

  const rotation   = drag.x / 12;
  const opacity    = Math.max(0, 1 - Math.abs(drag.x) / 220);
  const likeOp     = Math.max(0, drag.x / 80);
  const dislikeOp  = Math.max(0, -drag.x / 80);

  return (
    <div
      ref={cardRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{
        position: 'absolute', inset: 0,
        background: 'white', borderRadius: 20,
        boxShadow: '0 8px 40px rgba(0,0,0,0.12)',
        transform: `translateX(${drag.x}px) rotate(${rotation}deg)`,
        transition: drag.active ? 'none' : 'transform .35s cubic-bezier(.34,1.56,.64,1)',
        cursor: drag.active ? 'grabbing' : 'grab',
        userSelect: 'none', touchAction: 'none',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Indicateurs LIKE / NOPE */}
      <div style={{
        position: 'absolute', top: 24, left: 24, zIndex: 10,
        padding: '6px 14px', borderRadius: 8,
        border: '3px solid #4ade80', color: '#4ade80',
        fontSize: 18, fontWeight: 900, letterSpacing: '0.05em',
        opacity: likeOp, transform: 'rotate(-15deg)',
      }}>
        OUI
      </div>
      <div style={{
        position: 'absolute', top: 24, right: 24, zIndex: 10,
        padding: '6px 14px', borderRadius: 8,
        border: '3px solid #ef4444', color: '#ef4444',
        fontSize: 18, fontWeight: 900, letterSpacing: '0.05em',
        opacity: dislikeOp, transform: 'rotate(15deg)',
      }}>
        NON
      </div>

      {/* Pastille note */}
      <div style={{
        position: 'absolute', top: 20, left: '50%', transform: 'translateX(-50%)',
        display: 'flex', alignItems: 'center', gap: 6, zIndex: 10,
        padding: '5px 12px 5px 8px', borderRadius: 999,
        background: cfg.bg, boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
      }}>
        <SpoonIcon note={note} size={13} />
        <span style={{ fontSize: 12, fontWeight: 700, color: cfg.color }}>{cfg.label}</span>
      </div>

      {/* Gradient hero */}
      <div style={{
        flex: '0 0 55%',
        background: `linear-gradient(135deg, ${cfg.bg} 0%, white 100%)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <SpoonIcon note={note} size={72} />
      </div>

      {/* Infos */}
      <div style={{ flex: 1, padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div>
          <p style={{ margin: '0 0 4px', fontSize: 10, fontWeight: 800, color: '#c4b5a0', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {index + 1} / {total}
          </p>
          <h3 style={{ margin: 0, fontSize: 22, fontWeight: 900, color: '#1c1917', lineHeight: 1.15 }}>
            {restaurant.name}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: '#a8a29e' }}>
            {restaurant.address}
          </p>
        </div>

        {/* Aperçu notes de la bande */}
        {restaurant.notes?.length > 0 && (
          <div style={{ marginTop: 4 }}>
            <p style={{ margin: '0 0 6px', fontSize: 10, fontWeight: 700, color: '#c4b5a0', textTransform: 'uppercase' }}>
              Ce que dit la bande
            </p>
            {restaurant.notes.slice(0, 2).map((n, i) => (
              <p key={i} style={{
                margin: '0 0 4px', fontSize: 12, color: '#78716c',
                fontStyle: 'italic', lineHeight: 1.4,
              }}>
                "{n.comment || n.text || '—'}"
                <span style={{ fontStyle: 'normal', fontWeight: 600, color: '#c4b5a0' }}> · {n.authorName ?? '?'}</span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Boutons manuels (fallback tactile) */}
      <div style={{
        display: 'flex', gap: 12, padding: '0 24px 24px',
      }}>
        <button
          onPointerDown={e => e.stopPropagation()}
          onClick={() => onVote(false)}
          style={{
            flex: 1, padding: 14, borderRadius: 14,
            border: '2px solid #fca5a5', background: '#fef2f2',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <X size={22} color="#ef4444" strokeWidth={2.5} />
        </button>
        <button
          onPointerDown={e => e.stopPropagation()}
          onClick={() => onVote(true)}
          style={{
            flex: 1, padding: 14, borderRadius: 14,
            border: '2px solid #86efac', background: '#f0fdf4',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Check size={22} color="#4ade80" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   COMPOSANT — Écran de vote complet
───────────────────────────────────────────────────────────── */
export function VoteSwipeScreen({ sessionId, onDone }) {
  const { session, doneCount }   = useSession(sessionId);
  const { castVote }             = useSessionActions();
  const userId                   = auth.currentUser?.uid;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [allVoted, setAllVoted]  = useState(false);

  if (!session) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} />
    </div>
  );

  const restos = session.restaurants ?? [];
  const memberCount = session.members?.length ?? 1;

  const handleVote = async (liked) => {
    const resto = restos[currentIdx];
    if (!resto) return;
    await castVote(sessionId, resto.id, liked);
    const next = currentIdx + 1;
    if (next >= restos.length) {
      setAllVoted(true);
    } else {
      setCurrentIdx(next);
    }
  };

  /* Waiting room après avoir fini de voter */
  if (allVoted) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', gap: 20, padding: 32, height: '100%',
      }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Clock size={32} color="#f59e0b" />
        </div>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: '#1c1917' }}>
            T'as voté !
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#a8a29e' }}>
            En attente des autres…
          </p>
        </div>

        {/* Barre de progression */}
        <div style={{ width: '100%', maxWidth: 280 }}>
          <div style={{
            height: 8, borderRadius: 99, background: '#f5f5f4', overflow: 'hidden',
          }}>
            <div style={{
              height: '100%', borderRadius: 99, background: '#f59e0b',
              width: `${(doneCount / Math.max(memberCount, 1)) * 100}%`,
              transition: 'width .4s ease',
            }} />
          </div>
          <p style={{ margin: '8px 0 0', fontSize: 11, color: '#c4b5a0', textAlign: 'center' }}>
            {doneCount} / {memberCount} ont voté
          </p>
        </div>

        <button
          onClick={onDone}
          style={{
            marginTop: 8, padding: '12px 28px', borderRadius: 14,
            border: 'none', background: '#1c1917', color: 'white',
            fontSize: 13, fontWeight: 700, cursor: 'pointer',
          }}
        >
          Voir les résultats →
        </button>
      </div>
    );
  }

  const current = restos[currentIdx];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '16px 16px 24px' }}>
      {/* Header */}
      <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#1c1917' }}>
          {session.title || 'On mange où ?'}
        </h3>
        <div style={{ display: 'flex', gap: 4 }}>
          {restos.map((_, i) => (
            <span key={i} style={{
              width: 6, height: 6, borderRadius: '50%',
              background: i < currentIdx ? '#f59e0b' : i === currentIdx ? '#1c1917' : '#e7e5e4',
              transition: 'background .2s',
            }} />
          ))}
        </div>
      </div>

      {/* Zone carte */}
      <div style={{ flex: 1, position: 'relative' }}>
        {current && (
          <VoteCard
            key={current.id}
            restaurant={current}
            index={currentIdx}
            total={restos.length}
            onVote={handleVote}
          />
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   COMPOSANT — Résultats
───────────────────────────────────────────────────────────── */
export function SessionResultScreen({ sessionId, onClose }) {
  const { session, scores, doneCount } = useSession(sessionId);
  const { closeSession }               = useSessionActions();
  const isCreator = session?.createdBy === auth.currentUser?.uid;

  if (!session) return null;

  const memberCount = session.members?.length ?? 1;
  const sorted = [...(session.restaurants ?? [])]
    .sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0));

  const winner = sorted[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header podium */}
      <div style={{
        padding: '28px 20px 20px',
        background: 'linear-gradient(180deg, #fffbeb 0%, white 100%)',
        textAlign: 'center', borderBottom: '1px solid #f5f5f4',
      }}>
        <Trophy size={32} color="#f59e0b" style={{ marginBottom: 10 }} />
        <h2 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 900, color: '#1c1917' }}>
          Résultats
        </h2>
        <p style={{ margin: 0, fontSize: 12, color: '#a8a29e' }}>
          {doneCount} / {memberCount} ont voté · temps réel
        </p>
      </div>

      {/* Podium */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {sorted.map((r, i) => {
          const note   = r.dominantNote ?? 'gold';
          const cfg    = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;
          const score  = scores[r.id] ?? 0;
          const pct    = memberCount > 0 ? score / memberCount : 0;
          const isWin  = i === 0 && score > 0;

          return (
            <div key={r.id} style={{
              padding: '14px 16px', borderRadius: 14,
              border: `2px solid ${isWin ? '#f59e0b' : '#f0ece8'}`,
              background: isWin ? '#fffbeb' : 'white',
              position: 'relative', overflow: 'hidden',
            }}>
              {/* Barre de fond */}
              <div style={{
                position: 'absolute', inset: 0, left: 0,
                width: `${pct * 100}%`,
                background: isWin ? 'rgba(245,158,11,0.08)' : 'rgba(0,0,0,0.025)',
                transition: 'width .6s ease',
              }} />

              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
                {/* Rang */}
                <span style={{
                  width: 26, height: 26, borderRadius: '50%',
                  background: i === 0 ? '#f59e0b' : i === 1 ? '#94a3b8' : '#e7e5e4',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 900,
                  color: i <= 1 ? 'white' : '#a8a29e',
                  flexShrink: 0,
                }}>
                  {i + 1}
                </span>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#1c1917' }}>
                    {r.name}
                  </p>
                  <p style={{ margin: 0, fontSize: 11, color: '#a8a29e' }}>
                    {r.address}
                  </p>
                </div>

                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{ margin: 0, fontSize: 16, fontWeight: 900, color: isWin ? '#f59e0b' : '#78716c' }}>
                    {score}/{memberCount}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                    <SpoonIcon note={note} size={11} />
                    <span style={{ fontSize: 10, color: cfg.color, fontWeight: 700 }}>{cfg.label}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{ padding: '12px 20px 20px', borderTop: '1px solid #f5f5f4', display: 'flex', gap: 10 }}>
        {isCreator && session.status !== 'closed' && (
          <button
            onClick={() => closeSession(sessionId)}
            style={{
              flex: 1, padding: '12px', borderRadius: 12,
              border: '1.5px solid #e7e5e4', background: 'white',
              fontSize: 13, fontWeight: 700, color: '#78716c', cursor: 'pointer',
            }}
          >
            Clore la session
          </button>
        )}
        <button
          onClick={onClose}
          style={{
            flex: 1, padding: '12px', borderRadius: 12,
            border: 'none', background: '#1c1917',
            fontSize: 13, fontWeight: 700, color: 'white', cursor: 'pointer',
          }}
        >
          Fermer
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   COMPOSANT — Modal conteneur principal
───────────────────────────────────────────────────────────── */
export function SessionVoteModal({ restaurants, onClose }) {
  /* Étapes : home → create | join → share → vote → results */
  const [step, setStep]         = useState('home');
  const [sessionId, setSessionId] = useState(null);

  const content = (() => {
    if (step === 'home') return (
      <div style={{ padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <h2 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 900, color: '#1c1917' }}>
            Sessions de vote
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: '#a8a29e' }}>
            Décide où manger avec la bande, sans débat.
          </p>
        </div>

        <button
          onClick={() => setStep('create')}
          style={{
            padding: '16px', borderRadius: 14, border: 'none',
            background: '#1c1917', color: 'white',
            fontSize: 14, fontWeight: 800, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}
        >
          <span>Créer une session</span>
          <ChevronRight size={18} />
        </button>

        <button
          onClick={() => setStep('join')}
          style={{
            padding: '16px', borderRadius: 14,
            border: '1.5px solid #e7e5e4', background: 'white', color: '#1c1917',
            fontSize: 14, fontWeight: 800, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}
        >
          <span>Rejoindre avec un code</span>
          <ChevronRight size={18} color="#a8a29e" />
        </button>
      </div>
    );

    if (step === 'create') return (
      <CreateSessionStep
        restaurants={restaurants}
        onCreated={(id) => { setSessionId(id); setStep('share'); }}
        onCancel={() => setStep('home')}
      />
    );

    if (step === 'join') return (
      <JoinSessionStep
        onJoined={(id) => { setSessionId(id); setStep('vote'); }}
        onCancel={() => setStep('home')}
      />
    );

    if (step === 'share') return (
      <ShareCodeStep
        sessionId={sessionId}
        onStartVoting={() => setStep('vote')}
      />
    );

    if (step === 'vote') return (
      <VoteSwipeScreen
        sessionId={sessionId}
        onDone={() => setStep('results')}
      />
    );

    if (step === 'results') return (
      <SessionResultScreen
        sessionId={sessionId}
        onClose={onClose}
      />
    );
  })();

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 3000,
          background: 'rgba(0,0,0,0.4)',
          backdropFilter: 'blur(3px)',
        }}
      />

      {/* Sheet */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        zIndex: 3001,
        background: 'white',
        borderRadius: '20px 20px 0 0',
        maxHeight: '90vh',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.15)',
      }}>
        {/* Handle + back/close */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 20px 0',
          flexShrink: 0,
        }}>
          <button
            onClick={step === 'home' ? onClose : () => setStep('home')}
            style={{
              border: 'none', background: 'none',
              cursor: 'pointer', padding: 4, display: 'flex',
            }}
          >
            <X size={18} color="#a8a29e" />
          </button>
          <div style={{ width: 36, height: 4, borderRadius: 99, background: '#e7e5e4' }} />
          <div style={{ width: 26 }} />
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {content}
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────
   COMPOSANT — FAB (Floating Action Button)
   À placer dans App.jsx au-dessus du FloatingBar
───────────────────────────────────────────────────────────── */
export function SessionVoteButton({ restaurants, visible = true }) {
  const [open, setOpen] = useState(false);

  if (!visible) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={{
          position: 'fixed',
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)',
          right: 20,
          zIndex: 1500,
          width: 52, height: 52, borderRadius: '50%',
          background: '#f59e0b',
          border: 'none', cursor: 'pointer',
          boxShadow: '0 6px 20px rgba(245,158,11,0.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'transform .15s, box-shadow .15s',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.transform = 'scale(1.07)';
          e.currentTarget.style.boxShadow = '0 8px 28px rgba(245,158,11,0.55)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 6px 20px rgba(245,158,11,0.45)';
        }}
      >
        <Users size={20} color="white" />
      </button>

      {open && (
        <SessionVoteModal
          restaurants={restaurants}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}