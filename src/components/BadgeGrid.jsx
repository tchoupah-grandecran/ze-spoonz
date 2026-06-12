import React from 'react';

// ─────────────────────────────────────────────────────────────
// Définitions des badges — miroir de functions/index.js
// ─────────────────────────────────────────────────────────────

export const BADGE_DEFINITIONS = {
  first_review:  { emoji: '🥄', label: 'Premier avis',        description: 'A posté son premier avis' },
  contributor_10: { emoji: '📝', label: 'Contributeur',        description: '10 avis postés' },
  contributor_25: { emoji: '✍️', label: 'Pilier de la bande',  description: '25 avis postés' },
  explorer_5:    { emoji: '🧭', label: 'Explorateur',         description: '5 cuisines différentes testées' },
  explorer_10:   { emoji: '🌍', label: 'Globe-trotter',        description: '10 cuisines différentes testées' },
  severe_critic: { emoji: '⚖️', label: 'Critique sévère',      description: '3 cuillères cassées distribuées' },
  holy_grail:    { emoji: '🏆', label: 'Le Graal',             description: 'A trouvé un Bowl doré' },
  first_resto:   { emoji: '📍', label: 'Pionnier',             description: 'A ajouté un nouveau resto' },
};

// ─────────────────────────────────────────────────────────────
// Liste de badges (grille)
// ─────────────────────────────────────────────────────────────

export function BadgeGrid({ earnedBadges = [] }) {
  const earned = new Set(earnedBadges);

  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10,
    }}>
      {Object.entries(BADGE_DEFINITIONS).map(([id, def]) => {
        const isEarned = earned.has(id);
        return (
          <div key={id} title={def.description} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
            padding: '12px 6px', borderRadius: 14,
            background: isEarned ? '#fffbeb' : '#fafaf9',
            border: isEarned ? '1.5px solid #fde68a' : '1.5px solid #f5f5f4',
            opacity: isEarned ? 1 : 0.4,
          }}>
            <span style={{ fontSize: 24, filter: isEarned ? 'none' : 'grayscale(1)' }}>
              {def.emoji}
            </span>
            <span style={{
              fontSize: 9, fontWeight: 700, color: isEarned ? '#92400e' : '#a8a29e',
              textAlign: 'center', lineHeight: 1.2,
            }}>
              {def.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}