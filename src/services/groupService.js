import { db, auth } from '../firebase';
import {
  collection, doc, addDoc, updateDoc, deleteDoc, getDoc, getDocs,
  query, where, arrayUnion, arrayRemove, serverTimestamp,
} from 'firebase/firestore';

// ─────────────────────────────────────────────────────────────
// GROUPES
// ─────────────────────────────────────────────────────────────

function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans I/O/0/1 ambigus
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

/**
 * Crée un groupe. L'utilisateur courant en devient automatiquement membre + admin.
 * @param {{ name: string, emoji: string }} data
 * @returns {Promise<string>} groupeId
 */
export async function createGroup({ name, emoji }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Non authentifié');

  const ref = await addDoc(collection(db, 'groupes'), {
    name: name.trim(),
    emoji: emoji ?? '🍽️',
    createdBy: user.uid,
    inviteCode: generateInviteCode(),
    members: [{
      uid: user.uid,
      displayName: user.displayName ?? 'Anonyme',
      photoURL: user.photoURL ?? null,
    }],
    createdAt: serverTimestamp(),
  });

  // Dénormalisation côté user pour requêtes rapides
  await updateDoc(doc(db, 'utilisateurs', user.uid), {
    groupeIds: arrayUnion(ref.id),
  });

  return ref.id;
}

/**
 * Rejoint un groupe via son code d'invitation.
 * @param {string} inviteCode
 * @returns {Promise<{id: string, name: string}>}
 */
export async function joinGroupByCode(inviteCode) {
  const user = auth.currentUser;
  if (!user) throw new Error('Non authentifié');

  const code = inviteCode.trim().toUpperCase();
  const q = query(collection(db, 'groupes'), where('inviteCode', '==', code));
  const snap = await getDocs(q);

  if (snap.empty) throw new Error('Code invalide.');

  const groupeDoc = snap.docs[0];
  const groupeData = groupeDoc.data();

  if (groupeData.members.some(m => m.uid === user.uid)) {
    throw new Error('Tu es déjà membre de ce groupe.');
  }

  await updateDoc(doc(db, 'groupes', groupeDoc.id), {
    members: arrayUnion({
      uid: user.uid,
      displayName: user.displayName ?? 'Anonyme',
      photoURL: user.photoURL ?? null,
    }),
  });

  await updateDoc(doc(db, 'utilisateurs', user.uid), {
    groupeIds: arrayUnion(groupeDoc.id),
  });

  return { id: groupeDoc.id, name: groupeData.name };
}

/**
 * Quitte un groupe.
 */
export async function leaveGroup(groupeId) {
  const user = auth.currentUser;
  if (!user) throw new Error('Non authentifié');

  const ref = doc(db, 'groupes', groupeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;

  const members = snap.data().members ?? [];
  const updatedMembers = members.filter(m => m.uid !== user.uid);

  await updateDoc(ref, { members: updatedMembers });
  await updateDoc(doc(db, 'utilisateurs', user.uid), {
    groupeIds: arrayRemove(groupeId),
  });
}

// ─────────────────────────────────────────────────────────────
// LISTES THÉMATIQUES
// ─────────────────────────────────────────────────────────────

/**
 * @param {{ name: string, emoji: string, groupeId: string|null }} data
 */
export async function createListe({ name, emoji, groupeId = null }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Non authentifié');

  const ref = await addDoc(collection(db, 'listes'), {
    name: name.trim(),
    emoji: emoji ?? '📋',
    createdBy: user.uid,
    groupeId,
    restaurants: [],
    createdAt: serverTimestamp(),
  });

  return ref.id;
}

export async function addRestaurantToListe(listeId, restaurantId) {
  await updateDoc(doc(db, 'listes', listeId), {
    restaurants: arrayUnion(restaurantId),
  });
}

export async function removeRestaurantFromListe(listeId, restaurantId) {
  await updateDoc(doc(db, 'listes', listeId), {
    restaurants: arrayRemove(restaurantId),
  });
}

export async function deleteListe(listeId) {
  await deleteDoc(doc(db, 'listes', listeId));
}

export async function renameListe(listeId, name) {
  await updateDoc(doc(db, 'listes', listeId), { name: name.trim() });
}

// ─────────────────────────────────────────────────────────────
// SESSIONS DE VOTE
// ─────────────────────────────────────────────────────────────

/**
 * Crée une session de vote dans un groupe.
 * @param {string} groupeId
 * @param {string[]} candidateIds — IDs des restaurants en lice (3-5)
 */
export async function createSession(groupeId, candidateIds) {
  const user = auth.currentUser;
  if (!user) throw new Error('Non authentifié');

  const ref = await addDoc(collection(db, 'groupes', groupeId, 'sessions'), {
    createdBy: user.uid,
    candidates: candidateIds,
    votes: {},
    status: 'open',
    createdAt: serverTimestamp(),
  });

  return ref.id;
}

/**
 * Enregistre/modifie le vote de l'utilisateur courant.
 */
export async function castVote(groupeId, sessionId, restaurantId) {
  const user = auth.currentUser;
  if (!user) throw new Error('Non authentifié');

  await updateDoc(doc(db, 'groupes', groupeId, 'sessions', sessionId), {
    [`votes.${user.uid}`]: restaurantId,
  });
}

/**
 * Ferme une session (créateur uniquement — vérifié par les rules).
 */
export async function closeSession(groupeId, sessionId) {
  await updateDoc(doc(db, 'groupes', groupeId, 'sessions', sessionId), {
    status: 'closed',
  });
}