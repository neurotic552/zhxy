import React from 'react';
import { NeonButton } from '../UI/NeonButton';
import { LifeTimelinePanel } from './LifeTimelinePanel';
import { LIFE_BASE_PLACEHOLDER } from '../../features/divination/lifePath';
import type { LifePage, LifeTimelineEntry, LifeTimelineStatus } from '../../features/divination/types';

export const LifePathScene: React.FC<{
  isMobile: boolean;
  isDivining: boolean;
  lifePage: LifePage;
  lifeNarrativeText: string;
  lifeTimelineEntries: LifeTimelineEntry[];
  lifeTimelineStatus: LifeTimelineStatus;
  lifeSelectedStageIndex: number;
  currentAge: number;
  lifeTimelineSupplemented: boolean;
  onLifePageChange: (page: LifePage) => void;
  onLifeAgeChange: (index: number) => void;
}> = ({
  isMobile,
  isDivining,
  lifePage,
  lifeNarrativeText,
  lifeTimelineEntries,
  lifeTimelineStatus,
  lifeSelectedStageIndex,
  currentAge,
  lifeTimelineSupplemented,
  onLifePageChange,
  onLifeAgeChange,
}) => {
  return (
    <div className={`relative z-10 w-full max-w-[72rem] animate-fade-in ${isMobile ? 'pb-4' : ''}`}>
      <div className={`mb-4 flex items-center justify-between border-[4px] border-white bg-black/75 p-2 shadow-[8px_8px_0px_rgba(0,0,0,0.62)] ${isMobile ? 'gap-2' : 'gap-4'}`}>
        <button
          onClick={() => onLifePageChange('narrative')}
          className={`${lifePage === 'narrative' ? 'bg-comic-accent text-black border-black shadow-[4px_4px_0px_#000]' : 'bg-black/40 text-white border-white/20'} border-[3px] font-black italic uppercase ${isMobile ? 'px-3 py-2 text-xs tracking-[0.12em]' : 'px-4 py-2 text-sm tracking-[0.16em]'}`}
        >
          人生底色
        </button>
        <button
          onClick={() => onLifePageChange('timeline')}
          className={`${lifePage === 'timeline' ? 'bg-comic-accent text-black border-black shadow-[4px_4px_0px_#000]' : 'bg-black/40 text-white border-white/20'} border-[3px] font-black italic uppercase ${isMobile ? 'px-3 py-2 text-xs tracking-[0.12em]' : 'px-4 py-2 text-sm tracking-[0.16em]'}`}
        >
          人生时间轴
        </button>
      </div>

      {lifePage === 'narrative' ? (
        <div className="relative overflow-hidden comic-panel border-4 border-white bg-black/90 shadow-[16px_16px_0px_rgba(0,0,0,0.62)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_16%_18%,rgba(255,93,162,0.18),transparent_28%),radial-gradient(circle_at_84%_16%,rgba(98,214,255,0.18),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(0,0,0,0.62))]" />
          <div className="absolute inset-0 halftone-bg opacity-20 mix-blend-screen" />
          <div className={`relative z-10 flex h-full flex-col ${isMobile ? 'min-h-[320px] max-h-[62vh]' : 'min-h-[420px] max-h-[70vh]'}`}>
            <div className={`shrink-0 border-b-4 border-comic-accent ${isMobile ? 'px-4 pb-2 pt-4' : 'px-8 pb-3 pt-6'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className={`${isMobile ? 'text-2xl leading-tight' : 'text-3xl'} font-black italic uppercase text-comic-accent`}>// 人生底色解读 //</h2>
                  <p className={`${isMobile ? 'mt-1 text-[10px]' : 'mt-2 text-xs'} text-gray-500 font-mono`}>DIMENSION: LIFE_PATH_QUANTUM_v2.0</p>
                </div>
                <div className={`border-[3px] border-black bg-comic-accent font-black italic uppercase text-black shadow-[5px_5px_0px_#000] ${isMobile ? 'px-2 py-1 text-[10px] tracking-[0.1em]' : 'px-3 py-1 text-[11px] tracking-[0.16em]'}`}>
                  {isDivining ? 'STREAMING' : 'LIVE'}
                </div>
              </div>
            </div>
            <div className={`min-h-0 flex-1 overflow-y-auto custom-scrollbar ${isMobile ? 'px-4 py-4 pr-3' : 'px-8 py-6 pr-5'}`}>
              <div className={`${isMobile ? 'text-base leading-7' : 'text-lg leading-relaxed'} whitespace-pre-wrap font-bold`}>
                {lifeNarrativeText || LIFE_BASE_PLACEHOLDER}
              </div>
            </div>
            <div className={`shrink-0 border-t-4 border-white/10 ${isMobile ? 'px-4 py-3' : 'px-8 py-4'} flex justify-end`}>
              <NeonButton
                onClick={() => onLifePageChange('timeline')}
                className={`${isMobile ? 'px-5 py-2.5 text-base' : 'px-8 py-3 text-lg'} shadow-[8px_8px_0px_#000] italic font-black`}
              >
                查看人生时间轴
              </NeonButton>
            </div>
          </div>
        </div>
      ) : (
        <LifeTimelinePanel
          entries={lifeTimelineEntries}
          status={lifeTimelineStatus}
          selectedIndex={lifeSelectedStageIndex}
          currentAge={currentAge}
          onIndexChange={onLifeAgeChange}
          showSupplementBadge={lifeTimelineSupplemented}
        />
      )}
    </div>
  );
};
