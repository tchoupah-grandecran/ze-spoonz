import React, { useState } from 'react';
import { ChevronLeft, Plus, X, Loader2, Trash2, MapPin, Share2 } from 'lucide-react';
import { useListes } from '../hooks/useListes';
import {
  createListe, deleteListe, addRestaurantToListe, removeRestaurantFromListe,
} from '../services/groupService';

const NOTE_CONFIG = {
  broken: { color: '#ef4444', label: 'Cassée' },
  silver: { color: '#94a3b8', label: 'Argent' },
  gold:   { color: '#f59e0b', label: 'Or' },
  holy:   { color: '#f59e0b', label: 'Bowl doré' },
};
const SPOON_PATH = 'M480.1 31.9c-55-55.1-164.9-34.5-227.8 28.5c-49.3 49.3-55.1 110-28.8 160.4L9 413.2c-11.6 10.5-12.1 28.5-1 39.5L59.3 504c11 11 29.1 10.5 39.5-1.1l192.4-214.4c50.4 26.3 111.1 20.5 160.4-28.8c63-62.9 83.6-172.8 28.5-227.8';

const LISTE_EMOJIS = ['📋', '🌆', '🌃', '🍷', '🎉', '☕', '🥐', '🔥'];

function SpoonIcon({ note, size = 12 }) {
  const cfg = NOTE_CONFIG[note] ?? NOTE_CONFIG.gold;
  return (
    <svg viewBox="0 0 512 512" width={size} height={size}
      style={{ transform: 'rotate(180deg)', flexShrink: 0 }} fill={cfg.color}>
      <path d={SPOON_PATH} />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────
// MODAL : créer une liste
// ─────────────────────────────────────────────────────────────

function CreateListeModal({ groupes, onClose, onCreated }) {
  const [name, setName]     = useState('');
  const [emoji, setEmoji]   = useState(LISTE_EMOJIS[0]);
  const [groupeId, setGroupeId] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (name.trim().length < 2) return;
    setLoading(true);
    try {
      const id = await createListe({ name, emoji, groupeId });
      onCreated(id);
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
      }}>
        <div style={{ width: 36, height: 4, background: '#e7e5e4', borderRadius: 99, margin: '0 auto 20px' }} />
        <h2 style={{ margin: '0 0 20px', fontSize: 18, fontWeight: 900, color: '#1c1917' }}>
          Nouvelle liste
        </h2>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {LISTE_EMOJIS.map(e => (
            <button key={e} onClick={() => setEmoji(e)} style={{
              width: 44, height: 44, borderRadius: 12, fontSize: 20,
              border: emoji === e ? '2px solid #fbc205' : '2px solid #e7e5e4',
              background: emoji === e ? '#fffbeb' : '#fafaf9', cursor: 'pointer',
            }}>
              {e}
            </button>
          ))}
        </div>

        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Nom de la liste (ex: Soirée date)"
          style={{
            width: '100%', padding: '14px 16px', borderRadius: 12, fontSize: 14,
            border: '2px solid #e7e5e4', background: '#fafaf9',
            outline: 'none', fontFamily: 'inherit', color: '#1c1917',
            marginBottom: 16, boxSizing: 'border-box',
          }}
        />

        {groupes.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <p style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 700, color: '#a8a29e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Partager avec un groupe (facultatif)
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button onClick={() => setGroupeId(null)} style={{
                padding: '8px 14px', borderRadius: 999, fontSize: 12, fontWeight: 700,
                border: groupeId === null ? '2px solid #1c1917' : '2px solid #e7e5e4',
                background: groupeId === null ? '#1c1917' : '#fafaf9',
                color: groupeId === null ? 'white' : '#78716c', cursor: 'pointer',
              }}>
                Perso
              </button>
              {groupes.map(g => (
                <button key={g.id} onClick={() => setGroupeId(g.id)} style={{
                  padding: '8px 14px', borderRadius: 999, fontSize: 12, fontWeight: 700,
                  border: groupeId === g.id ? '2px solid #fbc205' : '2px solid #e7e5e4',
                  background: groupeId === g.id ? '#fffbeb' : '#fafaf9',
                  color: groupeId === g.id ? '#92400e' : '#78716c', cursor: 'pointer',
                }}>
                  {g.emoji} {g.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <button onClick={handleSubmit} disabled={loading || name.trim().length < 2} style={{
          width: '100%', padding: '15px', borderRadius: 14,
          background: name.trim().length < 2 ? '#e7e5e4' : '#1c1917',
          color: name.trim().length < 2 ? '#a8a29e' : 'white',
          fontWeight: 900, fontSize: 14, border: 'none',
          cursor: name.trim().length < 2 ? 'not-allowed' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          {loading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : 'Créer la liste'}
        </button>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// MODAL : ajouter des restos à une liste
// ─────────────────────────────────────────────────────────────

function AddToListeModal({ liste, restaurants, onClose }) {
  const [search, setSearch] = useState('');

  const filtered = restaurants.filter(r =>
    r.name?.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 30);

  const toggle = async (restaurantId) => {
    if (liste.restaurants?.includes(restaurantId)) {
      await removeRestaurantFromListe(liste.id, restaurantId);
    } else {
      await addRestaurantToListe(liste.id, restaurantId);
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
        <h2 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 900, color: '#1c1917' }}>
          {liste.emoji} {liste.name}
        </h2>

        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Chercher un resto..."
          style={{
            width: '100%', padding: '12px 16px', borderRadius: 12, fontSize: 13,
            border: '2px solid #e7e5e4', background: '#fafaf9',
            outline: 'none', fontFamily: 'inherit', color: '#1c1917',
            marginBottom: 12, boxSizing: 'border-box', flexShrink: 0,
          }}
        />

        <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(r => {
            const active = liste.restaurants?.includes(r.id);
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
                {active && <X size={15} color="#d97706" />}
                {!active && <Plus size={15} color="#a8a29e" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// LISTE DETAIL
// ─────────────────────────────────────────────────────────────

function ListeDetail({ liste, restaurants, onBack, onDelete, onOpenRestaurant }) {
  const [showAdd, setShowAdd] = useState(false);

  const listeRestaurants = (liste.restaurants ?? [])
    .map(id => restaurants.find(r => r.id === id))
    .filter(Boolean);

  const handleShare = () => {
    const text = `${liste.emoji} ${liste.name}\n\n${listeRestaurants.map(r => `🥄 ${r.name} — ${r.address}`).join('\n')}`;
    if (navigator.share) {
      navigator.share({ title: liste.name, text });
    } else {
      navigator.clipboard?.writeText(text);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#fafaf9', zIndex: 21,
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
        <span style={{ fontSize: 22 }}>{liste.emoji}</span>
        <h1 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: '#1c1917', flex: 1 }}>{liste.name}</h1>
        <button onClick={handleShare} style={{
          width: 36, height: 36, borderRadius: 999, background: 'white', border: 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)', cursor: 'pointer', flexShrink: 0,
        }}>
          <Share2 size={15} color="#78716c" />
        </button>
      </div>

      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 480, width: '100%', margin: '0 auto' }}>

        <button onClick={() => setShowAdd(true)} style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          padding: '14px', borderRadius: 14, border: '2px dashed #e7e5e4',
          background: 'white', color: '#78716c', fontWeight: 800, fontSize: 13, cursor: 'pointer',
        }}>
          <Plus size={15} /> Ajouter des restos
        </button>

        {listeRestaurants.length === 0 ? (
          <p style={{ textAlign: 'center', fontSize: 12, color: '#d4d4d4', fontWeight: 600, padding: '40px 0' }}>
            Cette liste est vide
          </p>
        ) : (
          listeRestaurants.map(r => {
            const note = r.dominantNote ?? 'gold';
            return (
              <button key={r.id} onClick={() => onOpenRestaurant(r)} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '14px 16px', borderRadius: 16,
                background: 'white', border: '1.5px solid #f0efee',
                boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                cursor: 'pointer', textAlign: 'left',
              }}>
                <SpoonIcon note={note} size={16} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#1c1917' }}>{r.name}</p>
                  {r.address && (
                    <p style={{ margin: 0, fontSize: 11, color: '#a8a29e', display: 'flex', alignItems: 'center', gap: 3 }}>
                      <MapPin size={10} color="#d4d4d4" />
                      {r.address.split(',').slice(0, 2).join(',')}
                    </p>
                  )}
                </div>
              </button>
            );
          })
        )}

        <button onClick={() => onDelete(liste.id)} style={{
          width: '100%', marginTop: 12, padding: '14px', borderRadius: 14,
          border: '1.5px solid #fee2e2', background: '#fff5f5', color: '#dc2626',
          fontWeight: 800, fontSize: 13,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer',
        }}>
          <Trash2 size={14} /> Supprimer la liste
        </button>
      </div>

      {showAdd && (
        <AddToListeModal liste={liste} restaurants={restaurants} onClose={() => setShowAdd(false)} />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// VUE PRINCIPALE
// ─────────────────────────────────────────────────────────────

export default function ListesView({ user, groupes, restaurants, onBack, onOpenRestaurant }) {
  const groupeIds = (groupes ?? []).map(g => g.id);
  const { listes, loading } = useListes(user, groupeIds);
  const [selectedListe, setSelectedListe] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  const handleDelete = async (listeId) => {
    await deleteListe(listeId);
    setSelectedListe(null);
  };

  if (selectedListe) {
    const liste = listes.find(l => l.id === selectedListe);
    if (!liste) { setSelectedListe(null); return null; }
    return (
      <ListeDetail
        liste={liste}
        restaurants={restaurants}
        onBack={() => setSelectedListe(null)}
        onDelete={handleDelete}
        onOpenRestaurant={onOpenRestaurant}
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
        <h1 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: '#1c1917' }}>Mes listes</h1>
      </div>

      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 480, width: '100%', margin: '0 auto' }}>

        <button onClick={() => setShowCreate(true)} style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          padding: '16px', borderRadius: 16, border: '2px dashed #e7e5e4',
          background: 'white', color: '#78716c', fontWeight: 800, fontSize: 13, cursor: 'pointer',
        }}>
          <Plus size={15} /> Nouvelle liste
        </button>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
            <Loader2 size={24} color="#d4d4d4" style={{ animation: 'spin 1s linear infinite' }} />
          </div>
        ) : listes.length === 0 ? (
          <p style={{ textAlign: 'center', fontSize: 12, color: '#d4d4d4', fontWeight: 600, padding: '40px 0' }}>
            Pas encore de liste. Crée la première !
          </p>
        ) : (
          listes.map(l => {
            const count = l.restaurants?.length ?? 0;
            const groupe = groupes?.find(g => g.id === l.groupeId);
            return (
              <button key={l.id} onClick={() => setSelectedListe(l.id)} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '14px 16px', borderRadius: 16,
                background: 'white', border: '1.5px solid #f0efee',
                boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                cursor: 'pointer', textAlign: 'left',
              }}>
                <span style={{ fontSize: 26 }}>{l.emoji}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: '#1c1917' }}>{l.name}</p>
                  <p style={{ margin: 0, fontSize: 11, color: '#a8a29e', fontWeight: 600 }}>
                    {count} resto{count > 1 ? 's' : ''}{groupe ? ` · ${groupe.emoji} ${groupe.name}` : ''}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {showCreate && (
        <CreateListeModal groupes={groupes ?? []} onClose={() => setShowCreate(false)} onCreated={setSelectedListe} />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}