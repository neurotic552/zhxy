import React from 'react';
import { tarotCards } from '../../api/divinationData';

const TAROT_ROMAN_NUMERALS = [
  '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI',
  'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI',
];

const TAROT_PALETTES = [
  { frame: 'border-[#FFD166]', glow: 'from-[#FF7A00]/65 via-[#F94144]/30 to-black', badge: 'bg-[#FFD166] text-black', halo: 'bg-[#FFD166]/22' },
  { frame: 'border-[#62D6FF]', glow: 'from-[#62D6FF]/60 via-[#7E50FF]/32 to-black', badge: 'bg-[#62D6FF] text-black', halo: 'bg-[#62D6FF]/22' },
  { frame: 'border-[#FF5DA2]', glow: 'from-[#FF5DA2]/60 via-[#FFB703]/26 to-black', badge: 'bg-[#FF5DA2] text-white', halo: 'bg-[#FF5DA2]/22' },
];

const TAROT_MOTIFS: Record<string, string> = {
  愚者: '跃迁起点',
  魔术师: '意志成形',
  女祭司: '内感深潜',
  皇后: '丰饶生长',
  皇帝: '秩序定盘',
  教皇: '规则召唤',
  恋人: '关系抉择',
  战车: '推进掌控',
  力量: '柔性驯服',
  隐士: '独行寻光',
  命运之轮: '周期转向',
  正义: '失衡校准',
  倒吊人: '视角倒转',
  死神: '旧局切换',
  节制: '能量调频',
  恶魔: '执念缠绕',
  高塔: '结构崩裂',
  星星: '微光修复',
  月亮: '潜意识潮汐',
  太阳: '明朗显化',
  审判: '召回觉醒',
  世界: '闭环完成',
};

