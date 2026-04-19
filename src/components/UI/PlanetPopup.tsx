import React from 'react';
import { X, Sparkles, AlertCircle, ArrowLeft, EyeOff, Eye } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useMobile } from '../../hooks/useMobile';

export const PlanetPopup: React.FC = () => {
  const isMobile = useMobile();
  // Store Mapping
  const { 
    selectedPlanet, 
    setSelectedPlanet, 
    setIsMagnified, 
    setActiveSector,
    isMagnified,
    isPopupCollapsed,
    setIsPopupCollapsed
  } = useAppStore();

  // Popup State
  const popupState = {
    selectedPlanet,
    isVisible: Boolean(selectedPlanet && isMagnified),
    isCollapsed: isPopupCollapsed,
  };

  // AI Response Actions
  const aiResponseActions = {
    isLoading() {
      return popupState.selectedPlanet?.loading ?? false;
    },
    getAdviceText() {
      return popupState.selectedPlanet?.advice ?? null;
    },
    isRetrograde() {
      return popupState.selectedPlanet?.retrograde ?? false;
    },
    showMovementStatus() {
      return !popupState.selectedPlanet?.isZodiac;
    },
  };

  // Interactions
  const interactions = {
    handleBack() {
      setSelectedPlanet(null);
      setIsMagnified(false);
      setActiveSector(null);
      setIsPopupCollapsed(false);
      window.dispatchEvent(new CustomEvent('resetCamera'));
    },
    toggleCollapse() {
      setIsPopupCollapsed(!popupState.isCollapsed);
    },
  };

  if (!popupState.isVisible) return null;

  // UI Components
  return (
    <div className={`fixed left-1/2 transform -translate-x-1/2 z-50 comic-panel halftone-bg-light comic-border-tear paper-texture overflow-hidden animate-fade-in pointer-events-auto transition-all stepped-transition border-[#000] ${
      isMobile
        ? `top-3 w-[calc(100vw-1rem)] max-w-none ${popupState.isCollapsed ? 'h-[60px]' : 'h-auto max-h-[88vh]'}`
        : `top-6 w-[420px] ${popupState.isCollapsed ? 'h-[72px]' : 'h-auto max-h-[85vh]'}`
    }`}>
      {/* Header */}
      <div className={`bg-comic-violet border-b-[6px] border-black flex justify-between items-center speedlines ${isMobile ? 'p-2.5' : 'p-4'}`}>
        <div className={`flex items-center ${isMobile ? 'gap-1 min-w-0' : 'gap-2'}`}>
          <button
            onClick={interactions.handleBack}
            className={`text-white hover:text-comic-accent transition-colors stepped-transition flex items-center gap-1 bg-black/40 border-[3px] border-white/40 shadow-[4px_4px_0px_#000] ${
              isMobile ? 'mr-1 px-2 py-1' : 'mr-3 px-3 py-1.5'
            }`}
            aria-label="Back"
          >
            <ArrowLeft className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'} stroke-[4px]`} />
            {!isMobile && <span className="font-black text-xs uppercase tracking-tighter">BACK</span>}
          </button>
          <Sparkles className={`${isMobile ? 'w-4 h-4' : 'w-6 h-6'} text-comic-accent animate-pulse shrink-0`} />
          <h2 className={`${isMobile ? 'text-lg' : 'text-4xl'} min-w-0 truncate font-black italic tracking-wider text-white uppercase transform -skew-x-12`} data-text={popupState.selectedPlanet!.name}>
            <span className="glitch-text" data-text={popupState.selectedPlanet!.name}>{popupState.selectedPlanet!.name}</span>
          </h2>
        </div>
        <div className={`flex items-center shrink-0 ${isMobile ? 'gap-1' : 'gap-2'}`}>
          <button
            onClick={interactions.toggleCollapse}
            className="text-white hover:text-[#00FFFF] transition-colors stepped-transition p-1"
            title={popupState.isCollapsed ? "Show" : "Hide"}
          >
            {popupState.isCollapsed
              ? <Eye className={`${isMobile ? 'w-5 h-5' : 'w-7 h-7'} stroke-[4px]`} />
              : <EyeOff className={`${isMobile ? 'w-5 h-5' : 'w-7 h-7'} stroke-[4px]`} />}
          </button>
          <button
            onClick={interactions.handleBack}
            className="text-white hover:text-comic-accent transition-colors stepped-transition ml-1"
          >
            <X className={`${isMobile ? 'w-6 h-6' : 'w-9 h-9'} stroke-[4px]`} />
          </button>
        </div>
      </div>

      {!popupState.isCollapsed && (
        <div className="flex flex-col">
          {/* Status Bar */}
          <div className={`bg-white text-black font-black border-b-[6px] border-black uppercase italic ${isMobile ? 'px-3 py-2 text-[10px] tracking-[0.12em] flex-col items-start gap-1' : 'px-5 py-2.5 text-xs tracking-[0.2em] flex justify-between items-center'}`}>
            <span>SECTOR: {popupState.selectedPlanet!.zodiacSign}</span>
            {aiResponseActions.showMovementStatus() && (
              aiResponseActions.isRetrograde() ? (
                <span className="flex items-center gap-1 text-red-600 chromatic-aberration font-black">
                  <AlertCircle className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'} stroke-[4px]`} /> RETROGRADE
                </span>
              ) : (
                <span className="text-green-600 font-black">DIRECT</span>
              )
            )}
          </div>

          {/* AI Advice Section */}
          <div className={`bg-comic-black overflow-y-auto custom-scrollbar halftone-bg opacity-95 ${isMobile ? 'p-4 min-h-[120px] max-h-[52vh]' : 'p-6 min-h-[150px] max-h-[45vh]'}`}>
            <h3 className={`${isMobile ? 'text-xs mb-3 tracking-[0.18em] pb-1.5' : 'text-sm mb-4 tracking-[0.3em] pb-2'} font-black text-comic-accent uppercase border-b-[6px] border-comic-violet italic glitch-text`} data-text="// QUANTUM ANALYSIS //">
              // QUANTUM ANALYSIS //
            </h3>
            
            {aiResponseActions.isLoading() ? (
              <div className="flex flex-col items-center justify-center py-10 space-y-6">
                <div className={`${isMobile ? 'w-10 h-10' : 'w-12 h-12'} border-[6px] border-comic-accent border-t-transparent rounded-full animate-spin`}></div>
                <p className={`${isMobile ? 'text-sm' : 'text-base'} text-comic-accent font-black uppercase tracking-widest glitch-text italic`} data-text="SYNCING DIMENSIONS...">
                  SYNCING DIMENSIONS...
                </p>
              </div>
            ) : (
              <p className={`${isMobile ? 'text-sm leading-7' : 'text-lg leading-relaxed'} text-white font-black whitespace-pre-wrap italic`}>
                {aiResponseActions.getAdviceText()}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
