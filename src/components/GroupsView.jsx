import React, { useState } from 'react';
import {
  ChevronLeft, Plus, Users, Copy, Check, LogOut, X, Loader2,
  Vote, ChevronRight,
} from 'lucide-react';
import { useGroups } from '../hooks/useGroups';
import { useSessions } from '../hooks/useSessions';
import {
  createGroup, joinGroupByCode, leaveGroup,
  createSession, castVote, closeSession,
} from '../services/groupService';
import { auth } from '../firebase';

const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée' },
  silver: { color: '#94a3b8', label: 'Argent' },
  gold:   { color: '#f59e0b', label: 'Or' },
  holy:   { color: '#f59e0b', label: 'Bowl doré' },
};
const SPOON_PATH = 'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

const GROUP_EMOJIS = ['🍽️', '🍕', '🍜', '🌮', '🍔', '🥘', '🍱', '🥗'];

function SpoonIcon({ note, size = 12 }) {
  const cfg = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;
  return (
    <svg viewBox="0 0 512 512" width={size} height={size}
      style={{ transform: 'rotate(180deg)', flexShrink: 0 }} fill={cfg.color}>
      <path d={SPOON_PATH} />
    </svg>
  );
}

function getInitials(name = '') {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
}

// ─────────────────────────────────────────────────────────────
// MODAL : créer un groupe
// ─────────────────────────────────────────────────────────────

