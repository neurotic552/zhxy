// 八字排盘

export type BaziGender = 'male' | 'female';
export type YinYang = 'yang' | 'yin';
export type WuXing = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export type TenGod =
  | '比肩'
  | '劫财'
  | '食神'
  | '伤官'
  | '偏财'
  | '正财'
  | '七杀'
  | '正官'
  | '偏印'
  | '正印';

export interface BaziPillar {
  heavenlyStem: string;
  earthlyBranch: string;
  hiddenStems: string[];
}

export interface BaziTenGodRelation {
  target: string;
  stem: string;
  tenGod: TenGod;
  element: WuXing;
  yinYang: YinYang;
}

export interface BaziDaYunItem {
  index: number;
  heavenlyStem: string;
  earthlyBranch: string;
  ganZhi: string;
  startAgeYears: number;
  startAgeMonths: number;
  startYear: number;
  endYear: number;
}

export interface BaziStartAge {
  forward: boolean;
  offsetDays: number;
  years: number;
  months: number;
}

export interface BaziShenshaItem {
  name: string;
  description: string;
}

export interface BaziChart {
  birthDate: string;
  birthTime: string;
  usedTime: string;
  gender: BaziGender;
  yearPillar: BaziPillar;
  monthPillar: BaziPillar;
  dayPillar: BaziPillar;
  hourPillar: BaziPillar;
  dayMaster: string;
  seasonBranch: string;
  tenGods: {
    yearStem: BaziTenGodRelation;
    monthStem: BaziTenGodRelation;
    hourStem: BaziTenGodRelation;
    hiddenStems: BaziTenGodRelation[];
  };
  daYun: {
    direction: 'forward' | 'backward';
    startAge: BaziStartAge;
    cycles: BaziDaYunItem[];
  };
  shensha: BaziShenshaItem[];
}

interface SolarTermRule {
  name: string;
  month: number;
  c20: number;
  c21: number;
}

interface ParsedBirthDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  date: Date;
}

const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

const STEM_META: Record<string, { element: WuXing; yinYang: YinYang }> = {
  甲: { element: 'wood', yinYang: 'yang' },
  乙: { element: 'wood', yinYang: 'yin' },
  丙: { element: 'fire', yinYang: 'yang' },
  丁: { element: 'fire', yinYang: 'yin' },
  戊: { element: 'earth', yinYang: 'yang' },
  己: { element: 'earth', yinYang: 'yin' },
  庚: { element: 'metal', yinYang: 'yang' },
  辛: { element: 'metal', yinYang: 'yin' },
  壬: { element: 'water', yinYang: 'yang' },
  癸: { element: 'water', yinYang: 'yin' },
};

const BRANCH_HIDDEN_STEMS: Record<string, string[]> = {
  子: ['癸'],
  丑: ['己', '癸', '辛'],
  寅: ['甲', '丙', '戊'],
  卯: ['乙'],
  辰: ['戊', '乙', '癸'],
  巳: ['丙', '戊', '庚'],
  午: ['丁', '己'],
  未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'],
  酉: ['辛'],
  戌: ['戊', '辛', '丁'],
  亥: ['壬', '甲'],
};

const MONTH_BRANCH_START_TERMS: Array<{ term: string; branch: string }> = [
  { term: '大雪', branch: '子' },
  { term: '小寒', branch: '丑' },
  { term: '立春', branch: '寅' },
  { term: '惊蛰', branch: '卯' },
  { term: '清明', branch: '辰' },
  { term: '立夏', branch: '巳' },
  { term: '芒种', branch: '午' },
  { term: '小暑', branch: '未' },
  { term: '立秋', branch: '申' },
  { term: '白露', branch: '酉' },
  { term: '寒露', branch: '戌' },
  { term: '立冬', branch: '亥' },
];

