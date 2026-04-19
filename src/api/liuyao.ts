// 六爻起卦引擎

import { getBaziDayBranchByDate, getBaziMonthBranchByDate, type WuXing } from './bazi.ts';

export type LiuyaoMethod = 'coins' | 'yarrow';
export type LiuyaoLineValue = 6 | 7 | 8 | 9;
export type LiuyaoLineType = '老阴' | '少阳' | '少阴' | '老阳';
export type Liuqin = '兄弟' | '子孙' | '妻财' | '官鬼' | '父母';

export interface LiuyaoLineCast {
  lineNumber: number;
  value: LiuyaoLineValue;
  lineType: LiuyaoLineType;
  originalBinary: 0 | 1;
  changedBinary: 0 | 1;
  isMoving: boolean;
  symbol: string;
  changedSymbol: string;
  najiaGan: string;
  najiaZhi: string;
  wangshuai: string;
  coinValues?: number[];
}

export interface LiuyaoLineRelation {
  lineNumber: number;
  earthlyBranch: string;
  element: WuXing;
  relation: Liuqin;
  isShi: boolean;
  isYing: boolean;
}

export interface LiuyaoChart {
  method: LiuyaoMethod;
  timestamp: string;
  monthBranch: string;
  dayBranch: string;
  mainHexagramName: string;
  changedHexagramName: string;
  palace: string;
  palaceElement: WuXing;
  movingLines: number[];
  shiLine: number;
  yingLine: number;
  originalLines: LiuyaoLineCast[];
  relations: LiuyaoLineRelation[];
}

export interface CoinLineCastResult {
  value: LiuyaoLineValue;
  coinValues: number[];
}

interface TrigramMeta {
  key: string;
  title: string;
  element: WuXing;
  lines: [0 | 1, 0 | 1, 0 | 1];
  lowerBranches: [string, string, string];
  upperBranches: [string, string, string];
}

interface HexagramMeta {
  name: string;
  upper: string;
  lower: string;
  palace: string;
  palaceOrder: number;
}

interface NajiaAssignment {
  najiaGan: string;
  najiaZhi: string;
}

const SHI_YING_BY_PALACE_ORDER: Record<number, { shi: number; ying: number }> = {
  0: { shi: 6, ying: 3 },
  1: { shi: 1, ying: 4 },
  2: { shi: 2, ying: 5 },
  3: { shi: 3, ying: 6 },
  4: { shi: 4, ying: 1 },
  5: { shi: 5, ying: 2 },
  6: { shi: 4, ying: 1 },
  7: { shi: 3, ying: 6 },
};

const BRANCH_ELEMENT: Record<string, WuXing> = {
  子: 'water',
  丑: 'earth',
  寅: 'wood',
  卯: 'wood',
  辰: 'earth',
  巳: 'fire',
  午: 'fire',
  未: 'earth',
  申: 'metal',
  酉: 'metal',
  戌: 'earth',
  亥: 'water',
};

const TRIGRAMS: TrigramMeta[] = [
  { key: '乾', title: '乾', element: 'metal', lines: [1, 1, 1], lowerBranches: ['子', '寅', '辰'], upperBranches: ['午', '申', '戌'] },
  { key: '兑', title: '兑', element: 'metal', lines: [1, 1, 0], lowerBranches: ['巳', '卯', '丑'], upperBranches: ['亥', '酉', '未'] },
  { key: '离', title: '离', element: 'fire', lines: [1, 0, 1], lowerBranches: ['卯', '丑', '亥'], upperBranches: ['酉', '未', '巳'] },
  { key: '震', title: '震', element: 'wood', lines: [1, 0, 0], lowerBranches: ['子', '寅', '辰'], upperBranches: ['午', '申', '戌'] },
  { key: '巽', title: '巽', element: 'wood', lines: [0, 1, 1], lowerBranches: ['丑', '亥', '酉'], upperBranches: ['未', '巳', '卯'] },
  { key: '坎', title: '坎', element: 'water', lines: [0, 1, 0], lowerBranches: ['寅', '辰', '午'], upperBranches: ['申', '戌', '子'] },
  { key: '艮', title: '艮', element: 'earth', lines: [0, 0, 1], lowerBranches: ['辰', '午', '申'], upperBranches: ['戌', '子', '寅'] },
  { key: '坤', title: '坤', element: 'earth', lines: [0, 0, 0], lowerBranches: ['未', '巳', '卯'], upperBranches: ['丑', '亥', '酉'] },
];