const TarotGlyph: React.FC<{ card: string }> = ({ card }) => {
  const commonPiece = 'absolute bg-white/95';

  switch (card) {
    case '愚者':
      return (
        <div className="relative h-24 w-20">
          <div className={`${commonPiece} bottom-3 left-3 h-3 w-3 rotate-45`} />
          <div className={`${commonPiece} bottom-7 left-7 h-3 w-3 rotate-45`} />
          <div className={`${commonPiece} bottom-11 left-11 h-3 w-3 rotate-45`} />
          <div className="absolute right-1 top-2 h-12 w-[3px] rotate-[25deg] bg-white" />
          <div className="absolute right-0 top-0 h-0 w-0 border-b-[10px] border-l-[8px] border-r-[8px] border-b-white border-l-transparent border-r-transparent" />
        </div>
      );
    case '魔术师':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-2 h-16 w-[4px] -translate-x-1/2 bg-white" />
          <div className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full border-[3px] border-white" />
          <div className="absolute bottom-3 left-3 h-3 w-3 rounded-full bg-white" />
          <div className="absolute bottom-3 right-3 h-3 w-3 rounded-full bg-white" />
          <div className="absolute left-1/2 top-9 h-3 w-12 -translate-x-1/2 bg-white" />
        </div>
      );
    case '女祭司':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-2 top-3 h-16 w-3 bg-white/90" />
          <div className="absolute right-2 top-3 h-16 w-3 bg-white/50" />
          <div className="absolute left-1/2 top-4 h-12 w-12 -translate-x-1/2 rounded-full border-[3px] border-white/90" />
          <div className="absolute left-1/2 top-4 h-12 w-6 -translate-x-[30%] rounded-full bg-black" />
        </div>
      );
    case '皇后':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-1 flex -translate-x-1/2 gap-1">
            <div className="h-0 w-0 border-b-[12px] border-l-[6px] border-r-[6px] border-b-white border-l-transparent border-r-transparent" />
            <div className="h-0 w-0 border-b-[16px] border-l-[7px] border-r-[7px] border-b-white border-l-transparent border-r-transparent" />
            <div className="h-0 w-0 border-b-[12px] border-l-[6px] border-r-[6px] border-b-white border-l-transparent border-r-transparent" />
          </div>
          <div className="absolute left-1/2 top-11 h-9 w-9 -translate-x-1/2 rounded-full border-[3px] border-white" />
          <div className="absolute left-1/2 top-[54px] h-9 w-[3px] -translate-x-1/2 bg-white" />
          <div className="absolute left-1/2 top-[64px] h-[3px] w-8 -translate-x-1/2 bg-white" />
        </div>
      );
    case '皇帝':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-5 h-14 w-14 -translate-x-1/2 border-[3px] border-white" />
          <div className="absolute left-1/2 top-1 h-5 w-5 -translate-x-1/2 rotate-45 border-[3px] border-white" />
          <div className="absolute left-1/2 top-12 h-[3px] w-10 -translate-x-1/2 bg-white" />
        </div>
      );
    case '教皇':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-2 h-5 w-5 -translate-x-1/2 rounded-full border-[3px] border-white" />
          <div className="absolute left-1/2 top-8 h-11 w-[4px] -translate-x-1/2 bg-white" />
          <div className="absolute left-1/2 top-10 h-[3px] w-12 -translate-x-1/2 bg-white" />
          <div className="absolute left-1/2 top-16 h-[3px] w-10 -translate-x-1/2 bg-white" />
          <div className="absolute bottom-2 left-4 h-6 w-[3px] rotate-[18deg] bg-white" />
          <div className="absolute bottom-2 right-4 h-6 w-[3px] -rotate-[18deg] bg-white" />
        </div>
      );
    case '恋人':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-3 top-12 h-7 w-7 rounded-full border-[3px] border-white" />
          <div className="absolute right-3 top-12 h-7 w-7 rounded-full border-[3px] border-white" />
          <div className="absolute left-1/2 top-3 h-5 w-5 -translate-x-1/2 rotate-45 border-[3px] border-white" />
          <div className="absolute left-1/2 top-9 h-10 w-[3px] -translate-x-1/2 bg-white" />
          <div className="absolute left-[30px] top-[55px] h-[3px] w-6 rotate-[25deg] bg-white" />
          <div className="absolute right-[30px] top-[55px] h-[3px] w-6 -rotate-[25deg] bg-white" />
        </div>
      );
    case '战车':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-4 h-10 w-12 -translate-x-1/2 border-[3px] border-white" />
          <div className="absolute left-1/2 top-0 h-6 w-[3px] -translate-x-1/2 bg-white" />
          <div className="absolute left-2 top-16 h-0 w-0 border-b-[16px] border-l-[10px] border-r-[10px] border-b-white border-l-transparent border-r-transparent" />
          <div className="absolute right-2 top-16 h-0 w-0 border-b-[16px] border-l-[10px] border-r-[10px] border-b-white border-l-transparent border-r-transparent" />
        </div>
      );
    case '力量':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-2 h-6 w-10 -translate-x-1/2">
            <div className="absolute left-0 top-2 h-4 w-4 rounded-full border-[3px] border-white" />
            <div className="absolute right-0 top-2 h-4 w-4 rounded-full border-[3px] border-white" />
            <div className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full border-[3px] border-white" />
          </div>
          <div className="absolute left-1/2 top-12 h-10 w-12 -translate-x-1/2 rounded-[40%] border-[3px] border-white" />
          <div className="absolute left-1/2 top-[58px] h-[3px] w-7 -translate-x-1/2 bg-white" />
        </div>
      );
    case '隐士':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-1 h-12 w-[4px] -translate-x-1/2 bg-white" />
          <div className="absolute left-1/2 top-8 h-8 w-8 -translate-x-1/2 rounded-full border-[3px] border-white" />
          <div className="absolute left-1/2 top-[18px] h-3 w-3 -translate-x-1/2 rounded-full bg-white" />
          <div className="absolute left-1/2 top-[58px] h-14 w-[3px] -translate-x-1/2 rotate-[12deg] bg-white" />
        </div>
      );
    case '命运之轮':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white" />
          <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white/85" />
          <div className="absolute left-1/2 top-1/2 h-[3px] w-14 -translate-x-1/2 -translate-y-1/2 bg-white" />
          <div className="absolute left-1/2 top-1/2 h-14 w-[3px] -translate-x-1/2 -translate-y-1/2 bg-white" />
        </div>
      );
    case '正义':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-2 h-16 w-[4px] -translate-x-1/2 bg-white" />
          <div className="absolute left-1/2 top-8 h-[3px] w-12 -translate-x-1/2 bg-white" />
          <div className="absolute left-3 top-11 h-7 w-7 rounded-full border-[3px] border-white" />
          <div className="absolute right-3 top-11 h-7 w-7 rounded-full border-[3px] border-white" />
        </div>
      );
    case '倒吊人':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-2 h-[3px] w-12 -translate-x-1/2 bg-white" />
          <div className="absolute left-1/2 top-2 h-12 w-[3px] -translate-x-1/2 bg-white" />
          <div className="absolute left-1/2 top-11 h-7 w-7 -translate-x-1/2 rotate-45 border-[3px] border-white" />
          <div className="absolute left-[26px] bottom-3 h-7 w-[3px] rotate-[22deg] bg-white" />
          <div className="absolute right-[26px] bottom-3 h-7 w-[3px] -rotate-[22deg] bg-white" />
        </div>
      );
    case '死神':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-4 h-8 w-8 -translate-x-1/2 rounded-full border-[3px] border-white" />
          <div className="absolute left-1/2 top-14 h-10 w-[3px] -translate-x-1/2 bg-white" />
          <div className="absolute right-3 top-3 h-16 w-[3px] rotate-[32deg] bg-white" />
          <div className="absolute right-1 top-11 h-[3px] w-10 rotate-[18deg] bg-white" />
        </div>
      );
    case '节制':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-3 top-6 h-12 w-5 rounded-b-[10px] rounded-t-[4px] border-[3px] border-white" />
          <div className="absolute right-3 top-6 h-12 w-5 rounded-b-[10px] rounded-t-[4px] border-[3px] border-white" />
          <div className="absolute left-[30px] top-10 h-[3px] w-8 rotate-[28deg] bg-white" />
          <div className="absolute left-[32px] top-14 h-[3px] w-8 -rotate-[28deg] bg-white" />
        </div>
      );
    case '恶魔':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-6 h-12 w-12 -translate-x-1/2 rounded-[35%] border-[3px] border-white" />
          <div className="absolute left-[18px] top-1 h-0 w-0 border-b-[14px] border-l-[8px] border-r-[8px] border-b-white border-l-transparent border-r-transparent" />
          <div className="absolute right-[18px] top-1 h-0 w-0 border-b-[14px] border-l-[8px] border-r-[8px] border-b-white border-l-transparent border-r-transparent" />
          <div className="absolute left-4 bottom-4 h-6 w-6 rounded-full border-[3px] border-white" />
          <div className="absolute right-4 bottom-4 h-6 w-6 rounded-full border-[3px] border-white" />
        </div>
      );
    case '高塔':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-8 h-14 w-10 -translate-x-1/2 border-[3px] border-white" />
          <div className="absolute left-1/2 top-2 h-0 w-0 -translate-x-1/2 border-b-[18px] border-l-[12px] border-r-[12px] border-b-white border-l-transparent border-r-transparent" />
          <div className="absolute right-1 top-0 h-12 w-[4px] rotate-[28deg] bg-white" />
          <div className="absolute right-4 top-5 h-[4px] w-7 rotate-[-22deg] bg-white" />
        </div>
      );
    case '星星':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-6 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rotate-45 border-[3px] border-white" />
          <div className="absolute left-1/2 top-6 h-14 w-[3px] -translate-x-1/2 -translate-y-1/2 bg-white" />
          <div className="absolute left-1/2 top-6 h-[3px] w-14 -translate-x-1/2 -translate-y-1/2 bg-white" />
          <div className="absolute left-2 bottom-4 h-3 w-3 rounded-full bg-white" />
          <div className="absolute right-2 top-11 h-2 w-2 rounded-full bg-white" />
        </div>
      );
    case '月亮':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-3 h-12 w-12 -translate-x-1/2 rounded-full border-[3px] border-white" />
          <div className="absolute left-1/2 top-3 h-12 w-6 -translate-x-[20%] rounded-full bg-black" />
          <div className="absolute left-4 bottom-3 h-3 w-3 rounded-full bg-white/90" />
          <div className="absolute left-1/2 bottom-8 h-3 w-3 -translate-x-1/2 rounded-full bg-white/70" />
          <div className="absolute right-4 bottom-3 h-3 w-3 rounded-full bg-white/90" />
        </div>
      );
    case '太阳':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px] border-white" />
          <div className="absolute left-1/2 top-1/2 h-20 w-[3px] -translate-x-1/2 -translate-y-1/2 bg-white" />
          <div className="absolute left-1/2 top-1/2 h-[3px] w-20 -translate-x-1/2 -translate-y-1/2 bg-white" />
          <div className="absolute left-1/2 top-1/2 h-16 w-[3px] -translate-x-1/2 -translate-y-1/2 rotate-45 bg-white" />
          <div className="absolute left-1/2 top-1/2 h-16 w-[3px] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-white" />
        </div>
      );
    case '审判':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-2 h-10 w-[4px] -translate-x-1/2 bg-white" />
          <div className="absolute left-1/2 top-6 h-[3px] w-12 -translate-x-1/2 bg-white" />
          <div className="absolute left-4 top-1 h-[3px] w-6 rotate-[25deg] bg-white" />
          <div className="absolute right-4 top-1 h-[3px] w-6 -rotate-[25deg] bg-white" />
          <div className="absolute left-4 bottom-5 h-6 w-3 border-[3px] border-white" />
          <div className="absolute left-1/2 bottom-5 h-6 w-3 -translate-x-1/2 border-[3px] border-white" />
          <div className="absolute right-4 bottom-5 h-6 w-3 border-[3px] border-white" />
        </div>
      );
    case '世界':
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-1/2 h-16 w-12 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-[3px] border-white" />
          <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rotate-45 border-[3px] border-white" />
          <div className="absolute left-1 top-3 h-3 w-3 rounded-full bg-white" />
          <div className="absolute right-1 top-3 h-3 w-3 rounded-full bg-white" />
          <div className="absolute left-1 bottom-3 h-3 w-3 rounded-full bg-white" />
          <div className="absolute right-1 bottom-3 h-3 w-3 rounded-full bg-white" />
        </div>
      );
    default:
      return (
        <div className="relative h-24 w-20">
          <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rotate-45 border-[3px] border-white" />
          <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white" />
        </div>
      );
  }
};