const SOLAR_TERM_RULES: SolarTermRule[] = [
  { name: '小寒', month: 1, c20: 6.11, c21: 5.4055 },
  { name: '大寒', month: 1, c20: 20.84, c21: 20.12 },
  { name: '立春', month: 2, c20: 4.6295, c21: 3.87 },
  { name: '雨水', month: 2, c20: 19.4599, c21: 18.73 },
  { name: '惊蛰', month: 3, c20: 6.3826, c21: 5.63 },
  { name: '春分', month: 3, c20: 21.4155, c21: 20.646 },
  { name: '清明', month: 4, c20: 5.59, c21: 4.81 },
  { name: '谷雨', month: 4, c20: 20.888, c21: 20.1 },
  { name: '立夏', month: 5, c20: 6.318, c21: 5.52 },
  { name: '小满', month: 5, c20: 21.86, c21: 21.04 },
  { name: '芒种', month: 6, c20: 6.5, c21: 5.678 },
  { name: '夏至', month: 6, c20: 22.2, c21: 21.37 },
  { name: '小暑', month: 7, c20: 7.928, c21: 7.108 },
  { name: '大暑', month: 7, c20: 23.65, c21: 22.83 },
  { name: '立秋', month: 8, c20: 8.35, c21: 7.5 },
  { name: '处暑', month: 8, c20: 23.95, c21: 23.13 },
  { name: '白露', month: 9, c20: 8.44, c21: 7.646 },
  { name: '秋分', month: 9, c20: 23.822, c21: 23.042 },
  { name: '寒露', month: 10, c20: 9.098, c21: 8.318 },
  { name: '霜降', month: 10, c20: 24.218, c21: 23.438 },
  { name: '立冬', month: 11, c20: 8.218, c21: 7.438 },
  { name: '小雪', month: 11, c20: 23.08, c21: 22.36 },
  { name: '大雪', month: 12, c20: 7.9, c21: 7.18 },
  { name: '冬至', month: 12, c20: 22.6, c21: 21.94 },
];

const YEAR_STEM_TO_MONTH_START_STEM: Record<string, string> = {
  甲: '丙',
  己: '丙',
  乙: '戊',
  庚: '戊',
  丙: '庚',
  辛: '庚',
  丁: '壬',
  壬: '壬',
  戊: '甲',
  癸: '甲',
};

const DAY_STEM_TO_HOUR_START_STEM: Record<string, string> = {
  甲: '甲',
  己: '甲',
  乙: '丙',
  庚: '丙',
  丙: '戊',
  辛: '戊',
  丁: '庚',
  壬: '庚',
  戊: '壬',
  癸: '壬',
};

/**
 * 常用神煞基础表
 * - 天乙、文昌、羊刃：按日干查贵人/禄刃落支。
 * - 桃花、驿马、华盖：按日支所属三合局查表。
 * - 孤辰、寡宿：按年支所属三合局查表。
 */
const SHENSHA_DESCRIPTION_MAP: Record<string, string> = {
  天乙贵人: '贵人相助，遇事多得扶持，逢凶化吉。',
  文昌贵人: '悟性与学业表达较强，利读书、考试、写作与策划。',
  羊刃: '行动果决，执行力强，但也需留意刚烈急进。',
  桃花: '人缘与魅力较显，利社交与感情，也要防情绪牵缠。',
  驿马: '动中生机，常见迁移、奔波、出差或环境变动。',
  华盖: '思辨与独处气质较浓，偏向艺术、研究与内省。',
  孤辰: '内心独立感较强，遇事易自己扛，需经营连接感。',
  寡宿: '情感表达偏收敛，关系处理中宜主动沟通、减少疏离。',
};

const DAY_STEM_TO_TIANYI_BRANCHES: Record<string, string[]> = {
  甲: ['丑', '未'],
  戊: ['丑', '未'],
  庚: ['丑', '未'],
  乙: ['子', '申'],
  己: ['子', '申'],
  丙: ['亥', '酉'],
  丁: ['亥', '酉'],
  辛: ['寅', '午'],
  壬: ['巳', '卯'],
  癸: ['巳', '卯'],
};

const DAY_STEM_TO_WENCHANG_BRANCHES: Record<string, string[]> = {
  甲: ['巳'],
  乙: ['午'],
  丙: ['申'],
  戊: ['申'],
  丁: ['酉'],
  己: ['酉'],
  庚: ['亥'],
  辛: ['子'],
  壬: ['寅'],
  癸: ['卯'],
};