const HEXAGRAMS: HexagramMeta[] = [
  { name: '乾为天', upper: '乾', lower: '乾', palace: '乾', palaceOrder: 0 },
  { name: '天风姤', upper: '乾', lower: '巽', palace: '乾', palaceOrder: 1 },
  { name: '天山遁', upper: '乾', lower: '艮', palace: '乾', palaceOrder: 2 },
  { name: '天地否', upper: '乾', lower: '坤', palace: '乾', palaceOrder: 3 },
  { name: '风地观', upper: '巽', lower: '坤', palace: '乾', palaceOrder: 4 },
  { name: '山地剥', upper: '艮', lower: '坤', palace: '乾', palaceOrder: 5 },
  { name: '火地晋', upper: '离', lower: '坤', palace: '乾', palaceOrder: 6 },
  { name: '火天大有', upper: '离', lower: '乾', palace: '乾', palaceOrder: 7 },

  { name: '兑为泽', upper: '兑', lower: '兑', palace: '兑', palaceOrder: 0 },
  { name: '泽水困', upper: '兑', lower: '坎', palace: '兑', palaceOrder: 1 },
  { name: '泽地萃', upper: '兑', lower: '坤', palace: '兑', palaceOrder: 2 },
  { name: '泽山咸', upper: '兑', lower: '艮', palace: '兑', palaceOrder: 3 },
  { name: '水山蹇', upper: '坎', lower: '艮', palace: '兑', palaceOrder: 4 },
  { name: '地山谦', upper: '坤', lower: '艮', palace: '兑', palaceOrder: 5 },
  { name: '雷山小过', upper: '震', lower: '艮', palace: '兑', palaceOrder: 6 },
  { name: '雷泽归妹', upper: '震', lower: '兑', palace: '兑', palaceOrder: 7 },

  { name: '离为火', upper: '离', lower: '离', palace: '离', palaceOrder: 0 },
  { name: '火山旅', upper: '离', lower: '艮', palace: '离', palaceOrder: 1 },
  { name: '火风鼎', upper: '离', lower: '巽', palace: '离', palaceOrder: 2 },
  { name: '火水未济', upper: '离', lower: '坎', palace: '离', palaceOrder: 3 },
  { name: '山水蒙', upper: '艮', lower: '坎', palace: '离', palaceOrder: 4 },
  { name: '风水涣', upper: '巽', lower: '坎', palace: '离', palaceOrder: 5 },
  { name: '天水讼', upper: '乾', lower: '坎', palace: '离', palaceOrder: 6 },
  { name: '天火同人', upper: '乾', lower: '离', palace: '离', palaceOrder: 7 },

  { name: '震为雷', upper: '震', lower: '震', palace: '震', palaceOrder: 0 },
  { name: '雷地豫', upper: '震', lower: '坤', palace: '震', palaceOrder: 1 },
  { name: '雷水解', upper: '震', lower: '坎', palace: '震', palaceOrder: 2 },
  { name: '雷风恒', upper: '震', lower: '巽', palace: '震', palaceOrder: 3 },
  { name: '地风升', upper: '坤', lower: '巽', palace: '震', palaceOrder: 4 },
  { name: '水风井', upper: '坎', lower: '巽', palace: '震', palaceOrder: 5 },
  { name: '泽风大过', upper: '兑', lower: '巽', palace: '震', palaceOrder: 6 },
  { name: '泽雷随', upper: '兑', lower: '震', palace: '震', palaceOrder: 7 },

  { name: '巽为风', upper: '巽', lower: '巽', palace: '巽', palaceOrder: 0 },
  { name: '风天小畜', upper: '巽', lower: '乾', palace: '巽', palaceOrder: 1 },
  { name: '风火家人', upper: '巽', lower: '离', palace: '巽', palaceOrder: 2 },
  { name: '风雷益', upper: '巽', lower: '震', palace: '巽', palaceOrder: 3 },
  { name: '天雷无妄', upper: '乾', lower: '震', palace: '巽', palaceOrder: 4 },
  { name: '火雷噬嗑', upper: '离', lower: '震', palace: '巽', palaceOrder: 5 },
  { name: '山雷颐', upper: '艮', lower: '震', palace: '巽', palaceOrder: 6 },
  { name: '山风蛊', upper: '艮', lower: '巽', palace: '巽', palaceOrder: 7 },

  { name: '坎为水', upper: '坎', lower: '坎', palace: '坎', palaceOrder: 0 },
  { name: '水泽节', upper: '坎', lower: '兑', palace: '坎', palaceOrder: 1 },
  { name: '水雷屯', upper: '坎', lower: '震', palace: '坎', palaceOrder: 2 },
  { name: '水火既济', upper: '坎', lower: '离', palace: '坎', palaceOrder: 3 },
  { name: '泽火革', upper: '兑', lower: '离', palace: '坎', palaceOrder: 4 },
  { name: '雷火丰', upper: '震', lower: '离', palace: '坎', palaceOrder: 5 },
  { name: '地火明夷', upper: '坤', lower: '离', palace: '坎', palaceOrder: 6 },
  { name: '地水师', upper: '坤', lower: '坎', palace: '坎', palaceOrder: 7 },

  { name: '艮为山', upper: '艮', lower: '艮', palace: '艮', palaceOrder: 0 },
  { name: '山火贲', upper: '艮', lower: '离', palace: '艮', palaceOrder: 1 },
  { name: '山天大畜', upper: '艮', lower: '乾', palace: '艮', palaceOrder: 2 },
  { name: '山泽损', upper: '艮', lower: '兑', palace: '艮', palaceOrder: 3 },
  { name: '火泽睽', upper: '离', lower: '兑', palace: '艮', palaceOrder: 4 },
  { name: '天泽履', upper: '乾', lower: '兑', palace: '艮', palaceOrder: 5 },
  { name: '风泽中孚', upper: '巽', lower: '兑', palace: '艮', palaceOrder: 6 },
  { name: '风山渐', upper: '巽', lower: '艮', palace: '艮', palaceOrder: 7 },

  { name: '坤为地', upper: '坤', lower: '坤', palace: '坤', palaceOrder: 0 },
  { name: '地雷复', upper: '坤', lower: '震', palace: '坤', palaceOrder: 1 },
  { name: '地泽临', upper: '坤', lower: '兑', palace: '坤', palaceOrder: 2 },
  { name: '地天泰', upper: '坤', lower: '乾', palace: '坤', palaceOrder: 3 },
  { name: '雷天大壮', upper: '震', lower: '乾', palace: '坤', palaceOrder: 4 },
  { name: '泽天夬', upper: '兑', lower: '乾', palace: '坤', palaceOrder: 5 },
  { name: '水天需', upper: '坎', lower: '乾', palace: '坤', palaceOrder: 6 },
  { name: '水地比', upper: '坎', lower: '坤', palace: '坤', palaceOrder: 7 },
];

