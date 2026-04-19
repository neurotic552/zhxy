import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Sparkles, Zap, History, Play } from 'lucide-react';
import { useAppStore, type EventInsightMethod, type EventInsightRecord } from '../store/useAppStore';
import { buildBaziChart } from '../api/bazi';
import {
  buildLiuyaoChartFromLines,
  generateCoinLineCast,
  type LiuyaoChart,
  type LiuyaoLineCast,
} from '../api/liuyao';
import { buildAstrologyContext, buildLiuyaoContext, buildTarotContext } from '../api/astrology';
import { getLifePathPrediction, getTarotDivination, getLiuYaoDivination } from '../api/openai';
import { drawRandomTarotSpread, tarotCards } from '../api/divinationData';
import { CoinToss } from '../components/Divination/CoinToss';
import { TarotFlipCard } from '../components/Divination/TarotFlipCard';
import { NeonButton } from '../components/UI/NeonButton';
import { useMobile } from '../hooks/useMobile';
import graffitiWall from '../assets/divination-graffiti.jpg';

const PAGE_BOOT_DELAY_MS = 180;
const TAROT_FLIP_REVEAL_MS = 420;
const COIN_TOSS_REVEAL_MS = 800;
const DIVINATION_BACKGROUND_STYLE = {
  backgroundImage: `url(${graffitiWall})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
} as const;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const normalizeEventQueryKey = (value: string) =>
  value
    .normalize('NFKC')
    .replace(/\u3000/g, ' ')
    .replace(/[，。！？、,.!?;；:：“”"'‘’（）()\[\]【】{}《》<>`~…—_-]/g, '')
    .trim()
    .replace(/\s+/g, '');

const GENERIC_EVENT_QUERY_PATTERN = /^(复合|感情|事业|工作|考试|财运|关系|婚姻|跳槽|分手|学业|投资|创业|健康)$/;
const EVENT_QUERY_MIN_LENGTH = 8;
const EVENT_QUERY_DICE_MIN = 0.78;
const EVENT_QUERY_LENGTH_RATIO_MIN = 0.72;
const EVENT_QUERY_CONTAINMENT_MIN = 0.84;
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
const HEXAGRAM_FORCE_LABELS = ['天', '地', '雷', '风', '水', '火', '山', '泽'] as const;
type HexagramForce = (typeof HEXAGRAM_FORCE_LABELS)[number];
type TarotOrientation = '正位' | '逆位';
type TarotStage = 'idle' | 'selecting' | 'revealed' | 'reading' | 'result';
type LiuyaoStage = 'idle' | 'casting' | 'ready' | 'reading' | 'result';
type LifeTimelineStatus = 'loading' | 'ready';

interface TarotRevealCard {
  id: string;
  name: string;
  orientation: TarotOrientation;
  revealed: boolean;
}

interface LifeTimelineEntry {
  ageStart: number;
  ageEnd: number;
  ageLabel: string;
  title: string;
  theme: string;
  illustration: string;
  summary: string;
  isSupplemented?: boolean;
}

const LIFE_TIMELINE_MARKER = '@@LIFE_TIMELINE_JSON@@';
const LIFE_BASE_PLACEHOLDER = '正在解读人生底色...';
const LIFE_TIMELINE_PLACEHOLDER = '正在连接宇宙能量...';
const LIFE_TIMELINE_PAD_COPY = '此阶段命运尚在编织，静待星辰指引';
const LIFE_TIMELINE_STAGE_TEMPLATE = [
  { ageStart: 0, ageEnd: 10, ageLabel: '0-10' },
  { ageStart: 11, ageEnd: 20, ageLabel: '11-20' },
  { ageStart: 21, ageEnd: 30, ageLabel: '21-30' },
  { ageStart: 31, ageEnd: 40, ageLabel: '31-40' },
  { ageStart: 41, ageEnd: 50, ageLabel: '41-50' },
  { ageStart: 51, ageEnd: 60, ageLabel: '51-60' },
  { ageStart: 61, ageEnd: 70, ageLabel: '61-70' },
  { ageStart: 71, ageEnd: 80, ageLabel: '71-80' },
] as const;

const calculateAgeFromBirthDate = (birthDate: string) => {
  if (!birthDate) return 0;
  const today = new Date();
  const date = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 0;

  let age = today.getFullYear() - date.getFullYear();
  const hasBirthdayPassed =
    today.getMonth() > date.getMonth() ||
    (today.getMonth() === date.getMonth() && today.getDate() >= date.getDate());

  if (!hasBirthdayPassed) age -= 1;
  return Math.max(age, 0);
};

const clampNumber = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const stripPotentialMarkerTail = (value: string, marker: string) => {
  for (let length = marker.length - 1; length > 0; length -= 1) {
    const partial = marker.slice(0, length);
    if (value.endsWith(partial)) {
      return value.slice(0, -length);
    }
  }

  return value;
};

const findPartialMarkerStart = (value: string, marker: string) => {
  for (let length = marker.length - 1; length > 0; length -= 1) {
    const partial = marker.slice(0, length);
    if (value.endsWith(partial)) {
      return value.length - length;
    }
  }

  return -1;
};