export const TarotIllustrationCard: React.FC<{ card: string; index: number }> = ({ card, index }) => {
  const palette = TAROT_PALETTES[index % TAROT_PALETTES.length];
  const cardIndex = tarotCards.indexOf(card);
  const roman = cardIndex >= 0 ? TAROT_ROMAN_NUMERALS[cardIndex] : '--';
  const motif = TAROT_MOTIFS[card] || 'Arcana Shift';

  return (
    <div className={`relative overflow-hidden comic-panel border-4 ${palette.frame} bg-black/90 p-3 shadow-[8px_8px_0px_rgba(0,0,0,0.55)]`}>
      <div className={`absolute inset-0 bg-gradient-to-b ${palette.glow} opacity-90`} />
      <div className={`absolute left-3 top-3 h-20 w-20 rounded-full blur-2xl ${palette.halo}`} />
      <div className="absolute inset-0 halftone-bg opacity-20 mix-blend-screen" />
      <div className="relative z-10 flex h-full min-h-[220px] flex-col justify-between">
        <div className="flex items-start justify-between">
          <span className={`border-[3px] border-black px-2 py-1 text-[10px] font-black italic tracking-[0.18em] ${palette.badge}`}>
            ARCANA {roman}
          </span>
          <span className="text-[10px] font-black italic uppercase tracking-[0.18em] text-white/70">
            TAROT
          </span>
        </div>
        <div className="flex flex-1 items-center justify-center py-5">
          <div className="relative flex h-28 w-24 items-center justify-center overflow-hidden border-[3px] border-white/70 bg-black/35">
            <div className="absolute inset-2 border border-dashed border-white/40" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(255,255,255,0.14),transparent_45%)]" />
            <TarotGlyph card={card} />
          </div>
        </div>
        <div>
          <div className="text-lg font-black italic text-white">{card}</div>
          <div className="mt-1 text-[11px] font-black uppercase tracking-[0.14em] text-white/75">{motif}</div>
        </div>
      </div>
    </div>
  );
};
