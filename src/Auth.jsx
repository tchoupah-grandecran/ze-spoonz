import React, { useState } from 'react';
import { auth, googleProvider } from './firebase';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { Mail, Lock, LogIn, UserPlus, HelpCircle, ArrowLeft } from 'lucide-react';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setError(getFriendlyErrorMessage(err.code));
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccessMessage('Email de réinitialisation envoyé ! Vérifie ta boîte de réception.');
      setMode('login');
    } catch (err) {
      setError(getFriendlyErrorMessage(err.code));
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setSuccessMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(getFriendlyErrorMessage(err.code));
    }
  };

  const getFriendlyErrorMessage = (code) => {
    switch (code) {
      case 'auth/invalid-credential':    return 'Identifiants incorrects.';
      case 'auth/email-already-in-use':  return 'Cet email est déjà utilisé par un membre.';
      case 'auth/weak-password':         return 'Le mot de passe doit faire au moins 6 caractères.';
      case 'auth/invalid-email':         return "Format de l'email invalide.";
      case 'auth/user-not-found':        return "Aucun compte n'est associé à cet email.";
      default:                           return 'Une erreur est survenue, réessaye !';
    }
  };

  return (
    /* height:100% remplit le wrapper fixed inset:0 fourni par App.jsx
       overflow-y:auto permet le scroll sur petits écrans sans déborder */
    <div
  className="w-full flex flex-col items-center p-4 bg-[var(--bg)] overflow-y-auto"
  style={{
  height: '100%',   // ← hérite du parent fixed, pas du viewport
  paddingTop: 'max(env(safe-area-inset-top), 1rem)',
  paddingBottom: 'max(env(safe-area-inset-bottom), 1rem)',
  boxSizing: 'border-box',
}}
>
      <img
        src="https://i.imgur.com/5sBmleo.png"
        alt="Ze Spoonz Logo"
        className="w-full max-w-sm h-auto select-none mb-6"
      />

      <div className="w-full max-w-md glass-panel border border-stone-100 rounded-3xl p-8 shadow-2xl z-10">

        <div className="text-center mb-8">
          <p className="text-sm text-stone-600 font-semibold tracking-wide">
            {mode === 'login'  && "Le guide secret des restos de la bande"}
            {mode === 'signup' && "Rejoins la table des fins gourmets"}
            {mode === 'forgot' && "Pas de panique, on te renvoie une cuillère"}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-red-100/70 border border-red-300 text-red-800 text-sm font-semibold rounded-xl text-center backdrop-blur-sm">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="mb-6 p-3.5 bg-green-100/70 border border-green-300 text-green-800 text-sm font-semibold rounded-xl text-center backdrop-blur-sm">
            {successMessage}
          </div>
        )}

        {mode !== 'forgot' ? (
          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 w-5 h-5" />
              <input
                type="email"
                placeholder="Adresse email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3.5 bg-stone-50/50 border-2 border-stone-200 rounded-xl text-stone-950 placeholder-stone-400 focus:outline-none focus:border-spoonz-yellow text-base font-medium transition-all"
                required
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 w-5 h-5" />
              <input
                type="password"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-3.5 bg-stone-50/50 border-2 border-stone-200 rounded-xl text-stone-950 placeholder-stone-400 focus:outline-none focus:border-spoonz-yellow text-base font-medium transition-all"
                required
              />
            </div>

            {mode === 'login' && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => { setError(''); setMode('forgot'); }}
                  className="text-xs text-stone-500 hover:text-spoonz-red font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Mot de passe oublié ?
                </button>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 px-4 bg-spoonz-yellow hover:bg-amber-400 text-stone-950 font-black rounded-xl shadow-sm transition-all active:scale-[0.99] flex items-center justify-center gap-2 mt-6 cursor-pointer"
            >
              {mode === 'signup' ? <UserPlus className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
              {mode === 'signup' ? "Créer mon compte" : "Se connecter"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 w-5 h-5" />
              <input
                type="email"
                placeholder="Ton adresse email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-11 pr-4 py-3.5 bg-stone-50/50 border-2 border-stone-200 rounded-xl text-stone-950 placeholder-stone-400 focus:outline-none focus:border-spoonz-yellow text-base font-medium transition-all"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full py-3.5 px-4 bg-spoonz-yellow hover:bg-amber-400 text-stone-950 font-black rounded-xl shadow-sm transition-all active:scale-[0.99] flex items-center justify-center gap-2 mt-4 cursor-pointer"
            >
              Envoyer le lien de réinitialisation
            </button>
            <button
              type="button"
              onClick={() => { setError(''); setMode('login'); }}
              className="w-full py-2 text-sm text-stone-600 hover:text-stone-900 font-bold flex items-center justify-center gap-2 mt-2 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Retour à la connexion
            </button>
          </form>
        )}

        {mode !== 'forgot' && (
          <>
            <div className="relative flex py-6 items-center">
              <div className="flex-grow border-t border-stone-200" />
              <span className="flex-shrink mx-4 text-xs font-bold text-stone-400 uppercase tracking-widest">Ou</span>
              <div className="flex-grow border-t border-stone-200" />
            </div>

            <button
              onClick={handleGoogleAuth}
              type="button"
              className="w-full py-3.5 px-4 bg-stone-50/70 border-2 border-stone-200 hover:bg-stone-100/70 text-stone-700 font-bold rounded-xl transition-colors flex items-center justify-center gap-3 cursor-pointer backdrop-blur-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.42 1.74l3.3-3.3C17.74 1.58 15.04 1 12 1 7.35 1 3.4 3.65 1.5 7.5l3.6 2.8C6.06 7.14 8.78 5.04 12 5.04z"/>
                <path fill="#4285F4" d="M23.5 12.25c0-.82-.07-1.6-.2-2.35H12v4.45h6.45c-.27 1.43-1.08 2.64-2.3 3.45v2.87h3.7c2.16-2 3.65-4.94 3.65-8.42z"/>
                <path fill="#FBBC05" d="M5.1 14.7c-.25-.76-.4-1.57-.4-2.4s.15-1.64.4-2.4L1.5 7.1C.55 9 .02 11.14.02 13.4s.53 4.4 1.48 6.3l3.6-3z"/>
                <path fill="#34A853" d="M12 23c3.24 0 5.97-1.08 7.96-2.93l-3.7-2.87c-1.03.7-2.34 1.1-4.26 1.1-3.22 0-5.94-2.1-6.92-4.96l-3.6 2.8C3.4 20.35 7.35 23 12 23z"/>
              </svg>
              Continuer avec Google
            </button>

            <div className="text-center mt-8">
              <button
                onClick={() => { setError(''); setMode(mode === 'login' ? 'signup' : 'login'); }}
                className="text-sm text-spoonz-red hover:text-red-700 font-bold underline decoration-2 underline-offset-4 transition-colors cursor-pointer"
              >
                {mode === 'login' ? "Pas encore de compte ? Rejoins la bande" : "Déjà un compte ? Connecte-toi"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}