import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Écoute les sessions de vote d'un groupe, triées par date desc.
 */
export function useSessions(groupeId) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    if (!groupeId) { setSessions([]); return; }

    setLoading(true);
    const q = query(
      collection(db, 'groupes', groupeId, 'sessions'),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(q, (snap) => {
      setSessions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, (err) => {
      console.error('useSessions:', err);
      setLoading(false);
    });

    return () => unsub();
  }, [groupeId]);

  return { sessions, loading };
}