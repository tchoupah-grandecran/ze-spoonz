import React, { useState, useEffect } from 'react';
import { MapPin, Utensils, PlusCircle, ChevronRight, X } from 'lucide-react';

export default function OnboardingModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    // On vérifie si l'utilisateur a déjà vu l'onboarding
    const hasSeenOnboarding = localStorage.getItem('ze_spoonz_onboarding_seen');
    if (!hasSeenOnboarding) {
      setIsOpen(true);
    }
  }, []);

  const handleClose = () => {
    localStorage.setItem('ze_spoonz_onboarding_seen', 'true');
    setIsOpen(false);
  };

  const slides = [
    {
      icon: <Utensils className="w-12 h-12 text-spoonz-yellow" />,
      title: "Bienvenue sur Ze Spoonz !",
      description: "Le guide ultime des restos testés, validés (ou recalés) par la bande. Plus jamais de panne d'inspiration devant un frigo vide."
    },
    {
      icon: <MapPin className="w-12 h-12 text-spoonz-red" />,
      title: "La carte des pépites",
      description: "Explore la carte interactive pour dénicher les spots secrets autour de toi. Filtre selon l'humeur du jour : gros burger ou table posée."
    },
    {
      icon: (
        <div className="flex gap-2 text-3xl font-black select-none">
          <span className="text-spoonz-yellow">🥄</span>
          <span className="text-spoonz-red">❌</span>
        </div>
      ),
      title: "Le verdict de la bande",
      description: "Ici, pas de chichis ni de faux avis. Soit le resto vaut la Cuillère d'Or, soit il prend une Cuillère Cassée. Cash et sans filtre."
    },
    {
      icon: <PlusCircle className="w-12 h-12 text-spoonz-yellow" />,
      title: "Ajoute ton QG",
      description: "Tu as testé une tuerie locale hier soir ? Ajoute l'adresse, pose ton verdict et partage le plan avec tout le monde instantanément."
    }
  ];

  if (!isOpen) return null;

return (
  <div style={{
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',   
    height: '100dvh', 
    zIndex: 50,
    background: 'rgba(28,25,23,0.4)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  }}>
    
    <div className="w-full max-w-sm bg-white/95 glass-panel border border-white rounded-3xl p-6 shadow-2xl relative flex flex-col items-center text-center">
        <button 
          onClick={handleClose}
          className="absolute top-4 right-4 p-1 text-stone-400 hover:text-stone-700 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Zone Icône Animée ou Dynamique */}
        <div className="w-24 h-24 bg-stone-50 rounded-2xl flex items-center justify-center shadow-inner mb-6 border border-stone-100">
          {slides[currentSlide].icon}
        </div>

        {/* Titre & Description */}
        <h2 className="text-2xl font-black text-stone-900 mb-3 transition-all duration-300">
          {slides[currentSlide].title}
        </h2>
        <p className="text-stone-600 text-sm font-medium leading-relaxed min-h-[70px] px-2">
          {slides[currentSlide].description}
        </p>

        {/* Indicateurs de progression (Dots) */}
        <div className="flex gap-2 my-6">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                index === currentSlide ? 'w-6 bg-spoonz-yellow' : 'w-2 bg-stone-200 hover:bg-stone-300'
              }`}
            />
          ))}
        </div>

        {/* Bouton d'action */}
        <button
          onClick={() => {
            if (currentSlide < slides.length - 1) {
              setCurrentSlide(currentSlide + 1);
            } else {
              handleClose();
            }
          }}
          className="w-full py-3.5 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-2xl shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
        >
          {currentSlide === slides.length - 1 ? (
            "C'est parti ! 🚀"
          ) : (
            <>
              Suivant
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </button>

      </div>
    </div>
  );
}