import React from 'react';
import { Sparkles } from 'lucide-react';
import { TarotFlipCard } from './TarotFlipCard';
import { TarotIllustrationCard } from './TarotIllustrationCard';
import { NeonButton } from '../UI/NeonButton';
import type { TarotRevealCard, TarotStage } from '../../features/divination/types';

export const TarotScene: React.FC<{
  isMobile: boolean;
  tarotStage: TarotStage;
  tarotSpread: TarotRevealCard[];
  query: string;
  divinationResult: string | null;
  onTarotReveal: (cardId: string) => void;
  onTarotRead: () => void | Promise<void>;
}> = ({
  isMobile,
  tarotStage,
  tarotSpread,
  query,
  divinationResult,
  onTarotReveal,
  onTarotRead,
}) => {
  return (
    <div className="w-full max-w-6xl flex flex-col items-center">
      {(tarotStage === 'selecting' || tarotStage === 'revealed') && (
        <div className={`w-full comic-panel border-4 border-white bg-black/80 shadow-[16px_16px_0px_rgba(0,0,0,0.62)] ${isMobile ? 'px-4 py-5' : 'px-6 py-8'}`}>
          <div className="text-center">
            <div className={`inline-flex items-center border-[3px] border-black bg-comic-violet font-black italic uppercase shadow-[6px_6px_0px_#000] ${isMobile ? 'gap-2 px-3 py-1.5 text-[9px] tracking-[0.12em]' : 'gap-3 px-4 py-2 text-[11px] tracking-[0.18em]'}`}>
              <Sparkles className={isMobile ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
              Spider-Verse Tarot Spread
            </div>
            <h2 className={`${isMobile ? 'mt-4 text-2xl leading-tight' : 'mt-5 text-3xl'} font-black italic uppercase text-white`}>依次翻开三张牌</h2>
            <p className={`${isMobile ? 'mt-2 text-xs' : 'mt-3 text-sm'} font-bold text-white/74`}>
              先完成牌阵揭示，再进入解析。每张牌只可翻开一次。
            </p>
          </div>

          <div className={`flex flex-wrap items-center justify-center ${isMobile ? 'mt-5 gap-3' : 'mt-8 gap-5'}`}>
            {tarotSpread.map((card, index) => (
              <TarotFlipCard
                key={card.id}
                cardName={card.name}
                orientation={card.orientation}
                revealed={card.revealed}
                locked={card.revealed}
                onClick={() => onTarotReveal(card.id)}
                index={index}
              />
            ))}
          </div>

          {tarotStage === 'revealed' && (
            <div className={`${isMobile ? 'mt-5' : 'mt-8'} flex justify-center`}>
              <NeonButton
                onClick={onTarotRead}
                className={`${isMobile ? 'px-6 py-3 text-lg' : 'px-10 py-4 text-2xl'} shadow-[10px_10px_0px_#000] italic font-black`}
              >
                查看解析
              </NeonButton>
            </div>
          )}
        </div>
      )}

      {tarotStage === 'reading' && (
        <div className={`flex flex-col items-center ${isMobile ? 'gap-6' : 'gap-12'}`}>
          <div className="relative">
            <div className={`${isMobile ? 'w-32 h-32' : 'w-48 h-48'} rounded-full bg-gradient-to-t from-comic-violet to-comic-accent animate-pulse blur-xl opacity-50 absolute inset-0`} />
            <div className={`${isMobile ? 'w-32 h-32' : 'w-48 h-48'} rounded-full border-4 border-white relative flex items-center justify-center overflow-hidden`}>
              <div className="absolute inset-0 halftone-bg opacity-30" />
              <Sparkles className={`${isMobile ? 'w-12 h-12' : 'w-20 h-20'} text-white animate-bounce`} />
            </div>
          </div>
          <p className={`${isMobile ? 'text-base text-center' : 'text-xl'} font-black italic glitch-text`} data-text="正在解析已揭示牌阵...">正在解析已揭示牌阵...</p>
        </div>
      )}

      {tarotStage === 'result' && (
        <div className={`relative z-10 comic-panel bg-black/90 border-4 border-white overflow-hidden w-full shadow-[16px_16px_0px_rgba(0,0,0,0.62)] ${isMobile ? 'max-h-[82vh]' : 'max-h-[80vh]'}`}>
          <div className={`shrink-0 border-b-4 border-comic-violet ${isMobile ? 'px-4 pb-3 pt-4' : 'px-8 pb-4 pt-8'}`}>
            <h2 className={`${isMobile ? 'text-xl leading-tight' : 'text-3xl'} font-black italic uppercase text-comic-violet`}>// 塔罗占卜结论 //</h2>
            <p className="text-xs text-gray-500 mt-2 font-mono">TARGET: {query}</p>
          </div>
          <div className={`overflow-y-auto custom-scrollbar ${isMobile ? 'max-h-[calc(82vh-8.5rem)] px-4 py-4 pr-3' : 'max-h-[calc(80vh-13rem)] px-8 py-6 pr-5'}`}>
            {tarotSpread.length > 0 && (
              <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                {tarotSpread.map((card, index) => (
                  <div key={card.id}>
                    <TarotIllustrationCard card={card.name} index={index} />
                    <div className="mt-2 text-center text-[11px] font-black uppercase tracking-[0.14em] text-white/72">
                      {card.orientation}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className={`${isMobile ? 'text-sm leading-7' : 'text-lg leading-relaxed'} whitespace-pre-wrap font-bold`}>
              {divinationResult}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