const DAY_STEM_TO_YANGREN_BRANCHES: Record<string, string[]> = {
  甲: ['卯'],
  乙: ['寅'],
  丙: ['午'],
  丁: ['巳'],
  戊: ['午'],
  己: ['巳'],
  庚: ['酉'],
  辛: ['申'],
  壬: ['子'],
  癸: ['亥'],
};

const DAY_BRANCH_GROUP_RULES: Array<{
  branches: string[];
  taohua: string;
  yima: string;
  huagai: string;
}> = [
  {
    branches: ['申', '子', '辰'],
    taohua: '酉',
    yima: '寅',
    huagai: '辰',
  },
  {
    branches: ['寅', '午', '戌'],
    taohua: '卯',
    yima: '申',
    huagai: '戌',
  },
  {
    branches: ['亥', '卯', '未'],
    taohua: '子',
    yima: '巳',
    huagai: '未',
  },
  {
    branches: ['巳', '酉', '丑'],
    taohua: '午',
    yima: '亥',
    huagai: '丑',
  },
];

const YEAR_BRANCH_TO_GUCHEN: Record<string, string> = {
  亥: '寅',
  子: '寅',
  丑: '寅',
  寅: '巳',
  卯: '巳',
  辰: '巳',
  巳: '申',
  午: '申',
  未: '申',
  申: '亥',
  酉: '亥',
  戌: '亥',
};

const YEAR_BRANCH_TO_GUASU: Record<string, string> = {
  亥: '戌',
  子: '戌',
  丑: '戌',
  寅: '丑',
  卯: '丑',
  辰: '丑',
  巳: '辰',
  午: '辰',
  未: '辰',
  申: '未',
  酉: '未',
  戌: '未',
};

const mod = (value: number, base: number) => ((value % base) + base) % base;

const getStemIndex = (stem: string) => HEAVENLY_STEMS.indexOf(stem as (typeof HEAVENLY_STEMS)[number]);
const getBranchIndex = (branch: string) => EARTHLY_BRANCHES.indexOf(branch as (typeof EARTHLY_BRANCHES)[number]);

const parseBirthDateTime = (birthDate: string, birthTime: string, timeUnknown: boolean): ParsedBirthDateTime => {
  const [year, month, day] = birthDate.split('-').map(Number);
  const resolvedTime = timeUnknown ? '12:00' : (birthTime || '12:00');
  const [hour, minute] = resolvedTime.split(':').map(Number);

  return {
    year,
    month,
    day,
    hour,
    minute,
    date: new Date(year, month - 1, day, hour, minute, 0, 0),
  };
};

const parseDateInput = (input: Date | string): ParsedBirthDateTime => {
  if (input instanceof Date) {
    return {
      year: input.getFullYear(),
      month: input.getMonth() + 1,
      day: input.getDate(),
      hour: input.getHours(),
      minute: input.getMinutes(),
      date: new Date(input),
    };
  }

  return parseBirthDateTime(input, '12:00', false);
};

const getSolarTermDate = (year: number, termName: string): Date => {
  const rule = SOLAR_TERM_RULES.find((item) => item.name === termName);
  if (!rule) {
    throw new Error(`未知节气：${termName}`);
  }

  const yy = year % 100;
  const centuryCorrection = year >= 2000 ? rule.c21 : rule.c20;
  const leapAdjustBase = rule.month <= 2 ? Math.floor((yy - 1) / 4) : Math.floor(yy / 4);
  const day = Math.floor(yy * 0.2422 + centuryCorrection) - leapAdjustBase;

  return new Date(year, rule.month - 1, day, 12, 0, 0, 0);
};

const getLiChunDate = (year: number) => getSolarTermDate(year, '立春');

const getYearPillar = (birth: ParsedBirthDateTime): BaziPillar => {
  const adjustedYear = birth.date < getLiChunDate(birth.year) ? birth.year - 1 : birth.year;
  const cycleIndex = mod(adjustedYear - 1984, 60);
  const heavenlyStem = HEAVENLY_STEMS[mod(cycleIndex, 10)];
  const earthlyBranch = EARTHLY_BRANCHES[mod(cycleIndex, 12)];

  return {
    heavenlyStem,
    earthlyBranch,
    hiddenStems: BRANCH_HIDDEN_STEMS[earthlyBranch],
  };
};

