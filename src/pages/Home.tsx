import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { detectTransitEvents } from '../api/astrology';
import { StarOrbit } from '../components/StarOrbit';
import { FloatingInputWindow } from '../components/UI/FloatingInputWindow';
import { NeonButton } from '../components/UI/NeonButton';
import { PlanetPopup } from '../components/UI/PlanetPopup';
import { TimelineSlider } from '../components/UI/TimelineSlider';
import { useMobile } from '../hooks/useMobile';

const MOBILE_TOUCH_HINT_KEY = 'zonghengxingyu-mobile-touch-hint-dismissed';

export const Home: React.FC = () => {
  const isMobile = useMobile();
  // Store Mapping
  const birthDate = useAppStore((state) => state.birthDate);
  const sunZodiac = useAppStore((state) => state.sunZodiac);
  const natalPlanets = useAppStore((state) => state.natalPlanets);
  const currentPlanets = useAppStore((state) => state.currentPlanets);
  const isTimelineOpen = useAppStore((state) => state.isTimelineOpen);
  const displayNatalPlanets = natalPlanets.length > 0 ? natalPlanets : currentPlanets;
  const hasUserIdentity = Boolean(birthDate && sunZodiac && natalPlanets.length > 0);
  const transitEvents = useMemo(
    () => (hasUserIdentity ? detectTransitEvents(currentPlanets, displayNatalPlanets) : []),
    [currentPlanets, displayNatalPlanets, hasUserIdentity]
  );
  const [showTouchHint, setShowTouchHint] = useState(false);
  const [isTouchHintFading, setIsTouchHintFading] = useState(false);

  const navigate = useNavigate();

  // Page Effects
  useEffect(() => {
    if (!isMobile || typeof window === 'undefined') return;
    if (window.localStorage.getItem(MOBILE_TOUCH_HINT_KEY) === '1') return;

    setShowTouchHint(true);
    setIsTouchHintFading(false);

    const fadeTimer = window.setTimeout(() => {
      setIsTouchHintFading(true);
    }, 2400);
    const hideTimer = window.setTimeout(() => {
      setShowTouchHint(false);
      window.localStorage.setItem(MOBILE_TOUCH_HINT_KEY, '1');
    }, 3000);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [isMobile]);

  // UI Composition
  const uiComposition = {
    handleEnterYijing() {
      navigate('/divination');
    },
  };

  // Page Layout
  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* Scene Composition */}
      {/* 3D Scene Background */}
      <StarOrbit />

      {/* Scene Composition */}
      {/* Planet Popup Overlay */}
      <PlanetPopup />

      {showTouchHint && (
        <div
          className={`pointer-events-none fixed inset-x-4 top-1/2 z-[120] -translate-y-1/2 border-[4px] border-white/25 bg-black/65 px-4 py-4 text-center backdrop-blur-sm transition-opacity duration-500 ${
            isTouchHintFading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="text-sm font-black italic tracking-[0.16em] text-white">双指旋转 / 单指点击</div>
          <div className="mt-2 text-[10px] font-black uppercase tracking-[0.18em] text-white/70">
            移动端演示模式已启用
          </div>
        </div>
      )}

      {/* UI Composition */}
      {/* Top-Left Section: Input Window - Completely Independent */}
      <div className={isMobile ? 'fixed top-2 left-2 right-2 z-30' : 'fixed top-6 left-6 z-30'}>
        <FloatingInputWindow />
      </div>

      {/* UI Composition */}
      {/* Top-Right Section: Timeline Slider - Completely Independent */}
      <div className={isMobile ? 'fixed bottom-2 left-2 right-2 z-[100]' : 'fixed top-6 right-6 z-[100]'}>
        <TimelineSlider events={transitEvents} />
      </div>

      {/* UI Composition */}
      {/* Navigation and Main Buttons */}
      <div className={`fixed z-10 flex flex-col gap-6 items-start pointer-events-none ${isMobile ? 'left-2 bottom-20' : 'bottom-6 left-6'}`}>
        <div className="bg-black/40 backdrop-blur-md p-1 border-[4px] border-black/20 comic-border-tear max-w-[260px]">
          <p className={`text-gray-400 max-w-xs font-black italic uppercase tracking-tighter leading-tight ${isMobile ? 'p-3 text-[8px]' : 'p-4 text-[10px]'}`}>
            DISCLAIMER: STARVERSE PREDICTIONS ARE BASED ON NASA EPHEMERIS DATA & QUANTUM PROBABILITY. DIMENSIONAL RESULTS MAY VARY. 
          </p>
        </div>
      </div>

      <div
        className={`fixed z-20 flex flex-col gap-6 items-end ${
          isMobile
            ? `${isTimelineOpen ? 'bottom-[17.5rem]' : 'bottom-3'} right-3`
            : 'bottom-6 right-6'
        }`}
      >
        <div className="group relative">
          <div className="absolute -inset-2 bg-gradient-to-r from-comic-accent to-comic-violet opacity-50 blur-xl group-hover:opacity-100 transition-opacity duration-500"></div>
          <NeonButton 
            onClick={uiComposition.handleEnterYijing}
            className={isMobile
              ? 'text-lg px-5 py-3 shadow-[8px_8px_0px_#000] border-[6px] italic font-black'
              : 'text-4xl px-12 py-6 shadow-[12px_12px_0px_#000] border-[8px] italic font-black'}
          >
            DIVINE
          </NeonButton>
        </div>
      </div>
    </div>
  );
};
