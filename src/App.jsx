import React, { useState, useEffect, useCallback } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import Auth from './Auth';
import CompleteProfile from './CompleteProfile';
import OnboardingModal from './components/OnboardingModal';
import { Loader2 } from 'lucide-react';
import MapComponent from './components/MapComponent';
import RestaurantListView from './components/RestaurantListView';
import RestaurantDrawer from './components/RestaurantDrawer';
import FloatingBar from './components/FloatingBar';
import SettingsView from './components/SettingsView';

// Sorti du composant pour éviter les re-calculs et figer le plein écran absolu
const fullscreenFixed = { 
  position: 'absolute', 
  top: 0, 
  left: 0, 
  right: 0,
  bottom: 0,
  width: '100%', 
  height: '100%',
  overflow: 'hidden'
};

// Extrait du composant maître pour éviter de casser le cycle de rendu React
const LoadingScreen = () => (
  <div style={{ ...fullscreenFixed, background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
    <Loader2 className="w-10 h-10 text-spoonz-yellow animate-spin mb-4" />
    <p className="text-sm text-stone-500 font-bold tracking-wide">Chauffe des cuillères...</p>
  </div>
);

export default function App() {
  const [user, setUser]               = useState(null);
  const [profile, setProfile]     = useState(undefined);
  const [loading, setLoading]     = useState(true);
  const [restaurants, setRestaurants] = useState([]);

  const [view, setView] = useState('map');
  const [modal, setModal] = useState(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);

  // Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const snap = await getDoc(doc(db, 'utilisateurs', currentUser.uid));
          setProfile(snap.exists() ? snap.data() : null);
        } catch (e) {
          console.error('Erreur lecture profil :', e);
          setProfile(null);
        }
      } else {
        setProfile(undefined);
      }
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Restaurants
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'restaurants'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q,
      snap => setRestaurants(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
      err  => console.error('Firestore :', err)
    );
    return () => unsub();
  }, [user]);

  const handleProfileUpdate = useCallback((updatedProfile) => {
    setProfile(updatedProfile);
  }, []);

  const handleLogout = async () => {
    try { await signOut(auth); setProfile(undefined); }
    catch (e) { console.error('Erreur déconnexion :', e); }
  };

  if (loading)               return <LoadingScreen />;
  if (!user)                 return <div style={fullscreenFixed}><Auth /></div>;
  if (profile === null)      return <div style={fullscreenFixed}><CompleteProfile onComplete={(p) => setProfile(p)} /></div>;
  if (profile === undefined) return <LoadingScreen />;

  const showFloatingBar = view === 'map' || view === 'list';

  return (
    // Remplacement du fragment <> par un conteneur physique absolu pour forcer iOS
    <div style={fullscreenFixed}>
      
      {/* ── Vue MAP ── */}
      <div style={{
        ...fullscreenFixed,
        visibility: (view === 'map' || view === 'list') ? 'visible' : 'hidden',
        pointerEvents: (view === 'map' || view === 'list') ? 'auto' : 'none',
      }}>
        <MapComponent
          restaurants={restaurants}
          view={view}
          modal={modal}
          onModalChange={setModal}
          onOpenSettings={() => setView('settings')}
          onOpenDetail={setSelectedRestaurant}
        />
      </div>

      {/* ── Vue LISTE ── */}
      {view === 'list' && (
        <div style={{
          ...fullscreenFixed,
          background: 'var(--bg, #fafaf9)',
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 70px)',
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 80px)', // Ajout d'un dégagement pour la FloatingBar
          overflowY: 'auto',
          overflowX: 'visible',
          zIndex: 10,
        }}>
          <RestaurantListView
            restaurants={restaurants}
            onOpenDetail={setSelectedRestaurant}
          />
        </div>
      )}

      {/* ── Vue SETTINGS ── */}
      {view === 'settings' && (
        <SettingsView
          profile={profile}
          restaurants={restaurants}
          onBack={() => setView('map')}
          onLogout={handleLogout}
          onProfileUpdate={handleProfileUpdate}
        />
      )}

      {/* ── FloatingBar ── */}
      {showFloatingBar && (
        <FloatingBar
          restaurants={restaurants}
          view={view}
          onViewChange={setView}
          onOpenSettings={() => setView('settings')}
          onRestaurantFound={(existing) => setModal({ mode: 'add_note', restaurant: existing })}
          onNewPlace={(place) => setModal({ mode: 'new_resto', place })}
        />
      )}

      {/* ── RestaurantDrawer ── */}
      <RestaurantDrawer
        restaurant={selectedRestaurant}
        onClose={() => setSelectedRestaurant(null)}
      />

      <OnboardingModal />
    </div>
  );
}