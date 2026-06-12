import React, { useState } from 'react';
import { auth, googleProvider } from './firebase';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { Mail, Lock, LogIn, UserPlus, HelpCircle, ArrowLeft } from 'lucide-react';

/* ─────────────────────────────────────────────────────────────────────────────
   Sous-composant : champ de saisie avec icône — style design system Spoonz
   ───────────────────────────────────────────────────────────────────────── */
function InputField({ icon: Icon, type, placeholder, value, onChange, required }) {
  const [focused, setFocused] = useState(false);
  return (
    <div
      className="relative transition-all duration-200"
      style={{
        filter: focused
          ? 'drop-shadow(0 2px 8px rgba(230,179,37,0.18))'
          : 'none',
      }}
    >
      <Icon
        className="absolute left-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5 transition-colors duration-200"
        style={{ color: focused ? 'var(--color-primary)' : 'var(--color-muted)' }}
      />
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        required={required}
        style={{
          width: '100%',
          paddingLeft: '2.75rem',
          paddingRight: '1rem',
          paddingTop: '0.875rem',
          paddingBottom: '0.875rem',
          background: 'rgba(253,251,247,0.6)',
          border: focused
            ? '2px solid var(--color-primary)'
            : '2px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--color-text-title)',
          fontFamily: 'var(--font-body)',
          fontSize: '0.9375rem',
          fontWeight: 500,
          outline: 'none',
          transition: 'border-color 200ms, background 200ms',
        }}
        onMouseOver={e => {
          if (!focused) e.target.style.borderColor = 'rgba(230,179,37,0.4)';
        }}
        onMouseOut={e => {
          if (!focused) e.target.style.borderColor = 'var(--color-border)';
        }}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Décoration : grains de café SVG en arrière-plan (ambient texture)
   ───────────────────────────────────────────────────────────────────────── */
function CoffeeGrains() {
  const grains = [
    { cx: '8%',  cy: '12%', r: 3,   op: 0.08, rot: 30  },
    { cx: '92%', cy: '8%',  r: 4,   op: 0.06, rot: 120 },
    { cx: '5%',  cy: '55%', r: 2.5, op: 0.07, rot: 75  },
    { cx: '96%', cy: '42%', r: 3.5, op: 0.07, rot: 200 },
    { cx: '15%', cy: '88%', r: 3,   op: 0.06, rot: 160 },
    { cx: '85%', cy: '82%', r: 4,   op: 0.05, rot: 45  },
    { cx: '50%', cy: '4%',  r: 2,   op: 0.05, rot: 90  },
    { cx: '72%', cy: '96%', r: 3,   op: 0.06, rot: 15  },
  ];
  return (
    <svg
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      preserveAspectRatio="xMidYMid slice"
    >
      {grains.map((g, i) => (
        <ellipse
          key={i}
          cx={g.cx} cy={g.cy}
          rx={g.r * 2} ry={g.r}
          fill="var(--color-text-title)"
          opacity={g.op}
          transform={`rotate(${g.rot} ${g.cx === '50%' ? 200 : parseInt(g.cx)} ${g.cy === '4%' ? 16 : parseInt(g.cy)})`}
          style={{ transformOrigin: `${g.cx} ${g.cy}` }}
        />
      ))}
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Composant principal Auth
   ───────────────────────────────────────────────────────────────────────── */
export default function Auth() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMessage('');
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) { setError(getFriendlyErrorMessage(err.code)); }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError(''); setSuccessMessage('');
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccessMessage('Email de réinitialisation envoyé ! Vérifie ta boîte de réception.');
      setMode('login');
    } catch (err) { setError(getFriendlyErrorMessage(err.code)); }
  };

  const handleGoogleAuth = async () => {
    setError(''); setSuccessMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) { setError(getFriendlyErrorMessage(err.code)); }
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

  /* ── Libellés selon le mode ────────────────────────────────────────────── */
  const subtitles = {
    login:  'Le guide secret des restos de la bande',
    signup: 'Rejoins la table des fins gourmets',
    forgot: 'Pas de panique, on te renvoie une cuillère',
  };

  return (
    /* ── Conteneur plein écran — fixed + inset:0 (robuste sur mobile Safari) */
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--color-bg)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        overflowY: 'auto',
        paddingTop:    'max(env(safe-area-inset-top),    1.5rem)',
        paddingBottom: 'max(env(safe-area-inset-bottom), 1.5rem)',
        paddingLeft:  '1rem',
        paddingRight: '1rem',
        boxSizing: 'border-box',
      }}
    >
      {/* Texture grain ambient */}
      <CoffeeGrains />

      {/* Halo doré décoratif en haut */}
      <div aria-hidden="true" style={{
        position: 'fixed',
        top: '-120px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '600px',
        height: '280px',
        borderRadius: '50%',
        background: 'radial-gradient(ellipse, rgba(230,179,37,0.15) 0%, transparent 70%)',
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      {/* ── Logo ─────────────────────────────────────────────────────────── */}
      <img
        src="https://i.imgur.com/5sBmleo.png"
        alt="Ze Spoonz Logo"
        style={{
          width: '100%',
          maxWidth: '280px',
          height: 'auto',
          userSelect: 'none',
          marginBottom: '2rem',
          position: 'relative',
          zIndex: 1,
          filter: 'drop-shadow(0 4px 12px rgba(45,37,32,0.12))',
        }}
      />

      {/* ── Carte principale ─────────────────────────────────────────────── */}
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: 'clamp(1.5rem, 5vw, 2.5rem)',
          position: 'relative',
          zIndex: 1,
          /* Trait doré subtil en haut de la carte */
          borderTop: '3px solid var(--color-primary)',
          borderRadius: 'var(--radius-xl)',
        }}
      >
        {/* ── En-tête de la carte ─────────────────────────────────────────── */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          {/* Petite icône cuillère décorative */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            background: 'rgba(230,179,37,0.12)',
            border: '1.5px solid rgba(230,179,37,0.25)',
            marginBottom: '0.875rem',
          }}>
            <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>🥄</span>
          </div>

          <h2 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.5rem',
            fontWeight: 700,
            color: 'var(--color-text-title)',
            letterSpacing: '-0.02em',
            marginBottom: '0.375rem',
          }}>
            {mode === 'login'  && 'Bon retour !'}
            {mode === 'signup' && 'Bienvenue !'}
            {mode === 'forgot' && 'Mot de passe oublié'}
          </h2>

          <p style={{
            fontFamily: 'var(--font-body)',
            fontSize: '0.875rem',
            color: 'var(--color-text-body)',
            fontWeight: 500,
          }}>
            {subtitles[mode]}
          </p>
        </div>

        {/* ── Messages d'état ─────────────────────────────────────────────── */}
        {error && (
          <div style={{
            marginBottom: '1.25rem',
            padding: '0.875rem 1rem',
            background: 'rgba(166,61,48,0.08)',
            border: '1px solid rgba(166,61,48,0.25)',
            color: 'var(--color-accent)',
            fontSize: '0.875rem',
            fontWeight: 600,
            borderRadius: 'var(--radius-md)',
            textAlign: 'center',
          }}>
            {error}
          </div>
        )}

        {successMessage && (
          <div style={{
            marginBottom: '1.25rem',
            padding: '0.875rem 1rem',
            background: 'rgba(34,197,94,0.08)',
            border: '1px solid rgba(34,197,94,0.25)',
            color: '#166534',
            fontSize: '0.875rem',
            fontWeight: 600,
            borderRadius: 'var(--radius-md)',
            textAlign: 'center',
          }}>
            {successMessage}
          </div>
        )}

        {/* ── Formulaires ─────────────────────────────────────────────────── */}
        {mode !== 'forgot' ? (
          <form onSubmit={handleEmailAuth} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>

            <InputField
              icon={Mail}
              type="email"
              placeholder="Adresse email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <InputField
              icon={Lock}
              type="password"
              placeholder="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {mode === 'login' && (
              <div style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  onClick={() => { setError(''); setMode('forgot'); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '0.8125rem',
                    color: 'var(--color-muted)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontFamily: 'var(--font-body)',
                    transition: 'color 200ms',
                  }}
                  onMouseOver={e => e.currentTarget.style.color = 'var(--color-accent)'}
                  onMouseOut={e => e.currentTarget.style.color = 'var(--color-muted)'}
                >
                  <HelpCircle style={{ width: '0.875rem', height: '0.875rem' }} />
                  Mot de passe oublié ?
                </button>
              </div>
            )}

            {/* ── Bouton principal ─────────────────────────────────────────── */}
            <button
              type="submit"
              className="btn-primary"
              style={{
                width: '100%',
                marginTop: '0.75rem',
                paddingTop: '0.9375rem',
                paddingBottom: '0.9375rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '1rem',
              }}
            >
              {mode === 'signup'
                ? <><UserPlus style={{ width: '1.125rem', height: '1.125rem' }} /> Créer mon compte</>
                : <><LogIn style={{ width: '1.125rem', height: '1.125rem' }} /> Se connecter</>
              }
            </button>
          </form>

        ) : (
          /* ── Mode "mot de passe oublié" ──────────────────────────────────── */
          <form onSubmit={handleForgotPassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <InputField
              icon={Mail}
              type="email"
              placeholder="Ton adresse email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <button
              type="submit"
              className="btn-primary"
              style={{
                width: '100%',
                marginTop: '0.5rem',
                paddingTop: '0.9375rem',
                paddingBottom: '0.9375rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.9375rem',
              }}
            >
              Envoyer le lien de réinitialisation
            </button>

            <button
              type="button"
              onClick={() => { setError(''); setMode('login'); }}
              style={{
                background: 'none',
                border: 'none',
                width: '100%',
                padding: '0.5rem',
                fontSize: '0.875rem',
                color: 'var(--color-text-body)',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.375rem',
                fontFamily: 'var(--font-body)',
                transition: 'color 200ms',
              }}
              onMouseOver={e => e.currentTarget.style.color = 'var(--color-text-title)'}
              onMouseOut={e => e.currentTarget.style.color = 'var(--color-text-body)'}
            >
              <ArrowLeft style={{ width: '1rem', height: '1rem' }} />
              Retour à la connexion
            </button>
          </form>
        )}

        {/* ── Séparateur + Google ──────────────────────────────────────────── */}
        {mode !== 'forgot' && (
          <>
            {/* Séparateur "Ou" */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              margin: '1.75rem 0',
            }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--color-border)' }} />
              <span style={{
                fontFamily: 'var(--font-body)',
                fontSize: '0.6875rem',
                fontWeight: 700,
                color: 'var(--color-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}>Ou</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--color-border)' }} />
            </div>

            {/* Bouton Google */}
            <button
              onClick={handleGoogleAuth}
              type="button"
              style={{
                width: '100%',
                padding: '0.875rem 1rem',
                background: 'rgba(253,251,247,0.7)',
                border: '1.5px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-text-title)',
                fontFamily: 'var(--font-body)',
                fontWeight: 600,
                fontSize: '0.9375rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                backdropFilter: 'blur(8px)',
                transition: 'background 200ms, border-color 200ms, transform 200ms',
              }}
              onMouseOver={e => {
                e.currentTarget.style.background = 'rgba(253,251,247,0.95)';
                e.currentTarget.style.borderColor = 'rgba(230,179,37,0.4)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseOut={e => {
                e.currentTarget.style.background = 'rgba(253,251,247,0.7)';
                e.currentTarget.style.borderColor = 'var(--color-border)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <svg style={{ width: '1.125rem', height: '1.125rem' }} viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.42 1.74l3.3-3.3C17.74 1.58 15.04 1 12 1 7.35 1 3.4 3.65 1.5 7.5l3.6 2.8C6.06 7.14 8.78 5.04 12 5.04z"/>
                <path fill="#4285F4" d="M23.5 12.25c0-.82-.07-1.6-.2-2.35H12v4.45h6.45c-.27 1.43-1.08 2.64-2.3 3.45v2.87h3.7c2.16-2 3.65-4.94 3.65-8.42z"/>
                <path fill="#FBBC05" d="M5.1 14.7c-.25-.76-.4-1.57-.4-2.4s.15-1.64.4-2.4L1.5 7.1C.55 9 .02 11.14.02 13.4s.53 4.4 1.48 6.3l3.6-3z"/>
                <path fill="#34A853" d="M12 23c3.24 0 5.97-1.08 7.96-2.93l-3.7-2.87c-1.03.7-2.34 1.1-4.26 1.1-3.22 0-5.94-2.1-6.92-4.96l-3.6 2.8C3.4 20.35 7.35 23 12 23z"/>
              </svg>
              Continuer avec Google
            </button>

            {/* ── Switch login / signup ────────────────────────────────────── */}
            <div style={{ textAlign: 'center', marginTop: '1.75rem' }}>
              {/* Trait décoratif */}
              <div style={{
                width: '32px',
                height: '2px',
                background: 'var(--color-primary)',
                borderRadius: '2px',
                margin: '0 auto 1rem',
                opacity: 0.5,
              }} />
              <button
                onClick={() => { setError(''); setMode(mode === 'login' ? 'signup' : 'login'); }}
                style={{
                  background: 'none',
                  border: 'none',
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.875rem',
                  color: 'var(--color-accent)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  textDecorationThickness: '2px',
                  textUnderlineOffset: '3px',
                  transition: 'color 200ms',
                }}
                onMouseOver={e => e.currentTarget.style.color = '#7a2d23'}
                onMouseOut={e => e.currentTarget.style.color = 'var(--color-accent)'}
              >
                {mode === 'login'
                  ? 'Pas encore de compte ? Rejoins la bande'
                  : 'Déjà un compte ? Connecte-toi'}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Petite mention bas de page */}
      <p style={{
        fontFamily: 'var(--font-body)',
        fontSize: '0.75rem',
        color: 'var(--color-muted)',
        marginTop: '1.5rem',
        textAlign: 'center',
        position: 'relative',
        zIndex: 1,
      }}>
        Ze Spoonz — Le guide des fins gourmets
      </p>
    </div>
  );
}