import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Charge les reviews d'un restaurant en temps réel.
 * N'est appelé que quand restaurantId est non-null (drawer ouvert).
 */
export function useReviews(restaurantId) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  useEffect(() => {
    if (!restaurantId) {
      setReviews([]);
      return;
    }

    setLoading(true);

    const q = query(
      collection(db, 'restaurants', restaurantId, 'reviews'),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setReviews(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error('useReviews:', err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [restaurantId]);

  return { reviews, loading, error };
}