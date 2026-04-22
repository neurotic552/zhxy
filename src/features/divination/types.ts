export type HexagramForce = '天' | '地' | '雷' | '风' | '水' | '火' | '山' | '泽';
export type TarotOrientation = '正位' | '逆位';
export type TarotStage = 'idle' | 'selecting' | 'revealed' | 'reading' | 'result';
export type LiuyaoStage = 'idle' | 'casting' | 'ready' | 'reading' | 'result';
export type LifeTimelineStatus = 'loading' | 'ready';
export type DivinationStep = 'menu' | 'life' | 'tarot' | 'liuyao';
export type LifePage = 'narrative' | 'timeline';

export interface TarotRevealCard {
  id: string;
  name: string;
  orientation: TarotOrientation;
  revealed: boolean;
}

export interface LifeTimelineEntry {
  ageStart: number;
  ageEnd: number;
  ageLabel: string;
  title: string;
  theme: string;
  illustration: string;
  summary: string;
  isSupplemented?: boolean;
}

export interface LifeTimelineSummaryItem {
  ageStart: number;
  ageEnd: number;
  summary: string;
}
