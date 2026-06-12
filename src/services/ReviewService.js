import { db, auth, storage } from '../firebase';
import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

// ── Review ────────────────────────────────────────────────────

/**
 * Ajoute une review dans la sous-collection /restaurants/{id}/reviews
 * Les champs dénormalisés (reviewCount, dominantNote, lastReviewAt)
 * sont mis à jour par la Cloud Function onReviewWritten.
 *
 * @param {string} restaurantId
 * @param {{ recommended: boolean, note: string|null, comment: string, dishPhotoFile?: File }} data
 */
export async function addReview(restaurantId, data) {
  const user = auth.currentUser;
  if (!user) throw new Error('Non authentifié');

  let dishPhotoURL = null;

  if (data.dishPhotoFile) {
    const storageRef = ref(storage, `dishes/${restaurantId}/${user.uid}_${Date.now()}`);
    await uploadBytes(storageRef, data.dishPhotoFile);
    dishPhotoURL = await getDownloadURL(storageRef);
  }

  await addDoc(
    collection(db, 'restaurants', restaurantId, 'reviews'),
    {
      userId:      user.uid,
      displayName: user.displayName ?? 'Anonyme',
      photoURL:    user.photoURL ?? null,
      recommended: data.recommended,
      note:        data.recommended ? (data.note ?? null) : 'broken',
      comment:     data.comment?.trim() ?? '',
      dishPhotoURL,
      createdAt:   serverTimestamp(),
    }
  );
}

/**
 * Met à jour une review existante.
 */
export async function updateReview(restaurantId, reviewId, data) {
  const user = auth.currentUser;
  if (!user) throw new Error('Non authentifié');

  let dishPhotoURL = data.dishPhotoURL ?? null;

  if (data.dishPhotoFile) {
    const storageRef = ref(storage, `dishes/${restaurantId}/${user.uid}_${Date.now()}`);
    await uploadBytes(storageRef, data.dishPhotoFile);
    dishPhotoURL = await getDownloadURL(storageRef);
  }

  await updateDoc(
    doc(db, 'restaurants', restaurantId, 'reviews', reviewId),
    {
      recommended: data.recommended,
      note:        data.recommended ? (data.note ?? null) : 'broken',
      comment:     data.comment?.trim() ?? '',
      dishPhotoURL,
    }
  );
}

/**
 * Supprime une review.
 */
export async function deleteReview(restaurantId, reviewId) {
  await deleteDoc(
    doc(db, 'restaurants', restaurantId, 'reviews', reviewId)
  );
}

// ── Restaurant ────────────────────────────────────────────────

/**
 * Crée un nouveau restaurant + sa première review en une transaction.
 * Les champs dénormalisés seront remplis par la Cloud Function.
 *
 * @param {{ place: GooglePlace, cuisine: string|null }} restoData
 * @param {{ recommended: boolean, note: string|null, comment: string, dishPhotoFile?: File }} reviewData
 */
export async function createRestaurantWithReview(restoData, reviewData) {
  const user = auth.currentUser;
  if (!user) throw new Error('Non authentifié');

  const { place, cuisine } = restoData;
  const lat = place.geometry.location.lat();
  const lng = place.geometry.location.lng();

  const restoRef = await addDoc(collection(db, 'restaurants'), {
    placeId:      place.place_id,
    name:         place.name,
    address:      place.formatted_address ?? '',
    phone:        place.international_phone_number ?? '',
    website:      place.website ?? '',
    googleRating: place.rating ?? null,
    coords:       [lat, lng],
    cuisine:      cuisine ?? null,
    createdBy:    user.uid,
    createdAt:    serverTimestamp(),
    // Champs dénormalisés — initialisés ici, maintenus par CF
    reviewCount:  0,
    dominantNote: null,
    lastReviewAt: serverTimestamp(),
  });

  await addReview(restoRef.id, reviewData);

  return restoRef.id;
}