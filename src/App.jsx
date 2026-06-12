import React, { useState, useEffect, useCallback } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import Auth from './Auth';
import CompleteProfile from './CompleteProfile';
import OnboardingModal from './components/OnboardingModal';
import { Loader2 } from 'lucide-react';
import MapComponent from './components/MapComponent';
import RestaurantListView from './components/RestaurantListView';
import RestaurantDrawer from './components/RestaurantDrawer';
import FloatingBar from './components/FloatingBar';
import SettingsView from './components/SettingsView';
import GroupsView from './components/GroupsView';
import ListesView from './components/ListesView';
import { useRestaurants } from './hooks/useRestaurants';
import { useGroups } from './hooks/useGroups';
import { SessionVoteButton } from './components/SessionVote';

const fullscreenFixed = {
  position: 'absolute',
  top: 0, left: 0, right: 0, bottom: 0,
  width: '100%', height: '100%',
  overflow: 'hidden',
};

const LoadingScreen = () => (
  <div style={{ ...fullscreenFixed, background: 'var(--bg)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
    <Loader2 className="w-10 h-10 text-spoonz-yellow animate-spin mb-4" />
    <p className="text-sm text-stone-500 font-bold tracking-wide">Chauffe des cuillères...</p>
  </div>
);

export default function App() {
  const [user, setUser]       = useState(null);
  const [profile, setProfile] = useState(undefined);
  const [authLoading, setAuthLoading] = useState(true);

  const [view, setView]                       = useState('map');
  const [modal, setModal]                     = useState(null);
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
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Restaurants & groupes
  const { restaurants } = useRestaurants(user);
  const { groupes }     = useGroups(user);

  const handleProfileUpdate = useCallback((updatedProfile) => {
    setProfile(updatedProfile);
  }, []);

  const handleLogout = async () => {
    try { await signOut(auth); setProfile(undefined); }
    catch (e) { console.error('Erreur déconnexion :', e); }
  };

  if (authLoading)           return <LoadingScreen />;
  if (!user)                 return <div style={fullscreenFixed}><Auth /></div>;
  if (profile === null)      return <div style={fullscreenFixed}><CompleteProfile onComplete={(p) => setProfile(p)} /></div>;
  if (profile === undefined) return <LoadingScreen />;

  const showFloatingBar = view === 'map' || view === 'list';

  return (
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
          paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 80px)',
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
          onOpenGroups={() => setView('groups')}
          onOpenListes={() => setView('listes')}
        />
      )}

      {/* ── Vue GROUPES ── */}
      {view === 'groups' && (
        <GroupsView
          user={user}
          restaurants={restaurants}
          onBack={() => setView('settings')}
        />
      )}

      {/* ── Vue LISTES ── */}
      {view === 'listes' && (
        <ListesView
          user={user}
          groupes={groupes}
          restaurants={restaurants}
          onBack={() => setView('settings')}
          onOpenRestaurant={setSelectedRestaurant}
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

      {/* ── SessionVoteButton ── */}
      {showFloatingBar && (
        <SessionVoteButton
          restaurants={restaurants}
          visible={true}
        />
      )}

      {/* ── RestaurantDrawer ── */}
      <RestaurantDrawer
        restaurant={selectedRestaurant}
        onClose={() => setSelectedRestaurant(null)}
        onAddNote={(r) => setModal({ mode: 'add_note', restaurant: r })}
      />

      <OnboardingModal />
    </div>
  );
}