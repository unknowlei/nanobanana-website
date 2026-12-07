import { useState, useEffect } from 'react';

export const useGifshot = () => {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (window.gifshot) {
      setLoaded(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/gifshot/0.3.2/gifshot.min.js';
    script.onload = () => setLoaded(true);
    document.body.appendChild(script);
  }, []);

  return loaded;
};