const TRIGRAM_BY_LINES = new Map(TRIGRAMS.map((trigram) => [trigram.lines.join(''), trigram]));
const HEXAGRAM_BY_PAIR = new Map(HEXAGRAMS.map((item) => [`${item.upper}|${item.lower}`, item]));
const TRIGRAM_ELEMENT_BY_KEY = new Map(TRIGRAMS.map((trigram) => [trigram.key, trigram.element]));

/**
 * 八宫首卦纳甲基础表
 * - 首卦（八纯卦）按内外卦分别装配天干。
 * - 非首卦本轮先留空，便于后续继续扩展游魂、归魂等完整规则。
 */
const TRIGRAM_NAJIA_STEMS: Record<string, { lower: string; upper: string }> = {
  乾: { lower: '甲', upper: '壬' },
  兑: { lower: '丁', upper: '丁' },
  离: { lower: '己', upper: '己' },
  震: { lower: '庚', upper: '庚' },
  巽: { lower: '辛', upper: '辛' },
  坎: { lower: '戊', upper: '戊' },
  艮: { lower: '丙', upper: '丙' },
  坤: { lower: '乙', upper: '癸' },
};

const isGenerating = (from: WuXing, to: WuXing) => {
  const cycle: Record<WuXing, WuXing> = {
    wood: 'fire',
    fire: 'earth',
    earth: 'metal',
    metal: 'water',
    water: 'wood',
  };
  return cycle[from] === to;
};

