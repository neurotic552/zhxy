import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { DivinationMenu } from '../components/Divination/DivinationMenu';
import { LifePathScene } from '../components/Divination/LifePathScene';
import { LiuyaoScene } from '../components/Divination/LiuyaoScene';
import { TarotScene } from '../components/Divination/TarotScene';
import divinationBackground from '../assets/divination-mobile-bg.jpg';
import { useDivinationController } from '../features/divination/useDivinationController';

const DIVINATION_BACKGROUND_STYLE = {
  backgroundImage: `url(${divinationBackground})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
} as const;

export const Divination: React.FC = () => {
  const {
    isMobile,
    isTransitioning,
    step,
    query,
    birthDate,
    sunZodiac,
    userZodiac,
    divinationResult,
    isDivining,
    tarotStage,
    tarotSpread,
    liuyaoStage,
    liuyaoCasts,
    previewCoinValues,
    isCoinAnimating,
    liuyaoChart,
    lifePage,
    lifeNarrativeText,
    lifeTimelineStatus,
    lifeTimelineEntries,
    lifeSelectedStageIndex,
    lifeTimelineSupplemented,
    currentAge,
    actions,
  } = useDivinationController();

  if (isTransitioning) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-comic-black">
        <h1 className="animate-pulse font-bangers text-6xl italic text-white chromatic-aberration">
          SYNCING DIMENSIONS...
        </h1>
      </div>
    );
  }

  return (
    <div className={`relative flex h-screen w-screen flex-col overflow-hidden text-white ${isMobile ? 'p-3 pt-4' : 'p-6'}`}>
      <div className="absolute inset-0" style={DIVINATION_BACKGROUND_STYLE} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_14%_40%,rgba(255,255,255,0.58),rgba(255,255,255,0.08)_16%,rgba(12,12,18,0.34)_34%,rgba(6,6,10,0.78)_76%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(98,214,255,0.26)_0%,rgba(255,255,255,0.08)_18%,rgba(8,6,16,0.22)_42%,rgba(7,6,12,0.62)_100%)]" />
      <div className="absolute inset-0 halftone-bg opacity-25 mix-blend-screen" />
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(180deg,rgba(0,0,0,0.22)_0%,rgba(0,0,0,0.12)_26%,rgba(0,0,0,0.56)_100%)]" />

      <div className={`relative z-10 flex items-center justify-between ${isMobile ? 'mb-3' : 'mb-8'}`}>
        <button
          onClick={actions.handleBack}
          className={`group flex items-center gap-2 border-[3px] border-black bg-black/55 text-white shadow-[5px_5px_0px_#000] transition-colors stepped-transition hover:text-comic-accent ${
            isMobile ? 'px-2.5 py-1.5' : 'px-3 py-2'
          }`}
        >
          <ArrowLeft className={`${isMobile ? 'h-5 w-5' : 'h-6 w-6'} transition-transform group-hover:-translate-x-1`} />
          <span className={`font-black uppercase tracking-widest ${isMobile ? 'text-xs' : 'text-sm'}`}>BACK</span>
        </button>
      </div>

      <div
        className={`relative z-10 flex min-h-0 flex-1 flex-col items-center ${
          step === 'life'
            ? isMobile
              ? 'justify-start overflow-y-auto pb-4'
              : 'justify-start overflow-hidden pb-6'
            : isMobile
              ? 'justify-start overflow-y-auto pb-4'
              : 'justify-center'
        }`}
      >
        {step === 'menu' && (
          <DivinationMenu
            isMobile={isMobile}
            query={query}
            onQueryChange={actions.handleQueryChange}
            onLifePath={actions.handleLifePath}
            onTarot={actions.handleTarot}
            onLiuYao={actions.handleLiuYao}
          />
        )}

        {step === 'life' && (
          <LifePathScene
            isMobile={isMobile}
            isDivining={isDivining}
            lifePage={lifePage}
            lifeNarrativeText={lifeNarrativeText}
            lifeTimelineEntries={lifeTimelineEntries}
            lifeTimelineStatus={lifeTimelineStatus}
            lifeSelectedStageIndex={lifeSelectedStageIndex}
            currentAge={currentAge}
            lifeTimelineSupplemented={lifeTimelineSupplemented}
            onLifePageChange={actions.handleLifePageChange}
            onLifeAgeChange={actions.handleLifeAgeChange}
          />
        )}

        {step === 'tarot' && (
          <TarotScene
            isMobile={isMobile}
            tarotStage={tarotStage}
            tarotSpread={tarotSpread}
            query={query}
            divinationResult={divinationResult}
            onTarotReveal={actions.handleTarotReveal}
            onTarotRead={actions.handleTarotRead}
          />
        )}

        {step === 'liuyao' && (
          <LiuyaoScene
            isMobile={isMobile}
            liuyaoStage={liuyaoStage}
            liuyaoCasts={liuyaoCasts}
            previewCoinValues={previewCoinValues}
            isCoinAnimating={isCoinAnimating}
            liuyaoChart={liuyaoChart}
            query={query}
            divinationResult={divinationResult}
            onLiuYaoToss={actions.handleLiuYaoToss}
            onLiuYaoRead={actions.handleLiuYaoRead}
          />
        )}
      </div>

      {step === 'menu' && !isMobile && (
        <div className="relative z-10 mt-8 flex w-fit gap-4 border-[3px] border-black bg-black/45 px-4 py-2 font-mono text-xs text-white/70 shadow-[5px_5px_0px_#000]">
          <span>// BIRTH: {birthDate || 'N/A'}</span>
          <span>// SUN: {sunZodiac || 'N/A'}</span>
          <span>// RISING: {userZodiac || 'N/A'}</span>
          <span className="animate-pulse text-comic-accent">// SYSTEM READY</span>
        </div>
      )}
    </div>
  );
};