const getMonthBoundaryTerms = (year: number) => {
  return MONTH_BRANCH_START_TERMS.flatMap((entry) => [
    { ...entry, date: getSolarTermDate(year - 1, entry.term) },
    { ...entry, date: getSolarTermDate(year, entry.term) },
    { ...entry, date: getSolarTermDate(year + 1, entry.term) },
  ]).sort((a, b) => a.date.getTime() - b.date.getTime());
};

const getMonthPillar = (birth: ParsedBirthDateTime, yearStem: string): BaziPillar => {
  const boundaries = getMonthBoundaryTerms(birth.year);
  const latestBoundary = [...boundaries].reverse().find((entry) => birth.date >= entry.date) ?? boundaries[0];

  const earthlyBranch = latestBoundary.branch;
  const monthOrderFromYin = mod(getBranchIndex(earthlyBranch) - getBranchIndex('寅'), 12);
  const monthStartStem = YEAR_STEM_TO_MONTH_START_STEM[yearStem];
  const heavenlyStem = HEAVENLY_STEMS[mod(getStemIndex(monthStartStem) + monthOrderFromYin, 10)];

  return {
    heavenlyStem,
    earthlyBranch,
    hiddenStems: BRANCH_HIDDEN_STEMS[earthlyBranch],
  };
};

export const getBaziMonthBranchByDate = (input: Date | string): string => {
  const parsed = parseDateInput(input);
  const boundaries = getMonthBoundaryTerms(parsed.year);
  const latestBoundary = [...boundaries].reverse().find((entry) => parsed.date >= entry.date) ?? boundaries[0];
  return latestBoundary.branch;
};

const getDayPillar = (birth: ParsedBirthDateTime): BaziPillar => {
  const baseUtc = Date.UTC(1984, 1, 2);
  const currentUtc = Date.UTC(birth.year, birth.month - 1, birth.day);
  const dayDiff = Math.round((currentUtc - baseUtc) / 86400000);
  const cycleIndex = mod(dayDiff, 60);
  const heavenlyStem = HEAVENLY_STEMS[mod(cycleIndex, 10)];
  const earthlyBranch = EARTHLY_BRANCHES[mod(cycleIndex, 12)];

  return {
    heavenlyStem,
    earthlyBranch,
    hiddenStems: BRANCH_HIDDEN_STEMS[earthlyBranch],
  };
};

export const getBaziDayBranchByDate = (input: Date | string): string => {
  return getDayPillar(parseDateInput(input)).earthlyBranch;
};

const getHourBranch = (hour: number): string => {
  const branchIndex = Math.floor(mod(hour + 1, 24) / 2);
  return EARTHLY_BRANCHES[branchIndex];
};

const getHourPillar = (birth: ParsedBirthDateTime, dayStem: string): BaziPillar => {
  const earthlyBranch = getHourBranch(birth.hour);
  const startStem = DAY_STEM_TO_HOUR_START_STEM[dayStem];
  const branchIndex = getBranchIndex(earthlyBranch);
  const heavenlyStem = HEAVENLY_STEMS[mod(getStemIndex(startStem) + branchIndex, 10)];

  return {
    heavenlyStem,
    earthlyBranch,
    hiddenStems: BRANCH_HIDDEN_STEMS[earthlyBranch],
  };
};

const getTenGod = (dayMasterStem: string, targetStem: string): TenGod => {
  const self = STEM_META[dayMasterStem];
  const target = STEM_META[targetStem];
  const elementOrder: WuXing[] = ['wood', 'fire', 'earth', 'metal', 'water'];

  const selfIndex = elementOrder.indexOf(self.element);
  const targetIndex = elementOrder.indexOf(target.element);
  const samePolarity = self.yinYang === target.yinYang;

  if (selfIndex === targetIndex) {
    return samePolarity ? '比肩' : '劫财';
  }

  if (targetIndex === mod(selfIndex + 1, 5)) {
    return samePolarity ? '食神' : '伤官';
  }

  if (targetIndex === mod(selfIndex + 2, 5)) {
    return samePolarity ? '偏财' : '正财';
  }

  if (targetIndex === mod(selfIndex + 3, 5)) {
    return samePolarity ? '七杀' : '正官';
  }

  return samePolarity ? '偏印' : '正印';
};