const isControlling = (from: WuXing, to: WuXing) => {
  const cycle: Record<WuXing, WuXing> = {
    wood: 'earth',
    fire: 'metal',
    earth: 'water',
    metal: 'wood',
    water: 'fire',
  };
  return cycle[from] === to;
};

const getLiuqin = (palaceElement: WuXing, lineElement: WuXing): Liuqin => {
  if (palaceElement === lineElement) return '兄弟';
  if (isGenerating(palaceElement, lineElement)) return '子孙';
  if (isControlling(palaceElement, lineElement)) return '妻财';
  if (isControlling(lineElement, palaceElement)) return '官鬼';
  return '父母';
};

const getLineType = (value: LiuyaoLineValue): LiuyaoLineType => {
  if (value === 6) return '老阴';
  if (value === 7) return '少阳';
  if (value === 8) return '少阴';
  return '老阳';
};

const getLineSymbols = (value: LiuyaoLineValue) => {
  const originalBinary = value === 7 || value === 9 ? 1 : 0;
  const changedBinary = value === 6 ? 1 : value === 9 ? 0 : originalBinary;
  return {
    originalBinary: originalBinary as 0 | 1,
    changedBinary: changedBinary as 0 | 1,
    symbol: originalBinary === 1 ? '⚊' : '⚋',
    changedSymbol: changedBinary === 1 ? '⚊' : '⚋',
    isMoving: value === 6 || value === 9,
  };
};

const getHexagramMetaByLines = (lines: Array<0 | 1>) => {
  const lowerKey = lines.slice(0, 3).join('');
  const upperKey = lines.slice(3, 6).join('');
  const lowerTrigram = TRIGRAM_BY_LINES.get(lowerKey);
  const upperTrigram = TRIGRAM_BY_LINES.get(upperKey);

  if (!lowerTrigram || !upperTrigram) {
    throw new Error(`无法识别卦象：${lines.join('')}`);
  }

  const hexagram = HEXAGRAM_BY_PAIR.get(`${upperTrigram.key}|${lowerTrigram.key}`);
  if (!hexagram) {
    throw new Error(`无法匹配六十四卦：${upperTrigram.key}|${lowerTrigram.key}`);
  }

  return {
    hexagram,
    lowerTrigram,
    upperTrigram,
  };
};

const randomBucket = (randomSource: () => number, bucketCount: number) =>
  Math.floor(randomSource() * bucketCount);

const generateCoinLine = (randomSource: () => number): CoinLineCastResult => {
  // Use 8 equiprobable buckets to map exact three-coin outcomes:
  // 000 => 6, 001/010/100 => 7, 011/101/110 => 8, 111 => 9.
  const bucket = randomBucket(randomSource, 8);
  const coinValues = [0, 1, 2].map((bitIndex) => (((bucket >> bitIndex) & 1) === 1 ? 3 : 2));
  const total = coinValues.reduce((sum, value) => sum + value, 0) as LiuyaoLineValue;
  return { value: total, coinValues };
};

