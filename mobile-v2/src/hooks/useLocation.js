import { useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { tripAPI } from '../services/api';

const SEND_INTERVAL = 15000; // 15s

export const useLocation = (enabled = false) => {
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const watchRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!enabled) { cleanup(); return; }

    let mounted = true;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        if (mounted) setErrorMsg('Permission de localisation refusée');
        return;
      }

      // Position initiale
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (mounted) setLocation(pos.coords);

      // Watch continu
      watchRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 10, timeInterval: 5000 },
        (loc) => { if (mounted) setLocation(loc.coords); }
      );

      // Envoi serveur toutes les 15s
      intervalRef.current = setInterval(async () => {
        try {
          const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          await tripAPI.updateLocation({ latitude: p.coords.latitude, longitude: p.coords.longitude });
        } catch (e) {
          console.warn('Location send failed:', e.message);
        }
      }, SEND_INTERVAL);
    })();

    return () => { mounted = false; cleanup(); };
  }, [enabled]);

  const cleanup = () => {
    watchRef.current?.remove();
    watchRef.current = null;
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
  };

  return { location, errorMsg };
};
