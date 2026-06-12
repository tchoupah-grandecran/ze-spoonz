import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from 'firebase/storage';
import { getDatabase } from 'firebase/database';


// Remplace cet objet par tes propres clés récupérées sur ta console Firebase
const firebaseConfig = {
  apiKey: "AIzaSyD5OwMCewSh1gVtkOoSw26kuTL-yCunW_k",
  authDomain: "zespoonz.firebaseapp.com",
  projectId: "zespoonz",
  storageBucket: "zespoonz.firebasestorage.app",
  messagingSenderId: "529814337349",
  appId: "1:529814337349:web:2243c22f9c7c0af12a302c"
};

// Initialisation de Firebase
const app = initializeApp(firebaseConfig);

// Export des services dont on va avoir besoin
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
export const storage = getStorage(app);
export const rtdb = getDatabase(app);

// Petits helpers d'authentification bien pratiques
export { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut };