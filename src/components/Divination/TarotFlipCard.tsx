import React from 'react';
import { TarotCardArt } from './TarotCardArt';
import { useMobile } from '../../hooks/useMobile';

type TarotOrientation = '正位' | '逆位';

interface TarotFlipCardProps {
  cardName: string;
  orientation: TarotOrientation;
  revealed: boolean;
  locked?: boolean;
  onClick?: () => void;
  index: number;
}

const FRONT_ACCENTS = [
  {
    border: 'border-[#FFD166]',
    glow: 'hover:shadow-[0_0_34px_rgba(255,209,102,0.42),0_0_18px_rgba(126,80,255,0.28)]',
    badge: 'bg-[#FFD166] text-black',
    halo: 'from-[#FFD166]/30 via-[#FF7A00]/12 to-transparent',
  },
  {
    border: 'border-[#62D6FF]',
    glow: 'hover:shadow-[0_0_34px_rgba(98,214,255,0.4),0_0_18px_rgba(126,80,255,0.32)]',
    badge: 'bg-[#62D6FF] text-black',
    halo: 'from-[#62D6FF]/30 via-[#7E50FF]/14 to-transparent',
  },
  {
    border: 'border-[#FF5DA2]',
    glow: 'hover:shadow-[0_0_34px_rgba(255,93,162,0.38),0_0_18px_rgba(98,214,255,0.24)]',
    badge: 'bg-[#FF5DA2] text-white',
    halo: 'from-[#FF5DA2]/30 via-[#FFD166]/12 to-transparent',
  },
];

export const TarotFlipCard: React.FC<TarotFlipCardProps> = ({
  cardName,
  orientation,
  revealed,
  locked = false,
  onClick,
  index,
}) => {
  const isMobile = useMobile();
  const accent = FRONT_ACCENTS[index % FRONT_ACCENTS.length];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={locked}
      className={`group relative bg-transparent text-left transition-all duration-300 ${
        isMobile ? 'h-[16rem] w-[9.5rem]' : 'h-[21rem] w-[13rem]'
      } ${
        locked ? 'cursor-default opacity-100' : 'cursor-pointer hover:scale-[1.02]'
      }`}
      style={{ perspective: '1400px' }}
    >
      <div
        className="relative h-full w-full transition-transform duration-500"
        style={{
          transformStyle: 'preserve-3d',
          transform: revealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        <div
          className="absolute inset-0"
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
        >
          <div className="relative flex h-full w-full flex-col overflow-hidden comic-panel border-[5px] border-black bg-[linear-gradient(160deg,rgba(8,8,14,0.98),rgba(40,20,70,0.96))] shadow-[12px_12px_0px_rgba(0,0,0,0.75)]">
            <div className="absolute inset-0 halftone-bg opacity-25 mix-blend-screen" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_28%,rgba(98,214,255,0.18),transparent_26%),radial-gradient(circle_at_52%_70%,rgba(255,93,162,0.16),transparent_22%)]" />
            <div className={`${isMobile ? 'absolute inset-3 border-[2px]' : 'absolute inset-4 border-[3px]'} border-white/80`} />
            <div className={`${isMobile ? 'absolute inset-6' : 'absolute inset-8'} border border-dashed border-white/35`} />
            <div className={`${isMobile ? 'h-20 w-20 border-[3px]' : 'h-28 w-28 border-[4px]'} absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45 border-white/85`} />
            <div className={`${isMobile ? 'h-14 w-14 border-[3px]' : 'h-20 w-20 border-[4px]'} absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-white/85`} />
            <div className={`${isMobile ? 'h-28' : 'h-40'} absolute left-1/2 top-1/2 w-[3px] -translate-x-1/2 -translate-y-1/2 bg-white/80`} />
            <div className={`${isMobile ? 'w-28' : 'w-40'} absolute left-1/2 top-1/2 h-[3px] -translate-x-1/2 -translate-y-1/2 bg-white/80`} />
            <div className={`absolute border-[3px] border-black bg-comic-black font-black italic uppercase text-white shadow-[4px_4px_0px_#000] ${isMobile ? 'left-3 top-3 px-1.5 py-1 text-[8px] tracking-[0.16em]' : 'left-5 top-5 px-2 py-1 text-[10px] tracking-[0.2em]'}`}>
              TAROT
            </div>
            <div className={`absolute left-1/2 -translate-x-1/2 border-[3px] border-black bg-comic-violet font-black italic uppercase text-white shadow-[4px_4px_0px_#000] ${isMobile ? 'bottom-3 px-2 py-1 text-[8px] tracking-[0.14em]' : 'bottom-5 px-3 py-1 text-[10px] tracking-[0.18em]'}`}>
              PICK ME
            </div>
          </div>
        </div>

        <div
          className="absolute inset-0"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          <div
            className={`relative flex h-full w-full flex-col overflow-hidden comic-panel border-[5px] border-black bg-[linear-gradient(180deg,rgba(7,7,12,0.98),rgba(17,10,26,0.98))] shadow-[12px_12px_0px_rgba(0,0,0,0.75)] transition-all duration-300 ${accent.border} ${accent.glow}`}
          >
            <div className={`absolute inset-0 bg-gradient-to-b ${accent.halo}`} />
            <div className="absolute inset-0 halftone-bg opacity-20 mix-blend-screen" />
            <div className={`${isMobile ? 'absolute inset-3 border-[2px]' : 'absolute inset-4 border-[3px]'} border-white/70`} />
            <div className={`relative z-10 flex h-full flex-col ${isMobile ? 'p-3' : 'p-4'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className={`border-[3px] border-black font-black italic uppercase shadow-[4px_4px_0px_#000] ${accent.badge} ${isMobile ? 'px-1.5 py-1 text-[8px] tracking-[0.12em]' : 'px-2 py-1 text-[10px] tracking-[0.16em]'}`}>
                  已揭示
                </div>
                <div className={`border-[3px] border-black bg-comic-black font-black italic uppercase text-white shadow-[4px_4px_0px_#000] ${isMobile ? 'px-1.5 py-1 text-[8px] tracking-[0.12em]' : 'px-2 py-1 text-[10px] tracking-[0.14em]'}`}>
                  {orientation}
                </div>
              </div>

              <div className="flex flex-1 items-center justify-center">
                <div className={`relative flex items-center justify-center overflow-hidden border-[4px] border-white/80 bg-black/35 ${isMobile ? 'h-28 w-24' : 'h-40 w-32'}`}>
                  <div className="absolute inset-2 border border-dashed border-white/35" />
                  <div
                    className={`${isMobile ? 'scale-[0.9]' : 'scale-[1.15]'} transition-transform duration-300 ${
                      orientation === '逆位' ? 'rotate-180' : ''
                    }`}
                  >
                    <TarotCardArt card={cardName} />
                  </div>
                </div>
              </div>

              <div className={`border-t-[3px] border-white/20 ${isMobile ? 'pt-3' : 'pt-4'}`}>
                <div className={`${isMobile ? 'text-lg' : 'text-2xl'} font-black italic leading-tight text-white`}>{cardName}</div>
                <div className={`${isMobile ? 'mt-1 text-[9px] tracking-[0.12em]' : 'mt-2 text-[11px] tracking-[0.18em]'} font-black uppercase text-white/72`}>
                  {orientation === '正位' ? 'UPRIGHT SIGNAL' : 'REVERSED SIGNAL'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
};