const generateYarrowLine = (randomSource: () => number): { value: LiuyaoLineValue } => {
  // 16 equiprobable buckets preserve the classic yarrow distribution:
  // 6: 1/16, 7: 5/16, 8: 7/16, 9: 3/16.
  const bucket = randomBucket(randomSource, 16);
  if (bucket < 1) return { value: 6 };
  if (bucket < 6) return { value: 7 };
  if (bucket < 13) return { value: 8 };
  return { value: 9 };
};

const buildLineCast = (
  lineNumber: number,
  value: LiuyaoLineValue,
  coinValues?: number[]
): LiuyaoLineCast => {
  const symbolState = getLineSymbols(value);
  return {
    lineNumber,
    value,
    lineType: getLineType(value),
    originalBinary: symbolState.originalBinary,
    changedBinary: symbolState.changedBinary,
    isMoving: symbolState.isMoving,
    symbol: symbolState.symbol,
    changedSymbol: symbolState.changedSymbol,
    najiaGan: '',
    najiaZhi: '',
    wangshuai: '',
    coinValues,
  } satisfies LiuyaoLineCast;
};

const buildLineCasts = (method: LiuyaoMethod, randomSource: () => number): LiuyaoLineCast[] => {
  return Array.from({ length: 6 }, (_, index) => {
    if (method === 'coins') {
      const result = generateCoinLine(randomSource);
      return buildLineCast(index + 1, result.value, result.coinValues);
    }

    const result = generateYarrowLine(randomSource);
    return buildLineCast(index + 1, result.value);
  });
};

const buildLineRelations = (
  lowerTrigram: TrigramMeta,
  upperTrigram: TrigramMeta,
  palace: string,
  shiLine: number,
  yingLine: number
): LiuyaoLineRelation[] => {
  const palaceElement = TRIGRAM_ELEMENT_BY_KEY.get(palace);
  if (!palaceElement) {
    throw new Error(`未知卦宫：${palace}`);
  }

  const branches = [...lowerTrigram.lowerBranches, ...upperTrigram.upperBranches];
  return branches.map((earthlyBranch, index) => {
    const lineNumber = index + 1;
    const element = BRANCH_ELEMENT[earthlyBranch];
    return {
      lineNumber,
      earthlyBranch,
      element,
      relation: getLiuqin(palaceElement, element),
      isShi: lineNumber === shiLine,
      isYing: lineNumber === yingLine,
    };
  });
};

const getMonthWangshuai = (monthElement: WuXing, lineElement: WuXing) => {
  if (monthElement === lineElement) return '旺';
  if (isGenerating(monthElement, lineElement)) return '相';
  if (isGenerating(lineElement, monthElement)) return '休';
  if (isControlling(lineElement, monthElement)) return '囚';
  return '死';
};

const getDayEffect = (dayElement: WuXing, lineElement: WuXing) => {
  if (dayElement === lineElement) return '比和';
  if (isGenerating(dayElement, lineElement)) return '生';
  if (isControlling(dayElement, lineElement)) return '克';
  return '比和';
};

const buildNajiaAssignments = (
  hexagram: HexagramMeta,
  lowerTrigram: TrigramMeta,
  upperTrigram: TrigramMeta
): NajiaAssignment[] => {
  if (hexagram.palaceOrder !== 0) {
    return Array.from({ length: 6 }, () => ({
      najiaGan: '',
      najiaZhi: '',
    }));
  }

  const lowerStemConfig = TRIGRAM_NAJIA_STEMS[lowerTrigram.key];
  const upperStemConfig = TRIGRAM_NAJIA_STEMS[upperTrigram.key];

  return [
    ...lowerTrigram.lowerBranches.map((branch) => ({
      najiaGan: lowerStemConfig?.lower ?? '',
      najiaZhi: branch,
    })),
    ...upperTrigram.upperBranches.map((branch) => ({
      najiaGan: upperStemConfig?.upper ?? '',
      najiaZhi: branch,
    })),
  ];
};

