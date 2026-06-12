import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where, or } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Charge les listes créées par l'utilisateur courant
 * + les listes partagées des groupes dont il est membre.
 */
export function useListes(user, groupeIds = []) {
  const [listes, setListes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setListes([]); setLoading(false); return; }

    // Firestore ne permet pas facilement un OR complexe avec "in" sur 2 champs.
    // On fait 2 listeners séparés et on fusionne.
    const ownListesQuery = query(collection(db, 'listes'), where('createdBy', '==', user.uid));

    let ownListes = [];
    let groupListes = [];

    const merge = () => {
      const map = new Map();
      [...ownListes, ...groupListes].forEach(l => map.set(l.id, l));
      setListes(Array.from(map.values()));
      setLoading(false);
    };

    const unsubOwn = onSnapshot(ownListesQuery, (snap) => {
      ownListes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      merge();
    });

    let unsubGroup = () => {};
    if (groupeIds.length > 0) {
      const groupListesQuery = query(
        collection(db, 'listes'),
        where('groupeId', 'in', groupeIds.slice(0, 30))
      );
      unsubGroup = onSnapshot(groupListesQuery, (snap) => {
        groupListes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        merge();
      });
    } else {
      merge();
    }

    return () => { unsubOwn(); unsubGroup(); };
  }, [user, groupeIds.join(',')]);

  return { listes, loading };
}