function CreateGroupModal({ onClose, onCreated }) {
  const [name, setName]   = useState('');
  const [emoji, setEmoji] = useState(GROUP_EMOJIS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleSubmit = async () => {
    if (name.trim().length < 2) { setError('Nom trop court.'); return; }
    setLoading(true); setError('');
    try {
      const id = await createGroup({ name, emoji });
      onCreated(id);
      onClose();
    } catch (e) {
      console.error(e);
      setError('Impossible de créer le groupe.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 5000,
      background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', maxWidth: 480,
        background: '#fff', borderRadius: '24px 24px 0 0',
        padding: '24px 20px calc(env(safe-area-inset-bottom, 0px) + 32px)',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.15)',
      }}>
        <div style={{ width: 36, height: 4, background: '#e7e5e4', borderRadius: 99, margin: '0 auto 20px' }} />
        <h2 style={{ margin: '0 0 20px', fontSize: 18, fontWeight: 900, color: '#1c1917' }}>
          Nouveau groupe
        </h2>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {GROUP_EMOJIS.map(e => (
            <button key={e} onClick={() => setEmoji(e)} style={{
              width: 44, height: 44, borderRadius: 12, fontSize: 20,
              border: emoji === e ? '2px solid #fbc205' : '2px solid #e7e5e4',
              background: emoji === e ? '#fffbeb' : '#fafaf9',
              cursor: 'pointer',
            }}>
              {e}
            </button>
          ))}
        </div>

        <input
          value={name}
          onChange={e => { setName(e.target.value); setError(''); }}
          placeholder="Nom du groupe (ex: La Bande)"
          style={{
            width: '100%', padding: '14px 16px', borderRadius: 12, fontSize: 14,
            border: '2px solid #e7e5e4', background: '#fafaf9',
            outline: 'none', fontFamily: 'inherit', color: '#1c1917',
            marginBottom: 16, boxSizing: 'border-box',
          }}
        />

        {error && (
          <div style={{ padding: '10px 14px', background: '#fef2f2', color: '#dc2626', fontSize: 12, fontWeight: 700, borderRadius: 10, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <button onClick={handleSubmit} disabled={loading} style={{
          width: '100%', padding: '15px', borderRadius: 14,
          background: '#1c1917', color: 'white', fontWeight: 900, fontSize: 14,
          border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          {loading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : 'Créer le groupe'}
        </button>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// MODAL : rejoindre via code
// ─────────────────────────────────────────────────────────────

function JoinGroupModal({ onClose, onJoined }) {
  const [code, setCode]       = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handleSubmit = async () => {
    if (code.trim().length < 4) { setError('Code invalide.'); return; }
    setLoading(true); setError('');
    try {
      const { id, name } = await joinGroupByCode(code);
      onJoined(id, name);
      onClose();
    } catch (e) {
      setError(e.message ?? 'Code invalide.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 5000,
      background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', maxWidth: 480,
        background: '#fff', borderRadius: '24px 24px 0 0',
        padding: '24px 20px calc(env(safe-area-inset-bottom, 0px) + 32px)',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.15)',
      }}>
        <div style={{ width: 36, height: 4, background: '#e7e5e4', borderRadius: 99, margin: '0 auto 20px' }} />
        <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 900, color: '#1c1917' }}>
          Rejoindre un groupe
        </h2>
        <p style={{ margin: '0 0 20px', fontSize: 12, color: '#a8a29e' }}>
          Demande le code à 6 caractères à un membre du groupe.
        </p>

        <input
          value={code}
          onChange={e => { setCode(e.target.value.toUpperCase()); setError(''); }}
          placeholder="ABC123"
          maxLength={6}
          style={{
            width: '100%', padding: '14px 16px', borderRadius: 12, fontSize: 18,
            fontWeight: 900, letterSpacing: '0.2em', textAlign: 'center',
            border: '2px solid #e7e5e4', background: '#fafaf9',
            outline: 'none', fontFamily: 'inherit', color: '#1c1917',
            marginBottom: 16, boxSizing: 'border-box',
          }}
        />

        {error && (
          <div style={{ padding: '10px 14px', background: '#fef2f2', color: '#dc2626', fontSize: 12, fontWeight: 700, borderRadius: 10, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <button onClick={handleSubmit} disabled={loading} style={{
          width: '100%', padding: '15px', borderRadius: 14,
          background: '#1c1917', color: 'white', fontWeight: 900, fontSize: 14,
          border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          {loading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : 'Rejoindre'}
        </button>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// MODAL : créer une session de vote
// ─────────────────────────────────────────────────────────────

function CreateSessionModal({ groupeId, restaurants, onClose, onCreated }) {
  const [selected, setSelected] = useState([]);
  const [search, setSearch]     = useState('');
  const [loading, setLoading]   = useState(false);

  const filtered = restaurants.filter(r =>
    r.name?.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 20);

  const toggle = (id) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : (prev.length < 5 ? [...prev, id] : prev)
    );
  };

  const handleSubmit = async () => {
    if (selected.length < 2) return;
    setLoading(true);
    try {
      await createSession(groupeId, selected);
      onCreated();
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 5000,
      background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width: '100%', maxWidth: 480,
        background: '#fff', borderRadius: '24px 24px 0 0',
        padding: '24px 20px calc(env(safe-area-inset-bottom, 0px) + 32px)',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.15)',
        maxHeight: '85vh', display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ width: 36, height: 4, background: '#e7e5e4', borderRadius: 99, margin: '0 auto 20px', flexShrink: 0 }} />
        <h2 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 900, color: '#1c1917' }}>
          On mange où ?
        </h2>
        <p style={{ margin: '0 0 16px', fontSize: 12, color: '#a8a29e' }}>
          Choisis 2 à 5 restos. Les membres voteront pour le gagnant.
        </p>

        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Filtrer par nom..."
          style={{
            width: '100%', padding: '12px 16px', borderRadius: 12, fontSize: 13,
            border: '2px solid #e7e5e4', background: '#fafaf9',
            outline: 'none', fontFamily: 'inherit', color: '#1c1917',
            marginBottom: 12, boxSizing: 'border-box', flexShrink: 0,
          }}
        />

        <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
          {filtered.map(r => {
            const active = selected.includes(r.id);
            const note = r.dominantNote ?? 'gold';
            return (
              <button key={r.id} onClick={() => toggle(r.id)} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '12px 14px', borderRadius: 12,
                border: active ? '2px solid #fbc205' : '2px solid #e7e5e4',
                background: active ? '#fffbeb' : '#fafaf9',
                cursor: 'pointer', textAlign: 'left',
              }}>
                <SpoonIcon note={note} size={14} />
                <span style={{ fontSize: 13, fontWeight: 700, color: '#1c1917', flex: 1 }}>{r.name}</span>
                {active && <Check size={16} color="#d97706" />}
              </button>
            );
          })}
        </div>

        <button onClick={handleSubmit} disabled={loading || selected.length < 2} style={{
          width: '100%', padding: '15px', borderRadius: 14, flexShrink: 0,
          background: selected.length < 2 ? '#e7e5e4' : '#1c1917',
          color: selected.length < 2 ? '#a8a29e' : 'white',
          fontWeight: 900, fontSize: 14, border: 'none',
          cursor: selected.length < 2 ? 'not-allowed' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          {loading
            ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
            : `Lancer le vote (${selected.length}/5)`}
        </button>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// SESSION CARD (vote en cours / résultat)
// ─────────────────────────────────────────────────────────────

function SessionCard({ session, groupeId, restaurants, isCreator }) {
  const currentUserId = auth.currentUser?.uid;
  const myVote = session.votes?.[currentUserId];

  const candidates = session.candidates
    .map(id => restaurants.find(r => r.id === id))
    .filter(Boolean);

  const voteCounts = candidates.map(r => ({
    restaurant: r,
    count: Object.values(session.votes ?? {}).filter(v => v === r.id).length,
  }));

  const totalVotes = Object.keys(session.votes ?? {}).length;
  const maxCount   = Math.max(...voteCounts.map(v => v.count), 0);
  const winner     = session.status === 'closed'
    ? voteCounts.find(v => v.count === maxCount)?.restaurant
    : null;

  const handleVote = async (restaurantId) => {
    await castVote(groupeId, session.id, restaurantId);
  };

  const handleClose = async () => {
    await closeSession(groupeId, session.id);
  };

  return (
    <div style={{
      background: 'white', borderRadius: 18,
      border: '1.5px solid #f0efee',
      boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
      padding: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Vote size={14} color="#fbc205" />
          <span style={{ fontSize: 11, fontWeight: 800, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {session.status === 'open' ? 'Vote en cours' : 'Vote terminé'}
          </span>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#d4d4d4' }}>{totalVotes} vote{totalVotes > 1 ? 's' : ''}</span>
      </div>

      {winner && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 14px', borderRadius: 12,
          background: '#fffbeb', marginBottom: 12,
        }}>
          <span style={{ fontSize: 18 }}>🏆</span>
          <span style={{ fontSize: 14, fontWeight: 900, color: '#92400e' }}>{winner.name}</span>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {voteCounts.map(({ restaurant, count }) => {
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const isMyVote = myVote === restaurant.id;
          const isWinner = winner?.id === restaurant.id;

          return (
            <button
              key={restaurant.id}
              onClick={() => session.status === 'open' && handleVote(restaurant.id)}
              disabled={session.status !== 'open'}
              style={{
                position: 'relative', overflow: 'hidden',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 14px', borderRadius: 12,
                border: isMyVote ? '2px solid #fbc205' : '2px solid #f5f5f4',
                background: '#fafaf9',
                cursor: session.status === 'open' ? 'pointer' : 'default',
                textAlign: 'left',
              }}
            >
              {/* Barre de progression en fond */}
              <div style={{
                position: 'absolute', inset: 0,
                width: `${pct}%`,
                background: isWinner ? '#fef3c7' : '#f5f5f4',
                transition: 'width .5s ease', zIndex: 0,
              }} />
              <span style={{ position: 'relative', fontSize: 13, fontWeight: 700, color: '#1c1917', zIndex: 1 }}>
                {restaurant.name}
                {isMyVote && <span style={{ marginLeft: 6, fontSize: 11, color: '#d97706' }}>(ton vote)</span>}
              </span>
              <span style={{ position: 'relative', fontSize: 12, fontWeight: 800, color: '#78716c', zIndex: 1 }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {session.status === 'open' && isCreator && (
        <button onClick={handleClose} style={{
          width: '100%', marginTop: 12, padding: '10px',
          borderRadius: 10, border: 'none', background: '#1c1917',
          color: 'white', fontWeight: 800, fontSize: 12, cursor: 'pointer',
        }}>
          Clore le vote
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// GROUPE DETAIL
// ─────────────────────────────────────────────────────────────

function GroupDetail({ groupe, restaurants, onBack, onLeave }) {
  const { sessions } = useSessions(groupe.id);
  const [showCreateSession, setShowCreateSession] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const currentUserId = auth.currentUser?.uid;
  const isCreator = groupe.createdBy === currentUserId;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(groupe.inviteCode);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#fafaf9', zIndex: 21,
      display: 'flex', flexDirection: 'column', overflowY: 'auto',
      paddingTop: 'env(safe-area-inset-top, 0px)',
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    }}>
      {/* Header */}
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
        <span style={{ fontSize: 22 }}>{groupe.emoji}</span>
        <h1 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: '#1c1917' }}>{groupe.name}</h1>
      </div>

      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 480, width: '100%', margin: '0 auto' }}>

        {/* Code d'invitation */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'white', border: '1.5px solid #f0efee', borderRadius: 16,
          padding: '14px 16px',
        }}>
          <div>
            <p style={{ margin: '0 0 2px', fontSize: 10, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Code d'invitation
            </p>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 900, color: '#1c1917', letterSpacing: '0.15em' }}>
              {groupe.inviteCode}
            </p>
          </div>
          <button onClick={handleCopyCode} style={{
            width: 40, height: 40, borderRadius: 12, border: 'none',
            background: codeCopied ? '#dcfce7' : '#f5f5f4',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          }}>
            {codeCopied ? <Check size={16} color="#16a34a" /> : <Copy size={16} color="#78716c" />}
          </button>
        </div>

        {/* Membres */}
        <div>
          <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {groupe.members?.length ?? 0} membre{(groupe.members?.length ?? 0) > 1 ? 's' : ''}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {groupe.members?.map(m => (
              <div key={m.uid} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'white', border: '1.5px solid #f0efee',
                borderRadius: 999, padding: '6px 12px 6px 6px',
              }}>
                <div style={{
                  width: 24, height: 24, borderRadius: '50%', background: '#ede9fe',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 700, color: '#6d28d9', overflow: 'hidden',
                }}>
                  {m.photoURL ? <img src={m.photoURL} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : getInitials(m.displayName)}
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#1c1917' }}>{m.displayName}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sessions de vote */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Vote du soir
            </p>
            <button onClick={() => setShowCreateSession(true)} style={{
              display: 'flex', alignItems: 'center', gap: 4,
              fontSize: 12, fontWeight: 800, color: '#d97706',
              background: '#fffbeb', border: 'none', borderRadius: 999,
              padding: '6px 12px', cursor: 'pointer',
            }}>
              <Plus size={13} /> Nouveau
            </button>
          </div>

          {sessions.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12, color: '#d4d4d4', fontWeight: 600, textAlign: 'center', padding: '20px 0' }}>
              Aucune session de vote
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {sessions.map(s => (
                <SessionCard key={s.id} session={s} groupeId={groupe.id} restaurants={restaurants} isCreator={isCreator} />
              ))}
            </div>
          )}
        </div>

        {/* Quitter */}
        <button onClick={() => onLeave(groupe.id)} style={{
          width: '100%', padding: '14px', borderRadius: 14,
          border: '1.5px solid #fee2e2', background: '#fff5f5', color: '#dc2626',
          fontWeight: 800, fontSize: 13,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer',
        }}>
          <LogOut size={14} /> Quitter le groupe
        </button>
      </div>

      {showCreateSession && (
        <CreateSessionModal
          groupeId={groupe.id}
          restaurants={restaurants}
          onClose={() => setShowCreateSession(false)}
          onCreated={() => {}}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// VUE PRINCIPALE
// ─────────────────────────────────────────────────────────────

export default function GroupsView({ user, restaurants, onBack }) {
  const { groupes, loading } = useGroups(user);
  const [selectedGroupe, setSelectedGroupe] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin]     = useState(false);

  const handleLeave = async (groupeId) => {
    await leaveGroup(groupeId);
    setSelectedGroupe(null);
  };

  if (selectedGroupe) {
    const groupe = groupes.find(g => g.id === selectedGroupe);
    if (!groupe) { setSelectedGroupe(null); return null; }
    return (
      <GroupDetail
        groupe={groupe}
        restaurants={restaurants}
        onBack={() => setSelectedGroupe(null)}
        onLeave={handleLeave}
      />
    );
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#fafaf9', zIndex: 20,
      display: 'flex', flexDirection: 'column', overflowY: 'auto',
      paddingTop: 'env(safe-area-inset-top, 0px)',
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    }}>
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
        <h1 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: '#1c1917' }}>Mes groupes</h1>
      </div>

      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 480, width: '100%', margin: '0 auto' }}>

        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => setShowCreate(true)} style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
            padding: '16px', borderRadius: 16, border: '2px dashed #e7e5e4',
            background: 'white', cursor: 'pointer',
          }}>
            <Plus size={20} color="#a8a29e" />
            <span style={{ fontSize: 12, fontWeight: 800, color: '#78716c' }}>Créer un groupe</span>
          </button>
          <button onClick={() => setShowJoin(true)} style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
            padding: '16px', borderRadius: 16, border: '2px dashed #e7e5e4',
            background: 'white', cursor: 'pointer',
          }}>
            <Users size={20} color="#a8a29e" />
            <span style={{ fontSize: 12, fontWeight: 800, color: '#78716c' }}>Rejoindre</span>
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
            <Loader2 size={24} color="#d4d4d4" style={{ animation: 'spin 1s linear infinite' }} />
          </div>
        ) : groupes.length === 0 ? (
          <p style={{ textAlign: 'center', fontSize: 12, color: '#d4d4d4', fontWeight: 600, padding: '40px 0' }}>
            Pas encore de groupe. Crée le premier !
          </p>
        ) : (
          groupes.map(g => (
            <button key={g.id} onClick={() => setSelectedGroupe(g.id)} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '14px 16px', borderRadius: 16,
              background: 'white', border: '1.5px solid #f0efee',
              boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
              cursor: 'pointer', textAlign: 'left',
            }}>
              <span style={{ fontSize: 26 }}>{g.emoji}</span>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#1c1917' }}>{g.name}</p>
                <p style={{ margin: 0, fontSize: 11, color: '#a8a29e', fontWeight: 600 }}>
                  {g.members?.length ?? 0} membre{(g.members?.length ?? 0) > 1 ? 's' : ''}
                </p>
              </div>
              <ChevronRight size={16} color="#d4d4d4" />
            </button>
          ))
        )}
      </div>

      {showCreate && (
        <CreateGroupModal onClose={() => setShowCreate(false)} onCreated={setSelectedGroupe} />
      )}
      {showJoin && (
        <JoinGroupModal onClose={() => setShowJoin(false)} onJoined={(id) => setSelectedGroupe(id)} />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}