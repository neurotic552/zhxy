import React from 'react';

interface TarotCardArtProps {
  card: string;
}

export const TarotCardArt: React.FC<TarotCardArtProps> = ({ card }) => {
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
