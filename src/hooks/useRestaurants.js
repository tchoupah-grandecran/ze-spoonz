import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Écoute la collection /restaurants en temps réel.
 * Chaque document contient les champs dénormalisés (reviewCount, dominantNote, lastReviewAt)
 * mis à jour par la Cloud Function — pas besoin de charger les sous-collections ici.
 */
export function useRestaurants(user) {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState(null);

  useEffect(() => {
    if (!user) {
      setRestaurants([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'restaurants'),
      orderBy('lastReviewAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setRestaurants(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error('useRestaurants:', err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  return { restaurants, loading, error };
}