const createTenGodRelation = (dayMasterStem: string, target: string, stem: string): BaziTenGodRelation => {
  const meta = STEM_META[stem];
  return {
    target,
    stem,
    tenGod: getTenGod(dayMasterStem, stem),
    element: meta.element,
    yinYang: meta.yinYang,
  };
};

const isYangStem = (stem: string) => STEM_META[stem].yinYang === 'yang';

const buildDaYunDirection = (gender: BaziGender, yearStem: string) => {
  const yangStem = isYangStem(yearStem);
  return (gender === 'male' && yangStem) || (gender === 'female' && !yangStem);
};

const getNearestJieForDaYun = (birth: ParsedBirthDateTime, forward: boolean) => {
  const boundaries = getMonthBoundaryTerms(birth.year).map((entry) => entry.date);
  if (forward) {
    return boundaries.find((date) => date > birth.date) ?? boundaries[boundaries.length - 1];
  }

  return [...boundaries].reverse().find((date) => date <= birth.date) ?? boundaries[0];
};

const calculateStartAge = (birth: ParsedBirthDateTime, yearStem: string, gender: BaziGender): BaziStartAge => {
  const forward = buildDaYunDirection(gender, yearStem);
  const targetTermDate = getNearestJieForDaYun(birth, forward);
  const diffMs = Math.abs(targetTermDate.getTime() - birth.date.getTime());
  const offsetDays = diffMs / 86400000;
  const totalMonths = offsetDays * 4;
  const years = Math.floor(totalMonths / 12);
  const months = Math.round(totalMonths % 12);

  return {
    forward,
    offsetDays: Number(offsetDays.toFixed(2)),
    years,
    months: months === 12 ? 0 : months,
  };
};

const buildDaYunCycles = (
  birth: ParsedBirthDateTime,
  monthPillar: BaziPillar,
  startAge: BaziStartAge
): BaziDaYunItem[] => {
  const monthStemIndex = getStemIndex(monthPillar.heavenlyStem);
  const monthBranchIndex = getBranchIndex(monthPillar.earthlyBranch);
  const initialOffsetMonths = startAge.years * 12 + startAge.months;

  return Array.from({ length: 8 }, (_, index) => {
    const shift = startAge.forward ? index + 1 : -(index + 1);
    const heavenlyStem = HEAVENLY_STEMS[mod(monthStemIndex + shift, 10)];
    const earthlyBranch = EARTHLY_BRANCHES[mod(monthBranchIndex + shift, 12)];
    const totalMonthsFromBirth = initialOffsetMonths + index * 120;
    const startAgeYears = Math.floor(totalMonthsFromBirth / 12);
    const startAgeMonths = totalMonthsFromBirth % 12;
    const startYear = birth.year + startAgeYears + Math.floor((birth.month - 1 + startAgeMonths) / 12);

    return {
      index: index + 1,
      heavenlyStem,
      earthlyBranch,
      ganZhi: `${heavenlyStem}${earthlyBranch}`,
      startAgeYears,
      startAgeMonths,
      startYear,
      endYear: startYear + 9,
    };
  });
};

const buildHiddenStemTenGods = (dayMasterStem: string, pillars: Array<{ label: string; pillar: BaziPillar }>) => {
  return pillars.flatMap(({ label, pillar }) =>
    pillar.hiddenStems.map((stem, index) =>
      createTenGodRelation(dayMasterStem, `${label}藏干${index + 1}`, stem)
    )
  );
};

const hasMatchedBranch = (allBranches: string[], targetBranches: string[]) =>
  targetBranches.some((branch) => allBranches.includes(branch));

const createShenshaItem = (name: keyof typeof SHENSHA_DESCRIPTION_MAP): BaziShenshaItem => ({
  name,
  description: SHENSHA_DESCRIPTION_MAP[name],
});

