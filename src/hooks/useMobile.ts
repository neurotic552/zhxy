import { useEffect, useState } from 'react';

const MOBILE_BREAKPOINT = 768;
const MOBILE_UA_PATTERN = /android|iphone|ipod|windows phone|mobile/i;

const detectMobile = () => {
  if (typeof window === 'undefined') return false;

  const byViewport = window.innerWidth < MOBILE_BREAKPOINT;
  const byUserAgent = MOBILE_UA_PATTERN.test(window.navigator.userAgent);
  return byViewport || byUserAgent;
};

export const useMobile = () => {
  const [isMobile, setIsMobile] = useState(detectMobile);

  useEffect(() => {
    const updateMobileState = () => {
      setIsMobile(detectMobile());
    };

    updateMobileState();
    window.addEventListener('resize', updateMobileState);

    return () => {
      window.removeEventListener('resize', updateMobileState);
    };
  }, []);

  return isMobile;
};