const buildAnnotatedLines = (
  originalLines: LiuyaoLineCast[],
  najiaAssignments: NajiaAssignment[],
  monthBranch: string,
  dayBranch: string
) => {
  const monthElement = BRANCH_ELEMENT[monthBranch];
  const dayElement = BRANCH_ELEMENT[dayBranch];

  return originalLines.map((line, index) => {
    const najia = najiaAssignments[index] ?? { najiaGan: '', najiaZhi: '' };
    const lineElement = najia.najiaZhi ? BRANCH_ELEMENT[najia.najiaZhi] : undefined;
    const wangshuai = lineElement && monthElement && dayElement
      ? `月建${getMonthWangshuai(monthElement, lineElement)} / 日辰${getDayEffect(dayElement, lineElement)}`
      : '';

    return {
      ...line,
      najiaGan: najia.najiaGan,
      najiaZhi: najia.najiaZhi,
      wangshuai,
    } satisfies LiuyaoLineCast;
  });
};

export const generateCoinLineCast = (
  lineNumber: number,
  randomSource: () => number = Math.random
): LiuyaoLineCast => {
  const result = generateCoinLine(randomSource);
  return buildLineCast(lineNumber, result.value, result.coinValues);
};

export const buildLiuyaoChartFromLines = (
  originalLines: LiuyaoLineCast[],
  method: LiuyaoMethod = 'coins',
  timestamp: Date | string = new Date()
): LiuyaoChart => {
  if (originalLines.length !== 6) {
    throw new Error(`六爻起卦必须提供 6 条爻，当前为 ${originalLines.length} 条`);
  }

  const resolvedDate = timestamp instanceof Date ? new Date(timestamp) : new Date(timestamp);
  const originalBinary = originalLines.map((line) => line.originalBinary);
  const changedBinary = originalLines.map((line) => line.changedBinary);

  const mainMeta = getHexagramMetaByLines(originalBinary);
  const changedMeta = getHexagramMetaByLines(changedBinary);
  const movingLines = originalLines.filter((line) => line.isMoving).map((line) => line.lineNumber);
  const shiYing = SHI_YING_BY_PALACE_ORDER[mainMeta.hexagram.palaceOrder];
  const monthBranch = getBaziMonthBranchByDate(resolvedDate);
  const dayBranch = getBaziDayBranchByDate(resolvedDate);
  const najiaAssignments = buildNajiaAssignments(
    mainMeta.hexagram,
    mainMeta.lowerTrigram,
    mainMeta.upperTrigram
  );
  const annotatedLines = buildAnnotatedLines(originalLines, najiaAssignments, monthBranch, dayBranch);
  const relations = buildLineRelations(
    mainMeta.lowerTrigram,
    mainMeta.upperTrigram,
    mainMeta.hexagram.palace,
    shiYing.shi,
    shiYing.ying
  );

  return {
    method,
    timestamp: resolvedDate.toISOString(),
    monthBranch,
    dayBranch,
    mainHexagramName: mainMeta.hexagram.name,
    changedHexagramName: changedMeta.hexagram.name,
    palace: `${mainMeta.hexagram.palace}宫`,
    palaceElement: mainMeta.lowerTrigram.key === mainMeta.hexagram.palace
      ? mainMeta.lowerTrigram.element
      : TRIGRAM_ELEMENT_BY_KEY.get(mainMeta.hexagram.palace) ?? mainMeta.lowerTrigram.element,
    movingLines,
    shiLine: shiYing.shi,
    yingLine: shiYing.ying,
    originalLines: annotatedLines,
    relations,
  };
};

export const buildLiuyaoChart = ({
  method = 'coins',
  randomSource = Math.random,
  timestamp = new Date(),
}: {
  method?: LiuyaoMethod;
  randomSource?: () => number;
  timestamp?: Date | string;
} = {}): LiuyaoChart => {
  return buildLiuyaoChartFromLines(buildLineCasts(method, randomSource), method, timestamp);
};
