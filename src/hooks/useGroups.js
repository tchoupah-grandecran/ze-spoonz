import { useEffect, useState } from 'react';
import { doc, onSnapshot, collection, query, where, documentId } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Charge les groupes dont l'utilisateur courant est membre.
 * Écoute /utilisateurs/{uid} pour la liste groupeIds,
 * puis écoute chaque /groupes/{id} correspondant.
 */
export function useGroups(user) {
  const [groupeIds, setGroupeIds] = useState([]);
  const [groupes, setGroupes]     = useState([]);
  const [loading, setLoading]     = useState(true);

  // 1. Écoute groupeIds sur le profil user
  useEffect(() => {
    if (!user) { setGroupeIds([]); setLoading(false); return; }

    const unsub = onSnapshot(doc(db, 'utilisateurs', user.uid), (snap) => {
      setGroupeIds(snap.data()?.groupeIds ?? []);
    });

    return () => unsub();
  }, [user]);

  // 2. Écoute les groupes correspondants
  useEffect(() => {
    if (!groupeIds.length) { setGroupes([]); setLoading(false); return; }

    // Firestore limite "in" à 30 valeurs — suffisant pour ce use case
    const q = query(collection(db, 'groupes'), where(documentId(), 'in', groupeIds.slice(0, 30)));

    const unsub = onSnapshot(q, (snap) => {
      setGroupes(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (err) => {
      console.error('useGroups:', err);
      setLoading(false);
    });

    return () => unsub();
  }, [groupeIds]);

  return { groupes, loading };
}