const findIncompleteTimelineArrayStart = (raw: string) => {
  for (let index = raw.lastIndexOf('['); index >= 0; index = raw.lastIndexOf('[', index - 1)) {
    const candidate = raw.slice(index);
    if (/^\[\s*\{[\s\S]*$/.test(candidate)) {
      return index;
    }
  }

  return -1;
};

const splitLifePathResponse = (raw: string) => {
  const markerIndex = raw.indexOf(LIFE_TIMELINE_MARKER);
  if (markerIndex >= 0) {
    return {
      displayText: raw.slice(0, markerIndex).trimEnd(),
      timelineText: raw.slice(markerIndex + LIFE_TIMELINE_MARKER.length).trim(),
      hasTimelinePayload: true,
    };
  }

  const partialMarkerStart = findPartialMarkerStart(raw, LIFE_TIMELINE_MARKER);
  if (partialMarkerStart >= 0) {
    return {
      displayText: raw.slice(0, partialMarkerStart).trimEnd(),
      timelineText: '',
      hasTimelinePayload: false,
    };
  }

  const trailingJsonMatch = raw.match(/(\[\s*\{[\s\S]*\}\s*\])\s*$/);
  if (trailingJsonMatch) {
    const timelineText = trailingJsonMatch[1];
    const displayText = raw.slice(0, raw.length - timelineText.length).trimEnd();
    return {
      displayText,
      timelineText,
      hasTimelinePayload: true,
    };
  }

  const incompleteArrayStart = findIncompleteTimelineArrayStart(raw);
  if (incompleteArrayStart >= 0) {
    return {
      displayText: raw.slice(0, incompleteArrayStart).trimEnd(),
      timelineText: raw.slice(incompleteArrayStart).trim(),
      hasTimelinePayload: true,
    };
  }

  return {
    displayText: stripPotentialMarkerTail(raw, LIFE_TIMELINE_MARKER).trimEnd(),
    timelineText: '',
    hasTimelinePayload: false,
  };
};

const normalizeTimelinePayload = (raw: string) =>
  raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

const parseAgeNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;
  const matched = value.match(/\d+/);
  return matched ? Number(matched[0]) : null;
};

const parseAgeRangeFromLabel = (value: unknown) => {
  if (typeof value !== 'string') return { ageStart: null, ageEnd: null };
  const matched = value.match(/(\d+)\s*[-~至到]\s*(\d+)/);
  if (!matched) return { ageStart: null, ageEnd: null };
  return {
    ageStart: Number(matched[1]),
    ageEnd: Number(matched[2]),
  };
};

const parseLifeTimelineEntry = (item: any, index: number): LifeTimelineEntry => {
  const rangeFromLabel = parseAgeRangeFromLabel(item?.label ?? item?.ageLabel ?? item?.title);
  const ageStart =
    parseAgeNumber(item?.ageStart ?? item?.startAge ?? item?.start) ?? rangeFromLabel.ageStart;
  const ageEnd =
    parseAgeNumber(item?.ageEnd ?? item?.endAge ?? item?.end) ?? rangeFromLabel.ageEnd;
  const title = typeof item?.title === 'string'
    ? item.title.trim()
    : typeof item?.label === 'string'
      ? item.label.trim()
      : '';
  const theme = typeof item?.theme === 'string' ? item.theme.trim() : '';
  const illustration = typeof item?.illustration === 'string' ? item.illustration.trim() : '';
  const summary = typeof item?.summary === 'string'
    ? item.summary.trim()
    : typeof item?.content === 'string'
      ? item.content.trim()
      : typeof item?.description === 'string'
        ? item.description.trim()
        : '';

  if (
    ageStart === null ||
    ageEnd === null ||
    ageEnd < ageStart ||
    !title ||
    !summary
  ) {
    throw new Error(`人生时间轴第 ${index + 1} 项格式无效`);
  }

  return {
    ageStart,
    ageEnd,
    ageLabel: `${ageStart}-${ageEnd}`,
    title,
    theme: theme || '人生阶段',
    illustration: illustration || title,
    summary,
  } satisfies LifeTimelineEntry;
};

const sortLifeTimelineEntries = (entries: LifeTimelineEntry[]) =>
  [...entries].sort((left, right) => left.ageStart - right.ageStart);

const extractCompleteTimelineObjects = (raw: string) => {
  const payload = normalizeTimelinePayload(raw);
  if (!payload.startsWith('[')) return [];

  const objects: string[] = [];
  let inString = false;
  let isEscaped = false;
  let braceDepth = 0;
  let objectStart = -1;

  for (let index = 0; index < payload.length; index += 1) {
    const char = payload[index];

    if (inString) {
      if (isEscaped) {
        isEscaped = false;
      } else if (char === '\\') {
        isEscaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === '{') {
      if (braceDepth === 0) {
        objectStart = index;
      }
      braceDepth += 1;
      continue;
    }

    if (char === '}') {
      braceDepth -= 1;
      if (braceDepth === 0 && objectStart >= 0) {
        objects.push(payload.slice(objectStart, index + 1));
        objectStart = -1;
      }
    }
  }

  return objects;
};

const parsePartialLifeTimelineEntries = (raw: string): LifeTimelineEntry[] => {
  const objectTexts = extractCompleteTimelineObjects(raw);
  if (!objectTexts.length) return [];

  const entries = objectTexts.map((objectText, index) =>
    parseLifeTimelineEntry(JSON.parse(objectText), index)
  );

  return sortLifeTimelineEntries(entries);
};

const parseLifeTimelineEntries = (raw: string): LifeTimelineEntry[] => {
  const payload = normalizeTimelinePayload(raw);
  if (!payload) {
    throw new Error('人生时间轴 JSON 为空');
  }

  const parsed = JSON.parse(payload);
  if (!Array.isArray(parsed)) {
    throw new Error('人生时间轴 JSON 不是数组');
  }

  const entries = sortLifeTimelineEntries(parsed.map((item, index) => parseLifeTimelineEntry(item, index)));
  if (!entries.length) {
    throw new Error('人生时间轴 JSON 没有有效阶段');
  }

  return entries;
};

const normalizeLifeTimelineEntries = (entries: LifeTimelineEntry[]) => {
  let supplemented = false;

  const normalized = LIFE_TIMELINE_STAGE_TEMPLATE.map((stage) => {
    const matched = entries.find(
      (entry) => entry.ageStart <= stage.ageEnd && entry.ageEnd >= stage.ageStart
    );

    if (!matched) {
      supplemented = true;
      return {
        ...stage,
        title: `${stage.ageLabel} 阶段`,
        theme: '人生轨迹补全',
        illustration: `supplement-${stage.ageLabel}`,
        summary: LIFE_TIMELINE_PAD_COPY,
        isSupplemented: true,
      } satisfies LifeTimelineEntry;
    }

    const exactRange = matched.ageStart === stage.ageStart && matched.ageEnd === stage.ageEnd;
    if (!exactRange) supplemented = true;

    return {
      ...stage,
      title: matched.title,
      theme: matched.theme,
      illustration: matched.illustration,
      summary: matched.summary,
      isSupplemented: !exactRange || Boolean(matched.isSupplemented),
    } satisfies LifeTimelineEntry;
  });

  return { entries: normalized, supplemented };
};

const getLifeTimelineIndexByAge = (entries: LifeTimelineEntry[], age: number) => {
  const matchedIndex = entries.findIndex((entry) => age >= entry.ageStart && age <= entry.ageEnd);
  return matchedIndex >= 0 ? matchedIndex : 0;
};

const buildFallbackLifeTimelineEntries = (
  sunSign: string,
  narrativeText: string
): LifeTimelineEntry[] => {
  const excerpt = narrativeText.replace(/\s+/g, ' ').trim().slice(0, 72);

  return [
    {
      ageStart: 0,
      ageEnd: 10,
      ageLabel: '0-10',
      title: '初始感知期',
      theme: `${sunSign}底色萌发`,
      illustration: 'seed origin',
      summary: `这一阶段更像人格底色的底稿期，重点在感知力、家庭支持与安全感建立。${sunSign}的原始气质会先以直觉和兴趣表达出来，建议多保护好奇心与行动欲。`,
    },
    {
      ageStart: 11,
      ageEnd: 20,
      ageLabel: '11-20',
      title: '身份成形期',
      theme: '自我轮廓成形',
      illustration: 'identity forge',
      summary: `青春期会把自我表达、关系互动和现实比较同时推到前台，容易在关系、成绩和自我评价之间拉扯。关键课题是学会边界感、节奏感与自我确认。`,
    },
    {
      ageStart: 21,
      ageEnd: 30,
      ageLabel: '21-30',
      title: '跃迁试炼期',
      theme: '当下主线任务',
      illustration: 'cosmic jump',
      summary: excerpt
        ? `你当前所处阶段最重要的主题是试错、定向与资源筛选。结合本次解读，${excerpt} 建议把精力集中到最有反馈的赛道，不要被无效比较拖慢。`
        : '你当前所处阶段最重要的主题是试错、定向与资源筛选。建议把精力集中到最有反馈的赛道，不要被无效比较拖慢。',
    },
    {
      ageStart: 31,
      ageEnd: 40,
      ageLabel: '31-40',
      title: '结构搭建期',
      theme: '事业与关系定盘',
      illustration: 'tower framework',
      summary: `这一阶段重点在长期结构：事业路径、情感模式和生活规则会逐渐定盘。适合建立可持续的合作关系、明确专业方向，并修正高消耗的人际模式。`,
    },
    {
      ageStart: 41,
      ageEnd: 50,
      ageLabel: '41-50',
      title: '势能扩张期',
      theme: '影响力外放',
      illustration: 'radiant orbit',
      summary: `中段运势更强调影响力、资源整合和节奏掌控。机会通常来自之前积累的能力兑现，风险则在于过度承担与长期透支，需要保留可回撤空间。`,
    },
    {
      ageStart: 51,
      ageEnd: 60,
      ageLabel: '51-60',
      title: '价值沉淀期',
      theme: '经验换挡',
      illustration: 'archive prism',
      summary: `这个阶段适合把经验沉淀为方法和判断力，把“会做事”转成“会定方向”。建议减少无效消耗，把注意力放到真正能放大价值的人和事上。`,
    },
    {
      ageStart: 61,
      ageEnd: 70,
      ageLabel: '61-70',
      title: '回响整合期',
      theme: '生命母题回收',
      illustration: 'legacy horizon',
      summary: `后段更重视生命母题的回收与整合。重点不是速度，而是传承、关系质量和精神稳定度；越早建立健康节律，后续越能保持通透和从容。`,
    },
    {
      ageStart: 71,
      ageEnd: 80,
      ageLabel: '71-80',
      title: '星辰回望期',
      theme: '经验余辉',
      illustration: 'starlit archive',
      summary: '这一阶段更适合把生命经验化成稳定的光，减少纷争与内耗，守住节律、关系和精神空间，让长期积累沉淀成更柔和的力量。',
    },
  ];
};

const findLifeTimelineEntry = (entries: LifeTimelineEntry[], age: number) =>
  entries.find((entry) => age >= entry.ageStart && age <= entry.ageEnd) ??
  entries.find((entry) => age < entry.ageStart) ??
  entries[entries.length - 1] ??
  null;

const LifeTimelineGlyph: React.FC<{ stageKey?: string }> = ({ stageKey }) => {
  const sharedProps = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  const renderSketch = () => {
    switch (stageKey) {
      case '0-10':
        return (
          <>
            <circle cx="78" cy="48" r="12" {...sharedProps} />
            <path d="M68 54 Q60 56 51 60" {...sharedProps} />
            <path d="M51 60 Q40 65 32 71" {...sharedProps} />
            <path d="M67 59 L78 74" {...sharedProps} />
            <path d="M55 63 L64 78" {...sharedProps} />
            <path d="M46 66 L40 82" {...sharedProps} />
            <path d="M34 72 L28 85" {...sharedProps} />
            <path d="M20 92 H96" {...sharedProps} />
          </>
        );
      case '11-20':
        return (
          <>
            <circle cx="52" cy="28" r="10" {...sharedProps} />
            <path d="M52 38 L52 74" {...sharedProps} />
            <path d="M52 47 L34 58" {...sharedProps} />
            <path d="M52 47 L68 42" {...sharedProps} />
            <path d="M52 74 L38 95" {...sharedProps} />
            <path d="M52 74 L68 95" {...sharedProps} />
            <path d="M24 98 H96" {...sharedProps} />
          </>
        );
      case '21-30':
        return (
          <>
            <circle cx="56" cy="24" r="10" {...sharedProps} />
            <path d="M56 34 L60 72" {...sharedProps} />
            <path d="M59 46 L38 56" {...sharedProps} />
            <path d="M60 46 L76 38" {...sharedProps} />
            <path d="M60 72 L44 96" {...sharedProps} />
            <path d="M60 72 L78 90" {...sharedProps} />
            <path d="M24 98 H96" {...sharedProps} />
          </>
        );
      case '31-40':
        return (
          <>
            <circle cx="60" cy="22" r="10" {...sharedProps} />
            <path d="M60 32 L60 72" {...sharedProps} />
            <path d="M60 44 L40 52" {...sharedProps} />
            <path d="M60 44 L80 52" {...sharedProps} />
            <path d="M60 72 L48 98" {...sharedProps} />
            <path d="M60 72 L74 98" {...sharedProps} />
            <path d="M24 100 H96" {...sharedProps} />
          </>
        );
      case '41-50':
        return (
          <>
            <circle cx="62" cy="22" r="10" {...sharedProps} />
            <path d="M62 32 L64 74" {...sharedProps} />
            <path d="M63 45 L44 48" {...sharedProps} />
            <path d="M63 45 L82 58" {...sharedProps} />
            <path d="M64 74 L52 100" {...sharedProps} />
            <path d="M64 74 L82 92" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
      case '51-60':
        return (
          <>
            <circle cx="60" cy="24" r="10" {...sharedProps} />
            <path d="M60 34 L60 74" {...sharedProps} />
            <path d="M60 46 L42 54" {...sharedProps} />
            <path d="M60 46 L76 50" {...sharedProps} />
            <path d="M60 74 L50 100" {...sharedProps} />
            <path d="M60 74 L72 98" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
      case '61-70':
        return (
          <>
            <circle cx="58" cy="26" r="10" {...sharedProps} />
            <path d="M58 36 Q54 52 58 74" {...sharedProps} />
            <path d="M57 48 L42 58" {...sharedProps} />
            <path d="M57 48 L72 54" {...sharedProps} />
            <path d="M58 74 L48 100" {...sharedProps} />
            <path d="M58 74 L68 98" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
      case '71-80':
        return (
          <>
            <circle cx="52" cy="28" r="9" {...sharedProps} />
            <path d="M53 36 Q44 48 47 74" {...sharedProps} />
            <path d="M47 50 L34 60" {...sharedProps} />
            <path d="M47 52 L58 58" {...sharedProps} />
            <path d="M47 74 L38 100" {...sharedProps} />
            <path d="M47 74 L58 96" {...sharedProps} />
            <path d="M66 54 L72 102" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
      default:
        return (
          <>
            <circle cx="60" cy="26" r="10" {...sharedProps} />
            <path d="M60 36 L60 76" {...sharedProps} />
            <path d="M60 46 L42 54" {...sharedProps} />
            <path d="M60 46 L78 54" {...sharedProps} />
            <path d="M60 76 L48 100" {...sharedProps} />
            <path d="M60 76 L72 100" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
    }
  };

  return (
    <div className="h-28 w-28 text-white">
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        {renderSketch()}
      </svg>
    </div>
  );
};

const LifeTimelinePanel = React.memo(function LifeTimelinePanel({
  entries,
  status,
  selectedIndex,
  currentAge,
  onIndexChange,
  showSupplementBadge,
}: {
  entries: LifeTimelineEntry[];
  status: LifeTimelineStatus;
  selectedIndex: number;
  currentAge: number;
  onIndexChange: (index: number) => void;
  showSupplementBadge: boolean;
}) {
  const isMobile = useMobile();
  const maxIndex = Math.max(entries.length - 1, 0);
  const safeSelectedIndex = clampNumber(selectedIndex, 0, maxIndex);
  const activeEntry = entries[safeSelectedIndex] ?? null;
  const isReady = status === 'ready' && entries.length > 0 && Boolean(activeEntry);

  return (
    <div className={`relative overflow-hidden comic-panel border-4 border-white bg-black/88 shadow-[12px_12px_0px_rgba(0,0,0,0.62)] ${isMobile ? 'p-3' : 'p-5'}`}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(98,214,255,0.2),transparent_30%),radial-gradient(circle_at_82%_18%,rgba(255,93,162,0.18),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(0,0,0,0.58))]" />
      <div className="absolute inset-0 halftone-bg opacity-20 mix-blend-screen" />
      <div className="relative z-10">
        <div className={`flex flex-wrap items-start justify-between border-b-4 border-comic-accent ${isMobile ? 'gap-2 pb-3' : 'gap-3 pb-4'}`}>
          <div>
            <div className={`${isMobile ? 'text-xl' : 'text-2xl'} font-black italic text-comic-accent`}>// 人生时间轴 //</div>
            <div className={`${isMobile ? 'mt-1 text-[10px] tracking-[0.12em]' : 'mt-1 text-[11px] tracking-[0.16em]'} font-black uppercase text-white/65`}>
              {isReady ? `CURRENT AGE LOCK: ${currentAge}` : '人生轨迹数据加载中，请稍候...'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {showSupplementBadge && (
              <div className={`border-[3px] border-white/10 bg-white/12 font-black italic uppercase text-white/78 ${isMobile ? 'px-2 py-1 text-[9px] tracking-[0.1em]' : 'px-3 py-1 text-[10px] tracking-[0.16em]'}`}>
                AI 补完
              </div>
            )}
            <div className={`border-[3px] border-black bg-comic-accent font-black italic uppercase text-black shadow-[5px_5px_0px_#000] ${isMobile ? 'px-2 py-1 text-[10px] tracking-[0.1em]' : 'px-3 py-1 text-[11px] tracking-[0.16em]'}`}>
              {isReady ? activeEntry?.ageLabel : 'LOCKED'}
            </div>
          </div>
        </div>

        <div className={`grid ${isMobile ? 'mt-3 gap-3' : 'mt-5 gap-5 lg:grid-cols-[220px_minmax(0,1fr)]'}`}>
          <div className={`border-[4px] border-white/18 bg-black/35 ${isMobile ? 'p-3' : 'p-4'}`}>
            <div className={`flex items-center justify-center border-[3px] border-white/20 bg-black/35 ${isMobile ? 'h-[120px]' : 'h-[180px]'}`}>
              <div className={isMobile ? 'scale-[0.72]' : ''}>
                <LifeTimelineGlyph stageKey={activeEntry?.ageLabel} />
              </div>
            </div>
            <div className={`${isMobile ? 'mt-3' : 'mt-4'} text-center`}>
              <div className={`${isMobile ? 'text-base leading-tight' : 'text-lg'} font-black italic text-white`}>
                {activeEntry?.title ?? '阶段数据加载中'}
              </div>
              <div className={`${isMobile ? 'mt-1 text-[10px] tracking-[0.1em]' : 'mt-1 text-[11px] tracking-[0.14em]'} font-black uppercase text-white/68`}>
                {activeEntry?.theme ?? '正在连接宇宙能量...'}
              </div>
            </div>
          </div>

          <div>
            <div className={`border-[4px] border-white/18 bg-black/35 ${isMobile ? 'p-3' : 'p-4'}`}>
              <div className={`${isMobile ? 'text-[9px] tracking-[0.08em]' : 'text-[11px] tracking-[0.14em]'} flex items-center justify-between font-black uppercase text-white/68`}>
                <span>STAGE 1</span>
                <span>{isReady ? activeEntry?.ageLabel : 'LOCKED'}</span>
                <span>STAGE {Math.max(entries.length, 1)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={maxIndex}
                value={safeSelectedIndex}
                disabled={entries.length === 0}
                onChange={(event) => onIndexChange(Number(event.target.value))}
                className={`w-full cursor-pointer accent-[#62D6FF] disabled:cursor-not-allowed disabled:opacity-45 ${isMobile ? 'mt-3 h-2.5' : 'mt-4 h-3'}`}
              />
              <div className={`grid gap-2 ${isMobile ? 'mt-3 grid-cols-4' : 'mt-4 grid-cols-8'}`}>
                {entries.length > 0
                  ? entries.map((entry, index) => {
                      const selected = safeSelectedIndex === index;
                      return (
                        <div
                          key={`${entry.ageLabel}-${entry.title}-${index}`}
                          className={`min-w-0 border-[3px] text-center font-black uppercase ${isMobile ? 'px-1 py-1 text-[9px] tracking-[0.06em]' : 'px-1 py-1 text-[10px] tracking-[0.08em]'} ${
                            selected
                              ? 'border-black bg-comic-accent text-black shadow-[4px_4px_0px_#000]'
                              : 'border-white/20 bg-black/40 text-white/72'
                          }`}
                        >
                          {entry.ageLabel}
                        </div>
                      );
                    })
                  : Array.from({ length: 8 }, (_, index) => (
                      <div
                        key={`life-placeholder-${index}`}
                        className={`${isMobile ? 'h-6' : 'h-7'} border-[3px] border-dashed border-white/20 bg-black/25`}
                      />
                    ))}
              </div>
            </div>

            <div className={`border-[4px] border-white/18 bg-black/45 ${isMobile ? 'mt-3 min-h-[112px] p-3' : 'mt-4 min-h-[170px] p-4'}`}>
              <div className={`${isMobile ? 'text-[10px] tracking-[0.1em]' : 'text-[11px] tracking-[0.16em]'} font-black uppercase text-white/65`}>
                {status === 'ready' ? `AGE WINDOW // ${activeEntry?.ageLabel}` : 'TIMELINE SYNCING'}
              </div>
              <div className={`${isMobile ? 'mt-2 text-sm leading-6' : 'mt-3 text-lg leading-relaxed'} text-white`}>
                {status === 'loading'
                  ? '人生轨迹数据加载中，请稍候...'
                  : activeEntry?.summary ?? LIFE_TIMELINE_PAD_COPY}
              </div>
              {!isReady && (
                <div className={`${isMobile ? 'mt-3 text-[10px] tracking-[0.1em]' : 'mt-4 text-[11px] tracking-[0.14em]'} font-black uppercase text-white/55`}>
                  数据加载中，滑块暂不可拖动
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

const isQualifiedEventQueryKey = (value: string) => {
  const normalized = normalizeEventQueryKey(value);
  if (normalized.length < EVENT_QUERY_MIN_LENGTH) return false;
  if (GENERIC_EVENT_QUERY_PATTERN.test(normalized)) return false;
  return true;
};

const buildQueryBigrams = (value: string) => {
  const normalized = normalizeEventQueryKey(value);
  if (normalized.length < 2) return new Set([normalized]);

  const bigrams = new Set<string>();
  for (let index = 0; index < normalized.length - 1; index += 1) {
    bigrams.add(normalized.slice(index, index + 2));
  }
  return bigrams;
};

const getDiceSimilarity = (left: string, right: string) => {
  if (left === right) return 1;

  const leftBigrams = buildQueryBigrams(left);
  const rightBigrams = buildQueryBigrams(right);
  if (!leftBigrams.size || !rightBigrams.size) return 0;

  let intersection = 0;
  leftBigrams.forEach((token) => {
    if (rightBigrams.has(token)) intersection += 1;
  });

  return (2 * intersection) / (leftBigrams.size + rightBigrams.size);
};

const getLengthRatio = (left: string, right: string) => {
  const leftLength = normalizeEventQueryKey(left).length;
  const rightLength = normalizeEventQueryKey(right).length;
  if (!leftLength || !rightLength) return 0;
  return Math.min(leftLength, rightLength) / Math.max(leftLength, rightLength);
};

const getContainmentRatio = (left: string, right: string) => {
  const normalizedLeft = normalizeEventQueryKey(left);
  const normalizedRight = normalizeEventQueryKey(right);
  const shorter = normalizedLeft.length <= normalizedRight.length ? normalizedLeft : normalizedRight;
  const longer = shorter === normalizedLeft ? normalizedRight : normalizedLeft;

  if (!shorter || !longer.includes(shorter)) return 0;
  return shorter.length / longer.length;
};

const resolveEventHistoryKey = (
  value: string,
  history: Record<string, EventInsightRecord>
) => {
  if (!isQualifiedEventQueryKey(value)) return null;

  const normalized = normalizeEventQueryKey(value);
  if (history[normalized]) return normalized;

  let bestMatchKey: string | null = null;
  let bestScore = 0;

  Object.keys(history).forEach((candidateKey) => {
    if (!isQualifiedEventQueryKey(candidateKey)) return;

    const dice = getDiceSimilarity(normalized, candidateKey);
    const lengthRatio = getLengthRatio(normalized, candidateKey);
    const containmentRatio = getContainmentRatio(normalized, candidateKey);
    const score = dice * 0.72 + containmentRatio * 0.2 + lengthRatio * 0.08;

    const qualifies =
      (dice >= EVENT_QUERY_DICE_MIN && lengthRatio >= EVENT_QUERY_LENGTH_RATIO_MIN) ||
      containmentRatio >= EVENT_QUERY_CONTAINMENT_MIN;

    if (qualifies && score > bestScore) {
      bestScore = score;
      bestMatchKey = candidateKey;
    }
  });

  return bestMatchKey ?? normalized;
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

const getHexagramForces = (title: string): HexagramForce[] =>
  HEXAGRAM_FORCE_LABELS.filter((label) => title.includes(label));

const HexagramForceGlyph: React.FC<{ force: HexagramForce }> = ({ force }) => {
  switch (force) {
    case '天':
      return (
        <div className="flex flex-col gap-1.5">
          <div className="h-[3px] w-10 bg-white" />
          <div className="h-[3px] w-8 bg-white" />
          <div className="h-[3px] w-10 bg-white" />
        </div>
      );
    case '地':
      return (
        <div className="grid grid-cols-2 gap-1.5">
          <div className="h-3 w-3 border-2 border-white" />
          <div className="h-3 w-3 border-2 border-white" />
          <div className="h-3 w-3 border-2 border-white" />
          <div className="h-3 w-3 border-2 border-white" />
        </div>
      );
    case '雷':
      return <div className="h-10 w-10 rotate-[-18deg] border-b-[4px] border-l-[4px] border-white" />;
    case '风':
      return (
        <div className="flex flex-col gap-2">
          <div className="h-[3px] w-10 rounded-full bg-white" />
          <div className="h-[3px] w-7 rounded-full bg-white/85" />
          <div className="h-[3px] w-9 rounded-full bg-white/70" />
        </div>
      );
    case '水':
      return (
        <div className="flex flex-col gap-2">
          <div className="h-[3px] w-10 rounded-full bg-white/90" />
          <div className="h-[3px] w-10 rounded-full bg-white/75 translate-x-2" />
          <div className="h-[3px] w-10 rounded-full bg-white/90" />
        </div>
      );
    case '火':
      return <div className="h-10 w-8 rotate-45 border-[3px] border-white rounded-[30%]" />;
    case '山':
      return (
        <div className="flex items-end gap-1">
          <div className="h-0 w-0 border-b-[18px] border-l-[10px] border-r-[10px] border-b-white border-l-transparent border-r-transparent" />
          <div className="h-0 w-0 border-b-[26px] border-l-[12px] border-r-[12px] border-b-white border-l-transparent border-r-transparent" />
          <div className="h-0 w-0 border-b-[16px] border-l-[9px] border-r-[9px] border-b-white border-l-transparent border-r-transparent" />
        </div>
      );
    case '泽':
      return (
        <div className="relative h-10 w-12">
          <div className="absolute bottom-0 left-0 h-6 w-12 rounded-b-full border-b-[3px] border-white" />
          <div className="absolute bottom-2 left-2 h-5 w-8 rounded-b-full border-b-[3px] border-white/80" />
        </div>
      );
  }
};

const TarotIllustrationCard: React.FC<{ card: string; index: number }> = ({ card, index }) => {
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

const HexagramLine: React.FC<{ yang: boolean; moving: boolean }> = ({ yang, moving }) => {
  const lineClassName = moving ? 'bg-comic-accent shadow-[0_0_12px_rgba(255,106,0,0.85)]' : 'bg-white';

  if (yang) {
    return <div className={`h-3 w-full border border-black/20 ${lineClassName}`} />;
  }

  return (
    <div className="flex w-full items-center gap-3">
      <div className={`h-3 flex-1 border border-black/20 ${lineClassName}`} />
      <div className={`h-3 flex-1 border border-black/20 ${lineClassName}`} />
    </div>
  );
};

const HexagramIllustration: React.FC<{
  title: string;
  subtitle: string;
  lines: Array<{ lineNumber: number; originalBinary: 0 | 1; changedBinary: 0 | 1; isMoving: boolean }>;
  useChanged?: boolean;
}> = ({ title, subtitle, lines, useChanged = false }) => {
  const orderedLines = [...lines].sort((left, right) => right.lineNumber - left.lineNumber);
  const forces = getHexagramForces(title);

  return (
    <div className="relative overflow-hidden comic-panel border-4 border-comic-accent bg-black/90 p-4 shadow-[8px_8px_0px_rgba(0,0,0,0.55)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,106,0,0.24),transparent_38%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(0,0,0,0.5))]" />
      <div className="absolute inset-0 halftone-bg opacity-20 mix-blend-screen" />
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-black italic text-comic-accent">{title}</div>
            <div className="text-[11px] font-black uppercase tracking-[0.14em] text-white/70">{subtitle}</div>
          </div>
          <div className="border-[3px] border-black bg-comic-accent px-2 py-1 text-[10px] font-black italic uppercase tracking-[0.14em] text-black">
            {useChanged ? '变卦' : '主卦'}
          </div>
        </div>
        {forces.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {forces.slice(0, 2).map((force) => (
              <div
                key={`${title}-${force}`}
                className="flex h-14 min-w-[64px] items-center justify-center border-[3px] border-white/25 bg-black/30 px-3"
              >
                <HexagramForceGlyph force={force} />
              </div>
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-col gap-3">
          {orderedLines.map((line) => (
            <HexagramLine
              key={`${title}-${line.lineNumber}`}
              yang={useChanged ? line.changedBinary === 1 : line.originalBinary === 1}
              moving={line.isMoving}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

const getPreviousInsightPayload = (
  record: EventInsightRecord | undefined,
  currentMethod: EventInsightMethod
) => {
  if (!record) return null;

  if (currentMethod === 'tarot') {
    if (record.liuyao?.text) return { sourceMethod: 'liuyao' as const, text: record.liuyao.text };
    return null;
  }

  if (record.tarot?.text) return { sourceMethod: 'tarot' as const, text: record.tarot.text };
  return null;
};

export const Divination: React.FC = () => {
  const navigate = useNavigate();
  const isMobile = useMobile();

  // Store Mapping
  const { 
    birthDate, 
    birthTime, 
    timeUnknown,
    gender,
    sunZodiac,
    userZodiac,
    currentPlanets,
    natalPlanets,
    ascendantLongitude,
    currentHouses,
    timelineOffsetDays,
    divinationResult,
    isDivining,
    divinationMode,
    liuyaoChart,
    eventInsightHistory,
    setBaziChart,
    setLiuyaoChart,
    setDivinationResult,
    appendDivinationResult,
    setIsDivining,
    setDivinationMode,
    upsertEventInsight,
  } = useAppStore();

  // Store Mapping
  const [query, setQuery] = useState('');
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [step, setStep] = useState<'menu' | 'life' | 'tarot' | 'liuyao'>('menu');
  const [tarotStage, setTarotStage] = useState<TarotStage>('idle');
  const [liuyaoStage, setLiuyaoStage] = useState<LiuyaoStage>('idle');
  const [tarotSpread, setTarotSpread] = useState<TarotRevealCard[]>([]);
  const [liuyaoCasts, setLiuyaoCasts] = useState<LiuyaoLineCast[]>([]);
  const [previewCoinValues, setPreviewCoinValues] = useState<number[] | null>(null);
  const [isCoinAnimating, setIsCoinAnimating] = useState(false);
  const [lifeNarrativeText, setLifeNarrativeText] = useState(LIFE_BASE_PLACEHOLDER);
  const [lifeTimelineStatus, setLifeTimelineStatus] = useState<LifeTimelineStatus>('loading');
  const [lifeTimelineEntries, setLifeTimelineEntries] = useState<LifeTimelineEntry[]>([]);
  const [lifeSelectedStageIndex, setLifeSelectedStageIndex] = useState(0);
  const [lifeTimelineSupplemented, setLifeTimelineSupplemented] = useState(false);
  const lifeResponseBufferRef = useRef('');
  const lifeNarrativeRenderedRef = useRef(LIFE_BASE_PLACEHOLDER);
  const lifeTimelineRenderedCountRef = useRef(0);
  const currentAge = useMemo(() => calculateAgeFromBirthDate(birthDate), [birthDate]);

  // Divination Modes
  const divinationModes = {
    reset() {
      setStep('menu');
      setDivinationResult(null);
      setDivinationMode(null);
      setQuery('');
      setTarotStage('idle');
      setLiuyaoStage('idle');
      setTarotSpread([]);
      setLiuyaoCasts([]);
      setPreviewCoinValues(null);
      setIsCoinAnimating(false);
      setLiuyaoChart(null);
      setLifeNarrativeText(LIFE_BASE_PLACEHOLDER);
      setLifeTimelineStatus('loading');
      setLifeTimelineEntries([]);
      setLifeSelectedStageIndex(0);
      setLifeTimelineSupplemented(false);
      lifeResponseBufferRef.current = '';
      lifeNarrativeRenderedRef.current = LIFE_BASE_PLACEHOLDER;
      lifeTimelineRenderedCountRef.current = 0;
    },
  };

  // Page Effects
  useEffect(() => {
    const timer = setTimeout(() => setIsTransitioning(false), PAGE_BOOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (
      step !== 'tarot' ||
      tarotStage !== 'selecting' ||
      tarotSpread.length !== 3 ||
      tarotSpread.some((card) => !card.revealed)
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setTarotStage('revealed');
    }, TAROT_FLIP_REVEAL_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [step, tarotStage, tarotSpread]);

  // AI Request Actions
  const aiRequestActions = {
    beginRequest(nextMode: 'life' | 'tarot' | 'liuyao') {
      setDivinationResult('');
      setIsDivining(true);
      setDivinationMode(nextMode);
    },
    createStreamHandlers(onFirstChunkVisible?: () => void) {
      let streamed = false;
      let firstChunkHandled = false;

      return {
        handlers: {
          onFirstChunk: () => {
            setIsDivining(false);
            if (!firstChunkHandled) {
              firstChunkHandled = true;
              onFirstChunkVisible?.();
            }
          },
          onDelta: (delta: string) => {
            streamed = true;
            appendDivinationResult(delta);
          },
        },
        wasStreamed: () => streamed,
      };
    },
    async runLifePath() {
      setStep('life');
      aiRequestActions.beginRequest('life');
      setLifeNarrativeText(LIFE_BASE_PLACEHOLDER);
      setLifeTimelineStatus('loading');
      setLifeTimelineEntries([]);
      setLifeSelectedStageIndex(0);
      setLifeTimelineSupplemented(false);
      lifeResponseBufferRef.current = '';
      lifeNarrativeRenderedRef.current = LIFE_BASE_PLACEHOLDER;
      lifeTimelineRenderedCountRef.current = 0;

      const applyLifeTimelineState = (
        nextEntries: LifeTimelineEntry[],
        supplemented: boolean,
        status: LifeTimelineStatus = 'ready'
      ) => {
        setLifeTimelineEntries(nextEntries);
        setLifeSelectedStageIndex(getLifeTimelineIndexByAge(nextEntries, currentAge));
        setLifeTimelineSupplemented(supplemented);
        setLifeTimelineStatus(status);
      };

      let streamed = false;
      const streamHandlers = {
        onFirstChunk: () => {
          setIsDivining(false);
        },
        onDelta: (delta: string) => {
          streamed = true;
          lifeResponseBufferRef.current += delta;
          const { displayText, timelineText, hasTimelinePayload } = splitLifePathResponse(lifeResponseBufferRef.current);
          const nextNarrative = displayText || LIFE_BASE_PLACEHOLDER;

          if (lifeNarrativeRenderedRef.current !== nextNarrative) {
            lifeNarrativeRenderedRef.current = nextNarrative;
            setLifeNarrativeText(nextNarrative);
          }

          if (!hasTimelinePayload) return;
          if (!timelineText) return;
        },
      };
      const baziChart = buildBaziChart({
        birthDate,
        birthTime,
        timeUnknown,
        gender,
      });
      const astrologyContext = buildAstrologyContext({
        currentPlanets,
        natalPlanets: natalPlanets.length > 0 ? natalPlanets : currentPlanets,
        ascendantLongitude,
        currentHouses,
        sunZodiac,
        primaryZodiac: userZodiac,
        timelineOffsetDays,
      });
      setBaziChart(baziChart);
      if (import.meta.env.DEV) {
        console.info('[BaziChart]', JSON.stringify(baziChart, null, 2));
      }

      const result = await getLifePathPrediction(
        birthDate,
        baziChart.usedTime,
        sunZodiac!,
        userZodiac!,
        astrologyContext,
        baziChart,
        streamHandlers
      );

      if (!streamed) {
        lifeResponseBufferRef.current = result;
      }

      const finalResponse = lifeResponseBufferRef.current || result;
      const { displayText, timelineText, hasTimelinePayload } = splitLifePathResponse(finalResponse);
      const finalNarrative = displayText || result || LIFE_BASE_PLACEHOLDER;
      lifeNarrativeRenderedRef.current = finalNarrative;
      setLifeNarrativeText(finalNarrative);

      try {
        if (!hasTimelinePayload) {
          const fallbackEntries = buildFallbackLifeTimelineEntries(
            sunZodiac || '太阳星座',
            displayText || result || ''
          );
          const normalizedFallback = normalizeLifeTimelineEntries(fallbackEntries);
          lifeTimelineRenderedCountRef.current = LIFE_TIMELINE_STAGE_TEMPLATE.length;
          applyLifeTimelineState(normalizedFallback.entries, normalizedFallback.supplemented);
          setIsDivining(false);
          return;
        }

        const entries = parseLifeTimelineEntries(timelineText);
        const normalizedEntries = normalizeLifeTimelineEntries(entries);
        lifeTimelineRenderedCountRef.current = entries.length;
        applyLifeTimelineState(normalizedEntries.entries, normalizedEntries.supplemented);
      } catch (error) {
        console.error('[LifePathTimelineParse]', error);
        const fallbackEntries = buildFallbackLifeTimelineEntries(
          sunZodiac || '太阳星座',
          displayText || result || ''
        );
        const normalizedFallback = normalizeLifeTimelineEntries(fallbackEntries);
        lifeTimelineRenderedCountRef.current = LIFE_TIMELINE_STAGE_TEMPLATE.length;
        applyLifeTimelineState(normalizedFallback.entries, true);
      }

      setIsDivining(false);
    },
    async runTarot(cards: TarotRevealCard[]) {
      aiRequestActions.beginRequest('tarot');
      setTarotStage('reading');

      const eventKey = resolveEventHistoryKey(query, eventInsightHistory);
      const previousInsights = eventKey
        ? getPreviousInsightPayload(eventInsightHistory[eventKey], 'tarot')
        : null;
      const cardNames = cards.map((card) => card.name);
      const displayCards = cards.map((card) => `${card.name}（${card.orientation}）`);
      const tarotContext = buildTarotContext(cardNames);

      const streamState = aiRequestActions.createStreamHandlers(() => {
        setTarotStage('result');
      });
      const result = await getTarotDivination(
        query,
        sunZodiac || '未知',
        userZodiac || '未知',
        displayCards,
        tarotContext,
        previousInsights,
        streamState.handlers
      );

      if (!streamState.wasStreamed()) {
        setDivinationResult(result);
      }

      if (eventKey) {
        upsertEventInsight(eventKey, 'tarot', result);
      }

      if (!streamState.wasStreamed()) {
        setTarotStage('result');
      }
      setIsDivining(false);
    },
    async runLiuYao(chart: LiuyaoChart) {
      aiRequestActions.beginRequest('liuyao');
      setLiuyaoStage('reading');

      const eventKey = resolveEventHistoryKey(query, eventInsightHistory);
      const previousInsights = eventKey
        ? getPreviousInsightPayload(eventInsightHistory[eventKey], 'liuyao')
        : null;
      const liuyaoContext = buildLiuyaoContext(chart);
      const movingLineText = chart.movingLines.length
        ? `第${chart.movingLines.join('、')}爻动，变卦${chart.changedHexagramName}`
        : `静卦，变卦${chart.changedHexagramName}`;
      setLiuyaoChart(chart);
      if (import.meta.env.DEV) {
        console.info('[LiuyaoChart]', JSON.stringify(chart, null, 2));
      }

      const streamState = aiRequestActions.createStreamHandlers(() => {
        setLiuyaoStage('result');
      });
      const result = await getLiuYaoDivination(
        query,
        chart.mainHexagramName,
        movingLineText,
        liuyaoContext,
        previousInsights,
        streamState.handlers
      );

      if (!streamState.wasStreamed()) {
        setDivinationResult(result);
      }

      if (eventKey) {
        upsertEventInsight(eventKey, 'liuyao', result);
      }

      if (!streamState.wasStreamed()) {
        setLiuyaoStage('result');
      }
      setIsDivining(false);
    },
  };

  // Interactions
  const interactions = {
    handleBack() {
      if (step === 'menu') {
        navigate('/');
        return;
      }

      divinationModes.reset();
    },
    async handleLifePath() {
      if (!birthDate || !sunZodiac || !userZodiac) {
        alert('请先在主页输入出生信息并点击 SHOW ME！');
        navigate('/');
        return;
      }

      await aiRequestActions.runLifePath();
    },
    handleTarot() {
      if (!query) return;
      const spread = drawRandomTarotSpread(3).map((entry, index) => ({
        id: `${entry.card}-${Date.now()}-${index}`,
        name: entry.card,
        orientation: entry.orientation,
        revealed: false,
      })) satisfies TarotRevealCard[];

      setStep('tarot');
      setDivinationResult(null);
      setDivinationMode('tarot');
      setTarotStage('selecting');
      setTarotSpread(spread);
    },
    handleTarotReveal(cardId: string) {
      if (tarotStage !== 'selecting') return;

      setTarotSpread((current) => {
        return current.map((card) =>
          card.id === cardId && !card.revealed ? { ...card, revealed: true } : card
        );
      });
    },
    async handleTarotRead() {
      if (tarotSpread.length !== 3 || tarotSpread.some((card) => !card.revealed)) return;
      await aiRequestActions.runTarot(tarotSpread);
    },
    handleLiuYao() {
      if (!query) return;
      setStep('liuyao');
      setDivinationResult(null);
      setDivinationMode('liuyao');
      setLiuyaoStage('casting');
      setLiuyaoCasts([]);
      setPreviewCoinValues(null);
      setIsCoinAnimating(false);
      setLiuyaoChart(null);
    },
    async handleLiuYaoToss() {
      if (liuyaoStage !== 'casting' || isCoinAnimating || liuyaoCasts.length >= 6) return;

      const lineCast = generateCoinLineCast(liuyaoCasts.length + 1);
      setIsCoinAnimating(true);
      setPreviewCoinValues(null);
      await wait(COIN_TOSS_REVEAL_MS);

      const nextCasts = [...liuyaoCasts, lineCast];
      setPreviewCoinValues(lineCast.coinValues ?? null);
      setLiuyaoCasts(nextCasts);
      setIsCoinAnimating(false);

      if (nextCasts.length === 6) {
        const chart = buildLiuyaoChartFromLines(nextCasts, 'coins');
        setLiuyaoChart(chart);
        setLiuyaoStage('ready');
      }
    },
    async handleLiuYaoRead() {
      if (!liuyaoChart) return;
      await aiRequestActions.runLiuYao(liuyaoChart);
    },
    handleLifeAgeChange(index: number) {
      setLifeSelectedStageIndex(index);
    },
    handleQueryChange(value: string) {
      setQuery(value);
    },
  };

  // UI Composition
  if (isTransitioning) {
    return (
      <div className="flex items-center justify-center w-screen h-screen bg-comic-black">
        <h1 className="text-6xl text-white chromatic-aberration font-bangers animate-pulse italic">
          SYNCING DIMENSIONS...
        </h1>
      </div>
    );
  }

  return (
    <div className={`relative w-screen h-screen text-white overflow-hidden flex flex-col ${isMobile ? 'p-3 pt-4' : 'p-6'}`}>
      <div className="absolute inset-0" style={DIVINATION_BACKGROUND_STYLE} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_14%_40%,rgba(255,255,255,0.58),rgba(255,255,255,0.08)_16%,rgba(12,12,18,0.34)_34%,rgba(6,6,10,0.78)_76%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(98,214,255,0.26)_0%,rgba(255,255,255,0.08)_18%,rgba(8,6,16,0.22)_42%,rgba(7,6,12,0.62)_100%)]" />
      <div className="absolute inset-0 halftone-bg opacity-25 mix-blend-screen" />
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(180deg,rgba(0,0,0,0.22)_0%,rgba(0,0,0,0.12)_26%,rgba(0,0,0,0.56)_100%)]" />

      {/* Header */}
      <div className={`relative z-10 flex justify-between items-center ${isMobile ? 'mb-3' : 'mb-8'}`}>
        <button 
          onClick={interactions.handleBack}
          className={`flex items-center gap-2 text-white hover:text-comic-accent transition-colors stepped-transition group bg-black/55 border-[3px] border-black shadow-[5px_5px_0px_#000] ${
            isMobile ? 'px-2.5 py-1.5' : 'px-3 py-2'
          }`}
        >
          <ArrowLeft className={`${isMobile ? 'w-5 h-5' : 'w-6 h-6'} group-hover:-translate-x-1 transition-transform`} />
          <span className={`font-black uppercase tracking-widest ${isMobile ? 'text-xs' : 'text-sm'}`}>BACK</span>
        </button>
      </div>

      <div
        className={`relative z-10 flex-1 flex min-h-0 flex-col items-center ${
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
          <div className={`grid grid-cols-1 xl:grid-cols-2 w-full max-w-5xl items-stretch ${
            isMobile ? 'gap-4 px-0 pb-4' : 'gap-6 px-2 lg:px-10 translate-y-8'
          }`}>
            {/* Life Path Option */}
            <div 
              onClick={interactions.handleLifePath}
              className={`relative overflow-hidden comic-panel cursor-pointer hover:scale-[1.03] transition-transform stepped-transition border-4 border-white group bg-[linear-gradient(140deg,rgba(255,255,255,0.2)_0%,rgba(255,245,255,0.14)_18%,rgba(126,80,255,0.22)_42%,rgba(10,8,20,0.94)_100%)] shadow-[18px_18px_0px_rgba(10,10,18,0.68)] before:absolute before:inset-y-0 before:left-0 before:w-[44%] before:bg-[linear-gradient(90deg,rgba(255,255,255,0.52),rgba(255,255,255,0.12)_52%,transparent)] after:absolute after:inset-0 after:bg-[radial-gradient(circle_at_12%_36%,rgba(145,225,255,0.42),transparent_34%)] ${
                isMobile ? 'min-h-[220px] p-5' : 'min-h-[320px] p-7 lg:p-8'
              }`}
            >
              <div className="relative z-10 flex h-full flex-col">
                <History className={`${isMobile ? 'w-10 h-10 mb-3' : 'w-12 h-12 mb-4'} text-comic-accent drop-shadow-[0_0_14px_rgba(255,255,255,0.42)]`} />
                <h2 className={`${isMobile ? 'text-[32px] leading-tight mb-2' : 'text-2xl lg:text-3xl mb-3'} font-black uppercase italic text-white drop-shadow-[0_3px_10px_rgba(255,255,255,0.18)]`}>人生轨迹预测</h2>
                <p className={`${isMobile ? 'text-[15px] max-w-none' : 'text-sm lg:text-base max-w-md'} text-white/78 leading-relaxed`}>
                  结合星盘与八字，解析你的多重宇宙生命蓝图。
                </p>
                <div className={`mt-auto flex justify-end ${isMobile ? 'pt-4' : 'pt-8'}`}>
                  <Play className={`${isMobile ? 'w-6 h-6 opacity-70' : 'w-8 h-8 opacity-0 group-hover:opacity-100'} text-white transition-opacity`} />
                </div>
              </div>
            </div>

            {/* Specific Event Option */}
            <div className={`relative overflow-hidden comic-panel border-4 border-white bg-[linear-gradient(145deg,rgba(255,255,255,0.14)_0%,rgba(255,181,116,0.12)_18%,rgba(22,16,32,0.88)_56%,rgba(8,6,14,0.96)_100%)] shadow-[14px_18px_0px_rgba(5,5,10,0.72)] before:absolute before:inset-y-0 before:left-0 before:w-[30%] before:bg-[linear-gradient(90deg,rgba(255,255,255,0.24),transparent)] after:absolute after:inset-0 after:bg-[radial-gradient(circle_at_4%_40%,rgba(255,255,255,0.16),transparent_26%)] ${
              isMobile ? 'min-h-[250px] p-5' : 'min-h-[320px] p-7 lg:p-8'
            }`}>
              <div className="relative z-10 flex h-full flex-col">
                <Zap className={`${isMobile ? 'w-10 h-10 mb-3' : 'w-12 h-12 mb-4'} text-comic-violet drop-shadow-[0_0_10px_rgba(255,255,255,0.16)]`} />
                <h2 className={`${isMobile ? 'text-[32px] leading-tight mb-2' : 'text-2xl lg:text-3xl mb-3'} font-black uppercase italic text-white`}>具体算一件事</h2>
                <input 
                  value={query}
                  onChange={(e) => interactions.handleQueryChange(e.target.value)}
                  placeholder="在此输入你想占算的内容..."
                  className={`w-full bg-white border-[4px] border-black text-black font-black italic placeholder:text-black/45 placeholder:font-bold focus:outline-none focus:ring-4 focus:ring-comic-accent shadow-[6px_6px_0px_#000] ${
                    isMobile ? 'mt-3 p-3 text-sm' : 'mt-4 p-3 text-base'
                  }`}
                />
                <div className={`grid mt-auto ${isMobile ? 'grid-cols-1 gap-3 pt-4' : 'grid-cols-2 gap-4 pt-6'}`}>
                  <button 
                    onClick={interactions.handleTarot}
                    className={`bg-comic-violet font-black italic uppercase hover:bg-white hover:text-black transition-colors ${
                      isMobile ? 'p-3 text-sm' : 'p-2 text-xs'
                    }`}
                  >
                    星座塔罗
                  </button>
                  <button 
                    onClick={interactions.handleLiuYao}
                    className={`bg-comic-accent font-black italic uppercase hover:bg-white hover:text-black transition-colors text-black ${
                      isMobile ? 'p-3 text-sm' : 'p-2 text-xs'
                    }`}
                  >
                    量子六爻
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Life Path Result */}
        {step === 'life' && (
          <div className={`relative z-10 w-full max-w-6xl animate-fade-in ${isMobile ? 'pb-4' : ''}`}>
            <div className={`grid ${isMobile ? 'gap-4' : 'gap-6'}`}>
              <div className="relative overflow-hidden comic-panel border-4 border-white bg-black/90 shadow-[16px_16px_0px_rgba(0,0,0,0.62)]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_16%_18%,rgba(255,93,162,0.18),transparent_28%),radial-gradient(circle_at_84%_16%,rgba(98,214,255,0.18),transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(0,0,0,0.62))]" />
                <div className="absolute inset-0 halftone-bg opacity-20 mix-blend-screen" />
                <div className={`relative z-10 flex h-full flex-col ${isMobile ? 'min-h-[180px] max-h-[32vh]' : 'max-h-[24vh]'}`}>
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
                </div>
              </div>

              <LifeTimelinePanel
                entries={lifeTimelineEntries}
                status={lifeTimelineStatus}
                selectedIndex={lifeSelectedStageIndex}
                currentAge={currentAge}
                onIndexChange={interactions.handleLifeAgeChange}
                showSupplementBadge={lifeTimelineSupplemented}
              />
            </div>
          </div>
        )}

        {/* Tarot Ritual & Result */}
        {step === 'tarot' && (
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
                      onClick={() => interactions.handleTarotReveal(card.id)}
                      index={index}
                    />
                  ))}
                </div>

                {tarotStage === 'revealed' && (
                  <div className={`${isMobile ? 'mt-5' : 'mt-8'} flex justify-center`}>
                    <NeonButton
                      onClick={interactions.handleTarotRead}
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
                  <div className={`${isMobile ? 'w-32 h-32' : 'w-48 h-48'} rounded-full bg-gradient-to-t from-comic-violet to-comic-accent animate-pulse blur-xl opacity-50 absolute inset-0`}></div>
                  <div className={`${isMobile ? 'w-32 h-32' : 'w-48 h-48'} rounded-full border-4 border-white relative flex items-center justify-center overflow-hidden`}>
                    <div className="absolute inset-0 halftone-bg opacity-30"></div>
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
        )}

        {/* Liu Yao Ritual & Result */}
        {step === 'liuyao' && (
          <div className={`w-full max-w-6xl flex flex-col items-center ${isMobile ? 'gap-4' : 'gap-6'}`}>
            {(liuyaoStage === 'casting' || liuyaoStage === 'ready') && (
              <>
                <CoinToss
                  casts={liuyaoCasts}
                  previewCoinValues={previewCoinValues}
                  isAnimating={isCoinAnimating}
                  onToss={interactions.handleLiuYaoToss}
                  readyForReading={liuyaoStage === 'ready'}
                  onRead={interactions.handleLiuYaoRead}
                />

                {liuyaoStage === 'ready' && liuyaoChart && (
                  <div className="w-full grid grid-cols-1 gap-4 md:grid-cols-2">
                    <HexagramIllustration
                      title={liuyaoChart.mainHexagramName}
                      subtitle={`世${liuyaoChart.shiLine} 应${liuyaoChart.yingLine} / ${liuyaoChart.palace}宫`}
                      lines={liuyaoChart.originalLines}
                    />
                    <HexagramIllustration
                      title={liuyaoChart.changedHexagramName}
                      subtitle={`动爻 ${liuyaoChart.movingLines.length ? liuyaoChart.movingLines.join('、') : '静卦'}`}
                      lines={liuyaoChart.originalLines}
                      useChanged
                    />
                  </div>
                )}
              </>
            )}

            {liuyaoStage === 'reading' && (
              <div className={`flex flex-col items-center ${isMobile ? 'gap-6' : 'gap-12'}`}>
                <div className={`grid grid-cols-3 ${isMobile ? 'gap-3' : 'gap-8'}`}>
                  {[1, 2, 3].map((index) => (
                    <div
                      key={index}
                      className={`${isMobile ? 'w-14 h-14 text-lg' : 'w-20 h-20 text-2xl'} rounded-full border-4 border-white flex items-center justify-center bg-black animate-bounce`}
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <span className="font-black italic">通</span>
                    </div>
                  ))}
                </div>
                <p className={`${isMobile ? 'text-base text-center' : 'text-xl'} font-black italic glitch-text`} data-text="正在推演完整卦解...">正在推演完整卦解...</p>
              </div>
            )}

            {liuyaoStage === 'result' && (
              <div className={`relative z-10 comic-panel bg-black/90 border-4 border-white overflow-hidden w-full shadow-[16px_16px_0px_rgba(0,0,0,0.62)] ${isMobile ? 'max-h-[82vh]' : 'max-h-[80vh]'}`}>
                <div className={`shrink-0 border-b-4 border-comic-accent ${isMobile ? 'px-4 pb-3 pt-4' : 'px-8 pb-4 pt-8'}`}>
                  <h2 className={`${isMobile ? 'text-xl leading-tight' : 'text-3xl'} font-black italic uppercase text-comic-accent text-black bg-white inline-block px-2`}>// 六爻量子解析 //</h2>
                  <p className="text-xs text-gray-500 mt-2 font-mono text-white">QUERY: {query}</p>
                </div>
                <div className={`overflow-y-auto custom-scrollbar ${isMobile ? 'max-h-[calc(82vh-8.5rem)] px-4 py-4 pr-3' : 'max-h-[calc(80vh-13rem)] px-8 py-6 pr-5'}`}>
                  {liuyaoChart && (
                    <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <HexagramIllustration
                        title={liuyaoChart.mainHexagramName}
                        subtitle={`世${liuyaoChart.shiLine} 应${liuyaoChart.yingLine} / ${liuyaoChart.palace}宫`}
                        lines={liuyaoChart.originalLines}
                      />
                      <HexagramIllustration
                        title={liuyaoChart.changedHexagramName}
                        subtitle={`动爻 ${liuyaoChart.movingLines.length ? liuyaoChart.movingLines.join('、') : '静卦'}`}
                        lines={liuyaoChart.originalLines}
                        useChanged
                      />
                    </div>
                  )}
                  <div className={`${isMobile ? 'text-sm leading-7' : 'text-lg leading-relaxed'} whitespace-pre-wrap font-bold`}>
                    {divinationResult}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Footer Info */}
      {step === 'menu' && !isMobile && (
        <div className="relative z-10 mt-8 flex gap-4 text-xs font-mono text-white/70 bg-black/45 px-4 py-2 border-[3px] border-black shadow-[5px_5px_0px_#000] w-fit">
          <span>// BIRTH: {birthDate || 'N/A'}</span>
          <span>// SUN: {sunZodiac || 'N/A'}</span>
          <span>// RISING: {userZodiac || 'N/A'}</span>
          <span className="text-comic-accent animate-pulse">// SYSTEM READY</span>
        </div>
      )}
    </div>
  );
};
