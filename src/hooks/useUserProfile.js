import { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

export function useUserProfile(user) {
  const [profile, setProfile] = useState(undefined); // undefined = chargement
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const fetchProfile = async () => {
      const ref = doc(db, 'utilisateurs', user.uid);
      const snap = await getDoc(ref);
      setProfile(snap.exists() ? snap.data() : null);
      setLoading(false);
    };

    fetchProfile();
  }, [user]);

  return { profile, loading, setProfile };
}