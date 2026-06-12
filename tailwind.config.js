/** @type {import('tailwindcss').Config} */

// =============================================================================
// SPOONZ — Tailwind Config · Bistrot Chic
// Étend Tailwind avec la palette, les polices et les tokens design Spoonz.
// Utilisé en tandem avec index.css qui expose les mêmes valeurs via var().
// =============================================================================

export default {
  // ── Détection des classes utilisées ───────────────────────────────────────
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],

  theme: {
    extend: {

      // ── Couleurs ───────────────────────────────────────────────────────────
      // Miroir exact des variables CSS :root
      colors: {
        primary:    '#E6B325', // Golden Saffron  — CTA, highlights
        accent:     '#A63D30', // Terracotta Earth — badges, hover
        bg:         '#FDFBF7', // Warm Paper       — fond global
        surface:    '#FFFFFF', // Blanc pur         — cartes, modales
        'map-sand': '#F2EFE9', // Map Sand          — fond carte

        title:      '#2D2520', // Deep Espresso    — titres
        body:       '#5A5551', // Soft Slate       — corps
        muted:      '#9E9891', // Gris chaud       — meta, placeholders
        border:     '#E8E4DC', // Warm border      — séparateurs

        // Teintes primaires déclinées (pour hover, états, backgrounds)
        'primary-50':  '#FEFAEE',
        'primary-100': '#FDF0C3',
        'primary-200': '#F9DC7A',
        'primary-300': '#F4C53C',
        'primary-400': '#E6B325', // ← base
        'primary-500': '#C99218',
        'primary-600': '#9B6F0F',

        // Teintes accent déclinées
        'accent-50':  '#FDF4F3',
        'accent-100': '#F9DED9',
        'accent-200': '#F0ADA3',
        'accent-300': '#D97060',
        'accent-400': '#A63D30', // ← base
        'accent-500': '#842E23',
        'accent-600': '#5E1F18',
      },

      // ── Polices ────────────────────────────────────────────────────────────
      fontFamily: {
        // Titres — Recoleta Alt (bistrot, chaleureux)
        display: ['Recoleta', 'Recoleta Alt', 'serif'],
        // Corps — Inter (lisibilité maximale)
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        // Mono — code
        mono:    ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },

      // ── Tailles de police ──────────────────────────────────────────────────
      fontSize: {
        '2xs': ['0.625rem',  { lineHeight: '1rem' }],
        xs:    ['0.75rem',   { lineHeight: '1.125rem' }],
        sm:    ['0.875rem',  { lineHeight: '1.375rem' }],
        base:  ['1rem',      { lineHeight: '1.6rem' }],
        lg:    ['1.125rem',  { lineHeight: '1.75rem' }],
        xl:    ['1.25rem',   { lineHeight: '1.875rem' }],
        '2xl': ['1.5rem',    { lineHeight: '2rem', letterSpacing: '-0.01em' }],
        '3xl': ['1.875rem',  { lineHeight: '2.25rem', letterSpacing: '-0.02em' }],
        '4xl': ['2.25rem',   { lineHeight: '2.5rem',  letterSpacing: '-0.02em' }],
        '5xl': ['3rem',      { lineHeight: '1.15',    letterSpacing: '-0.03em' }],
      },

      // ── Rayons ─────────────────────────────────────────────────────────────
      borderRadius: {
        sm:   '8px',
        md:   '16px',
        lg:   '24px',
        xl:   '32px',
        pill: '9999px',
      },

      // ── Ombres bistrot ─────────────────────────────────────────────────────
      boxShadow: {
        card:  '0 2px 8px rgba(45,37,32,0.06), 0 8px 24px rgba(45,37,32,0.08)',
        float: '0 4px 16px rgba(45,37,32,0.10), 0 16px 48px rgba(45,37,32,0.12)',
        popup: '0 10px 32px -4px rgba(45,37,32,0.18)',
        btn:   '0 2px 8px rgba(230,179,37,0.35), 0 1px 2px rgba(45,37,32,0.08)',
        'btn-hover': '0 4px 16px rgba(230,179,37,0.45)',
      },

      // ── Transitions ────────────────────────────────────────────────────────
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      transitionDuration: {
        DEFAULT: '200ms',
      },

      // ── Espacement étendu ──────────────────────────────────────────────────
      spacing: {
        '4.5': '1.125rem',
        '13':  '3.25rem',
        '18':  '4.5rem',
        '22':  '5.5rem',
        '26':  '6.5rem',
      },

      // ── Backdrop blur ──────────────────────────────────────────────────────
      backdropBlur: {
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
      },
    },
  },

  plugins: [],
};