import { useEffect, useState } from 'react';

export function useGoogleMaps() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.google?.maps?.places) {
      setReady(true);
      return;
    }

    // Évite le double chargement si le script est déjà dans le DOM
    if (document.querySelector('script[data-maps-loaded]')) return;

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_PLACES_API_KEY}&libraries=places&v=weekly&loading=async`;
    script.async = true;
    script.dataset.mapsLoaded = 'true';
    script.onload = () => setReady(true);
    document.head.appendChild(script);
  }, []);

  return ready;
}