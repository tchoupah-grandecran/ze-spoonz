const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const { initializeApp }     = require('firebase-admin/app');
const { getFirestore }      = require('firebase-admin/firestore');

initializeApp();
const db = getFirestore();

const NOTE_ORDER = ['broken', 'silver', 'gold', 'holy'];

function getDominantNote(reviews) {
  if (!reviews.length) return null;
  return [...reviews].sort(
    (a, b) => NOTE_ORDER.indexOf(b.note ?? 'broken') - NOTE_ORDER.indexOf(a.note ?? 'broken')
  )[0].note ?? 'broken';
}

function getNoteDistribution(reviews) {
  return NOTE_ORDER.reduce((acc, n) => {
    acc[n] = reviews.filter(r => r.note === n).length;
    return acc;
  }, {});
}

/**
 * Se déclenche à chaque create/update/delete d'une review.
 * Relit toutes les reviews du restaurant et met à jour les champs dénormalisés.
 * 
 * Champs maintenus sur /restaurants/{restaurantId} :
 *   reviewCount   : number
 *   dominantNote  : 'broken' | 'silver' | 'gold' | 'holy' | null
 *   lastReviewAt  : timestamp
 */
exports.onReviewWritten = onDocumentWritten(
  'restaurants/{restaurantId}/reviews/{reviewId}',
  async (event) => {
    const { restaurantId } = event.params;
    const restaurantRef    = db.doc(`restaurants/${restaurantId}`);

    const reviewsSnap = await db
      .collection(`restaurants/${restaurantId}/reviews`)
      .get();

    const reviews = reviewsSnap.docs.map(d => d.data());

    const reviewCount     = reviews.length;
    const dominantNote    = getDominantNote(reviews);
    const noteDistribution = getNoteDistribution(reviews);

    const lastReviewAt = reviews.reduce((max, r) => {
      const t = r.createdAt?.toMillis?.() ?? 0;
      return t > max ? t : max;
    }, 0);

    await restaurantRef.update({
      reviewCount,
      dominantNote,
      noteDistribution,
      lastReviewAt: lastReviewAt ? new Date(lastReviewAt) : null,
    });

    // Recalcule les badges de l'utilisateur concerné
    const data = event.data?.after?.exists
      ? event.data.after.data()
      : event.data?.before?.data();

    if (data?.userId) {
      await recomputeBadges(data.userId);
    }
  }
);

// ─────────────────────────────────────────────────────────────
// BADGES
// ─────────────────────────────────────────────────────────────

const BADGE_DEFINITIONS = [
  { id: 'first_review',    test: (s) => s.totalReviews >= 1 },
  { id: 'explorer_5',       test: (s) => s.uniqueCuisines >= 5 },
  { id: 'explorer_10',      test: (s) => s.uniqueCuisines >= 10 },
  { id: 'severe_critic',    test: (s) => s.brokenCount >= 3 },
  { id: 'holy_grail',       test: (s) => s.holyCount >= 1 },
  { id: 'contributor_10',   test: (s) => s.totalReviews >= 10 },
  { id: 'contributor_25',   test: (s) => s.totalReviews >= 25 },
  { id: 'first_resto',      test: (s) => s.restosCreated >= 1 },
];

/**
 * Recalcule les badges d'un utilisateur en parcourant toutes ses reviews.
 * Note : nécessite une collection group query "reviews".
 */
async function recomputeBadges(userId) {
  const reviewsSnap = await db
    .collectionGroup('reviews')
    .where('userId', '==', userId)
    .get();

  const reviews = reviewsSnap.docs.map(d => d.data());

  const restosCreatedSnap = await db
    .collection('restaurants')
    .where('createdBy', '==', userId)
    .get();

  // Récupère les cuisines des restos notés par l'utilisateur
  const restaurantIds = [...new Set(reviewsSnap.docs.map(d => d.ref.parent.parent.id))];
  const cuisineSet = new Set();

  for (const id of restaurantIds) {
    const restoDoc = await db.doc(`restaurants/${id}`).get();
    const cuisine = restoDoc.data()?.cuisine;
    if (cuisine) cuisineSet.add(cuisine);
  }

  const stats = {
    totalReviews:   reviews.length,
    brokenCount:    reviews.filter(r => r.note === 'broken').length,
    holyCount:      reviews.filter(r => r.note === 'holy').length,
    uniqueCuisines: cuisineSet.size,
    restosCreated:  restosCreatedSnap.size,
  };

  const earnedBadges = BADGE_DEFINITIONS
    .filter(b => b.test(stats))
    .map(b => b.id);

  await db.doc(`utilisateurs/${userId}`).update({ badges: earnedBadges });
}