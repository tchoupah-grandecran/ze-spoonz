import React, { useState } from 'react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { db, auth } from './firebase';
import { User, Loader2 } from 'lucide-react';

export default function CompleteProfile({ onComplete }) {
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = displayName.trim();
    if (name.length < 2) {
      setError('Ton prénom doit faire au moins 2 caractères.');
      return;
    }

    setLoading(true);
    try {
      const user = auth.currentUser;

      await updateProfile(user, { displayName: name });

      await setDoc(doc(db, 'utilisateurs', user.uid), {
        uid: user.uid,
        displayName: name,
        displayNameLower: name.toLowerCase(),
        email: user.email,
        photoURL: user.photoURL ?? null,
        createdAt: serverTimestamp(),
      });

      onComplete();
    } catch (err) {
      console.error(err);
      setError("Erreur lors de la sauvegarde. Réessaie.");
    } finally {
      setLoading(false);
    }
  };

  return (
    /* ✅ CORRECTION : aligné sur la même stratégie fixed+inset:0 que les autres vues */
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background: 'var(--bg)',
        overflowY: 'auto',
        boxSizing: 'border-box',
      }}
    >
      <img
        src="https://i.imgur.com/5sBmleo.png"
        alt="Ze Spoonz Logo"
        className="w-full max-w-xs h-auto mb-8 select-none"
      />

      <div className="w-full max-w-md bg-[var(--surface)] border border-stone-100 rounded-3xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <h2 className="text-xl font-black text-stone-900 mb-2">Une dernière chose 🥄</h2>
          <p className="text-sm text-stone-500 font-medium">
            Comment t'appellent tes amis à table ?
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-red-100 border border-red-300 text-red-800 text-sm font-semibold rounded-xl text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Ton prénom ou pseudo"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full pl-11 pr-4 py-3.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 placeholder-stone-400 focus:outline-none focus:border-amber-400 text-base font-medium transition-all"
              autoFocus
              maxLength={30}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading || displayName.trim().length < 2}
            className="w-full py-3.5 bg-stone-900 hover:bg-stone-700 text-white font-black rounded-xl transition-all disabled:opacity-40 flex items-center justify-center gap-2 mt-2"
          >
            {loading
              ? <Loader2 className="animate-spin w-5 h-5" />
              : "Rejoindre la table 🎉"
            }
          </button>
        </form>
      </div>
    </div>
  );
}