const buildShensha = ({
  dayStem,
  dayBranch,
  yearBranch,
  allBranches,
}: {
  dayStem: string;
  dayBranch: string;
  yearBranch: string;
  allBranches: string[];
}): BaziShenshaItem[] => {
  const result: BaziShenshaItem[] = [];

  if (hasMatchedBranch(allBranches, DAY_STEM_TO_TIANYI_BRANCHES[dayStem] ?? [])) {
    result.push(createShenshaItem('天乙贵人'));
  }

  if (hasMatchedBranch(allBranches, DAY_STEM_TO_WENCHANG_BRANCHES[dayStem] ?? [])) {
    result.push(createShenshaItem('文昌贵人'));
  }

  if (hasMatchedBranch(allBranches, DAY_STEM_TO_YANGREN_BRANCHES[dayStem] ?? [])) {
    result.push(createShenshaItem('羊刃'));
  }

  const dayBranchGroup = DAY_BRANCH_GROUP_RULES.find((group) => group.branches.includes(dayBranch));
  if (dayBranchGroup) {
    if (allBranches.includes(dayBranchGroup.taohua)) {
      result.push(createShenshaItem('桃花'));
    }
    if (allBranches.includes(dayBranchGroup.yima)) {
      result.push(createShenshaItem('驿马'));
    }
    if (allBranches.includes(dayBranchGroup.huagai)) {
      result.push(createShenshaItem('华盖'));
    }
  }

  if (allBranches.includes(YEAR_BRANCH_TO_GUCHEN[yearBranch])) {
    result.push(createShenshaItem('孤辰'));
  }

  if (allBranches.includes(YEAR_BRANCH_TO_GUASU[yearBranch])) {
    result.push(createShenshaItem('寡宿'));
  }

  return result;
};

export const buildBaziChart = ({
  birthDate,
  birthTime,
  timeUnknown = false,
  gender,
}: {
  birthDate: string;
  birthTime?: string;
  timeUnknown?: boolean;
  gender: BaziGender;
}): BaziChart => {
  const birth = parseBirthDateTime(birthDate, birthTime || '', timeUnknown);
  const usedTime = timeUnknown ? '12:00' : (birthTime || '12:00');

  const yearPillar = getYearPillar(birth);
  const monthPillar = getMonthPillar(birth, yearPillar.heavenlyStem);
  const dayPillar = getDayPillar(birth);
  const hourPillar = getHourPillar(birth, dayPillar.heavenlyStem);
  const dayMaster = dayPillar.heavenlyStem;
  const shensha = buildShensha({
    dayStem: dayMaster,
    dayBranch: dayPillar.earthlyBranch,
    yearBranch: yearPillar.earthlyBranch,
    allBranches: [
      yearPillar.earthlyBranch,
      monthPillar.earthlyBranch,
      dayPillar.earthlyBranch,
      hourPillar.earthlyBranch,
    ],
  });

  const startAge = calculateStartAge(birth, yearPillar.heavenlyStem, gender);
  const daYunCycles = buildDaYunCycles(birth, monthPillar, startAge);

  return {
    birthDate,
    birthTime: birthTime || '',
    usedTime,
    gender,
    yearPillar,
    monthPillar,
    dayPillar,
    hourPillar,
    dayMaster,
    seasonBranch: monthPillar.earthlyBranch,
    tenGods: {
      yearStem: createTenGodRelation(dayMaster, '年干', yearPillar.heavenlyStem),
      monthStem: createTenGodRelation(dayMaster, '月干', monthPillar.heavenlyStem),
      hourStem: createTenGodRelation(dayMaster, '时干', hourPillar.heavenlyStem),
      hiddenStems: buildHiddenStemTenGods(dayMaster, [
        { label: '年支', pillar: yearPillar },
        { label: '月支', pillar: monthPillar },
        { label: '日支', pillar: dayPillar },
        { label: '时支', pillar: hourPillar },
      ]),
    },
    daYun: {
      direction: startAge.forward ? 'forward' : 'backward',
      startAge,
      cycles: daYunCycles,
    },
    shensha,
  };
};
