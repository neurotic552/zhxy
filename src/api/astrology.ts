import { GeoCoordinates, HousePlacement, PlanetData, ShortTipData } from '../store/useAppStore';
import { Body, AstroTime, GeoVector, Ecliptic, Observer, RotateVector, Rotation_HOR_ECL, Spherical, VectorFromHorizon } from 'astronomy-engine';
import westernAstrologyData from '../data/knowledge/western-astrology.json';
import tarotData from '../data/knowledge/tarot.json';
import liuyaoData from '../data/knowledge/liuyao.json';
import baziBasicsData from '../data/knowledge/bazi-basics.json';
import chinaCityCoordinatesData from '../data/china-city-coordinates.json';
import type { LiuyaoChart } from './liuyao';

// Core Astrology Types
const planetMap: Record<string, any> = {
  Sun: Body.Sun,
  Moon: Body.Moon,
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
};

export const zodiacSigns = [
  '白羊座', '金牛座', '双子座', '巨蟹座',
  '狮子座', '处女座', '天秤座', '天蝎座',
  '射手座', '摩羯座', '水瓶座', '双鱼座'
];

export interface AspectDefinition {
  key:
    | 'conjunction'
    | 'opposition'
    | 'square'
    | 'trine'
    | 'sextile'
    | 'quincunx'
    | 'semisextile'
    | 'semisquare'
    | 'sesquisquare';
  label: string;
  exactAngle: number;
  orb: number;
  priority: number;
  weight: number;
  category: 'major' | 'minor';
}

export interface AspectMatch extends AspectDefinition {
  separation: number;
  deviation: number;
  normalizedOrb: number;
  strength: number;
  exactness: number;
  score100: number;
  signCompatibility: number;
  planetInfluence: number;
  eventType: TransitEventType | null;
  eventLabel: string | null;
  eventIntensity: number;
}

export const MAJOR_ASPECTS: AspectDefinition[] = [
  { key: 'conjunction', label: '合相 (Conjunction)', exactAngle: 0, orb: 8, priority: 5, weight: 1.08, category: 'major' },
  { key: 'opposition', label: '对分相 (Opposition)', exactAngle: 180, orb: 8, priority: 4, weight: 1.02, category: 'major' },
  { key: 'square', label: '四分相 (Square)', exactAngle: 90, orb: 8, priority: 4, weight: 1.0, category: 'major' },
  { key: 'trine', label: '三分相 (Trine)', exactAngle: 120, orb: 8, priority: 3, weight: 0.96, category: 'major' },
  { key: 'sextile', label: '六分相 (Sextile)', exactAngle: 60, orb: 8, priority: 2, weight: 0.9, category: 'major' },
];

export const MINOR_ASPECTS: AspectDefinition[] = [
  { key: 'quincunx', label: '梅花相 (Quincunx)', exactAngle: 150, orb: 4, priority: 2, weight: 0.8, category: 'minor' },
  { key: 'semisextile', label: '半合相 (Semi-sextile)', exactAngle: 30, orb: 4, priority: 1, weight: 0.72, category: 'minor' },
  { key: 'semisquare', label: '半刑相 (Semi-square)', exactAngle: 45, orb: 4, priority: 1, weight: 0.76, category: 'minor' },
  { key: 'sesquisquare', label: '梅花刑 (Sesqui-square)', exactAngle: 135, orb: 4, priority: 1, weight: 0.78, category: 'minor' },
];

export interface AspectOrbConfig {
  major: number;
  minor: number;
}

export interface AspectContext {
  transitPlanetName?: string;
  natalPlanetName?: string;
  transitZodiac?: string;
  natalZodiac?: string;
  transitRetrograde?: boolean;
  natalRetrograde?: boolean;
  orbs?: Partial<AspectOrbConfig>;
}

export type TransitEventType =
  | 'retrograde'
  | 'conjunction_peak'
  | 'opposition_peak'
  | 'square_peak'
  | 'minor_activation';

export interface TransitEvent {
  key: string;
  label: string;
  type: TransitEventType;
  severity: number;
  color: string;
  description: string;
}

export interface WholeSignHouse {
  house: number;
  zodiacSign: string;
  startLongitude: number;
  centerLongitude: number;
  theme: string;
  interpretation: string;
}

const DEFAULT_ORBS: AspectOrbConfig = {
  major: 8,
  minor: 4,
};

const ALL_ASPECTS = [...MAJOR_ASPECTS, ...MINOR_ASPECTS];

const HOUSE_THEMES = [
  '自我与人格表达',
  '财富与价值感',
  '沟通与学习',
  '家庭与内在安全感',
  '创造力与自我表现',
  '工作与健康节律',
  '关系与合作模式',
  '共享资源与深层转化',
  '远行、信念与高阶认知',
  '事业与社会定位',
  '社群、人脉与愿景',
  '潜意识与疗愈整合',
];

const HOUSE_TIP_THEMES = [
  '自我抬头',
  '财运聚焦',
  '沟通升温',
  '家庭回响',
  '灵感冒头',
  '节奏重整',
  '关系映照',
  '深层转化',
  '信念扩张',
  '事业上镜',
  '贵人靠近',
  '潜意识翻涌',
];

const PLANET_TIP_PREFIX: Record<string, string> = {
  '太阳': '主角',
  '月亮': '情绪',
  '水星': '思路',
  '金星': '吸引',
  '火星': '行动',
  '木星': '机会',
  '土星': '课题',
};

const PLANET_INFLUENCE: Record<string, number> = {
  '太阳': 1,
  '月亮': 0.97,
  '水星': 0.82,
  '金星': 0.86,
  '火星': 0.89,
  '木星': 0.93,
  '土星': 0.91,
};

const EVENT_COLORS: Record<TransitEventType, string> = {
  retrograde: '#F59E0B',
  conjunction_peak: '#FBBF24',
  opposition_peak: '#FF4D4F',
  square_peak: '#EF4444',
  minor_activation: '#A855F7',
};

// Planet names translation map
export const planetNamesCN: Record<string, string> = {
  Sun: '太阳',
  Moon: '月亮',
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
};

export interface KnowledgeBaseEntry {
  key: string;
  title: string;
  content: string;
  tags: string[];
  examples: string[];
}

export interface KnowledgeBaseCollection {
  westernAstrology: KnowledgeBaseEntry[];
  tarot: KnowledgeBaseEntry[];
  liuyao: KnowledgeBaseEntry[];
  baziBasics: KnowledgeBaseEntry[];
}

export interface KnowledgeLookupResult extends KnowledgeBaseEntry {
  relatedEntries?: KnowledgeBaseEntry[];
}

export interface AstrologyPlanetContextItem {
  name: string;
  longitude: number;
  zodiacSign: string;
  house: number | null;
  retrograde: boolean;
  interpretation: string | null;
  knowledgeTags: string[];
}

export interface AstrologyAspectContextItem {
  transitPlanet: string;
  natalPlanet: string;
  label: string;
  category: 'major' | 'minor';
  score100: number;
  exactness: number;
  deviation: number;
  eventLabel: string | null;
  eventType: TransitEventType | null;
}

export interface AstrologyStructuredContext {
  summary: {
    sunZodiac: string | null;
    primaryZodiac: string | null;
    ascendantSign: string | null;
    timelineOffsetDays: number;
    eventHighlights: string[];
  };
  focusPlanet: AstrologyPlanetContextItem | null;
  transitPlanets: AstrologyPlanetContextItem[];
  natalPlanets: AstrologyPlanetContextItem[];
  aspects: AstrologyAspectContextItem[];
}

export interface AstrologyContextInput {
  currentPlanets: PlanetData[];
  natalPlanets?: PlanetData[];
  ascendantLongitude?: number | null;
  currentHouses?: HousePlacement[];
  sunZodiac?: string | null;
  primaryZodiac?: string | null;
  focusPlanetName?: string;
  timelineOffsetDays?: number;
}

export interface TarotCardContextItem {
  card: string;
  uprightMeaning: string | null;
  reversedMeaning: string | null;
  tags: string[];
  examples: string[];
}

export interface TarotStructuredContext {
  cards: TarotCardContextItem[];
  dominantTags: string[];
}

export interface LiuyaoStructuredContext {
  guaName: string;
  changedGuaName: string | null;
  overview: string | null;
  changedOverview: string | null;
  tags: string[];
  examples: string[];
  movingLines: number[];
  shiLine: number | null;
  yingLine: number | null;
  lineRelations: Array<{
    lineNumber: number;
    relation: string;
    earthlyBranch: string;
    element: string;
    isShi: boolean;
    isYing: boolean;
  }>;
  liuqin: Array<{
    title: string;
    content: string;
  }>;
}

const westernAstrologyKnowledge = westernAstrologyData as KnowledgeBaseEntry[];
const tarotKnowledge = tarotData as KnowledgeBaseEntry[];
const liuyaoKnowledge = liuyaoData as KnowledgeBaseEntry[];
const baziBasicsKnowledge = baziBasicsData as KnowledgeBaseEntry[];

const normalizeKnowledgeToken = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[·_.-]/g, '');

const buildHouseKey = (house?: number | string) => {
  if (house === undefined || house === null || house === '') return null;
  const normalized = String(house).trim();
  if (!normalized) return null;

  if (/^\d+$/.test(normalized)) {
    return `house.${parseInt(normalized, 10)}`;
  }

  const houseNumberMatch = normalized.match(/(\d+)/);
  if (houseNumberMatch) {
    return `house.${parseInt(houseNumberMatch[1], 10)}`;
  }

  return `house.${normalized}`;
};

const findKnowledgeEntry = (entries: KnowledgeBaseEntry[], matcher: (entry: KnowledgeBaseEntry) => boolean) => {
  return entries.find(matcher) ?? null;
};

const findKnowledgeByKeyOrTitle = (entries: KnowledgeBaseEntry[], keyPrefix: string, value: string) => {
  const normalizedValue = normalizeKnowledgeToken(value);
  return findKnowledgeEntry(entries, (entry) => {
    const normalizedKey = normalizeKnowledgeToken(entry.key);
    const normalizedTitle = normalizeKnowledgeToken(entry.title);
    return (
      normalizedKey === normalizeKnowledgeToken(`${keyPrefix}.${value}`) ||
      normalizedTitle === normalizedValue ||
      normalizedKey.endsWith(normalizedValue)
    );
  });
};

const mergeKnowledgeEntries = (
  title: string,
  entries: Array<KnowledgeBaseEntry | null>,
  extraTags: string[] = []
): KnowledgeLookupResult | null => {
  const matchedEntries = entries.filter(Boolean) as KnowledgeBaseEntry[];
  if (!matchedEntries.length) return null;

  const content = matchedEntries.map((entry) => entry.content).join(' ');
  const examples = matchedEntries.flatMap((entry) => entry.examples).filter(Boolean);
  const tags = Array.from(new Set([...matchedEntries.flatMap((entry) => entry.tags), ...extraTags]));

  return {
    key: matchedEntries.map((entry) => entry.key).join('+'),
    title,
    content,
    tags,
    examples,
    relatedEntries: matchedEntries,
  };
};

export const loadKnowledgeBase = (): KnowledgeBaseCollection => ({
  westernAstrology: westernAstrologyKnowledge,
  tarot: tarotKnowledge,
  liuyao: liuyaoKnowledge,
  baziBasics: baziBasicsKnowledge,
});

export const getPlanetInterpretation = (planet: string, sign: string, house?: number | string): KnowledgeLookupResult | null => {
  const planetEntry = findKnowledgeByKeyOrTitle(westernAstrologyKnowledge, 'planet', planet);
  const signEntry = findKnowledgeByKeyOrTitle(westernAstrologyKnowledge, 'sign', sign);
  const houseKey = buildHouseKey(house);
  const houseEntry = houseKey
    ? findKnowledgeEntry(westernAstrologyKnowledge, (entry) => normalizeKnowledgeToken(entry.key) === normalizeKnowledgeToken(houseKey))
    : null;

  const titleParts = [planet, sign].filter(Boolean);
  if (houseEntry) titleParts.push(houseEntry.title);

  return mergeKnowledgeEntries(
    titleParts.join(' · '),
    [planetEntry, signEntry, houseEntry],
    ['western', 'planet-interpretation']
  );
};

export const getTarotMeaning = (card: string, upright: boolean): KnowledgeLookupResult | null => {
  const entry = findKnowledgeByKeyOrTitle(tarotKnowledge, 'tarot', card);
  if (!entry) return null;

  const contentBody = entry.content.replace(/^正位：/, '');
  const [uprightText = '', reversedText = ''] = contentBody.split('逆位：');
  const content = (upright ? uprightText : reversedText).trim() || entry.content;

  return {
    ...entry,
    key: `${entry.key}.${upright ? 'upright' : 'reversed'}`,
    title: `${entry.title}·${upright ? '正位' : '逆位'}`,
    content,
    tags: [...entry.tags, upright ? 'upright' : 'reversed'],
  };
};

export const getLiuyaoInterpretation = (guaxiang: string): KnowledgeLookupResult | null => {
  const hexagramEntry = findKnowledgeByKeyOrTitle(liuyaoKnowledge, 'hexagram', guaxiang);
  if (!hexagramEntry) return null;

  const liuqinEntries = liuyaoKnowledge.filter((entry) => entry.key.startsWith('liuqin.')).slice(0, 2);
  return mergeKnowledgeEntries(
    hexagramEntry.title,
    [hexagramEntry, ...liuqinEntries],
    ['liuyao', 'hexagram-interpretation']
  );
};

export const getBaziBasicMeaning = (keyword: string): KnowledgeLookupResult | null => {
  const normalizedKeyword = normalizeKnowledgeToken(keyword);
  const entry = findKnowledgeEntry(baziBasicsKnowledge, (item) => {
    return (
      normalizeKnowledgeToken(item.key).includes(normalizedKeyword) ||
      normalizeKnowledgeToken(item.title).includes(normalizedKeyword) ||
      item.tags.some((tag) => normalizeKnowledgeToken(tag).includes(normalizedKeyword))
    );
  });

  return entry ? { ...entry } : null;
};

const buildPlanetContextItem = (
  planet: PlanetData,
  placementMap: Map<string, HousePlacement>,
  ascendantLongitude: number | null
): AstrologyPlanetContextItem => {
  const zodiacSign = getZodiacSignFromLongitude(planet.longitude);
  const derivedHouse = getWholeSignHouseNumber(planet.longitude, ascendantLongitude);
  const house = placementMap.get(planet.name)?.house ?? derivedHouse;
  const interpretation = getPlanetInterpretation(planet.name, zodiacSign, house ?? undefined);

  return {
    name: planet.name,
    longitude: planet.longitude,
    zodiacSign,
    house,
    retrograde: planet.retrograde,
    interpretation: interpretation?.content ?? null,
    knowledgeTags: interpretation?.tags ?? [],
  };
};

export const buildAstrologyContext = ({
  currentPlanets,
  natalPlanets = [],
  ascendantLongitude = null,
  currentHouses = [],
  sunZodiac = null,
  primaryZodiac = null,
  focusPlanetName,
  timelineOffsetDays = 0,
}: AstrologyContextInput): AstrologyStructuredContext => {
  const resolvedCurrentPlacements =
    currentHouses.length > 0
      ? currentHouses
      : calculateWholeSignHouses(ascendantLongitude, currentPlanets).placements;
  const resolvedNatalPlacements = calculateWholeSignHouses(ascendantLongitude, natalPlanets).placements;

  const currentPlacementMap = new Map(resolvedCurrentPlacements.map((placement) => [placement.planetName, placement]));
  const natalPlacementMap = new Map(resolvedNatalPlacements.map((placement) => [placement.planetName, placement]));

  const transitPlanets = currentPlanets.map((planet) =>
    buildPlanetContextItem(planet, currentPlacementMap, ascendantLongitude)
  );
  const natalPlanetContexts = natalPlanets.map((planet) =>
    buildPlanetContextItem(planet, natalPlacementMap, ascendantLongitude)
  );

  const aspects: AstrologyAspectContextItem[] = [];
  currentPlanets.forEach((transitPlanet) => {
    natalPlanets.forEach((natalPlanet) => {
      const match = getAspectMatch(transitPlanet.longitude, natalPlanet.longitude, {
        transitPlanetName: transitPlanet.name,
        natalPlanetName: natalPlanet.name,
        transitZodiac: getZodiacSignFromLongitude(transitPlanet.longitude),
        natalZodiac: getZodiacSignFromLongitude(natalPlanet.longitude),
        transitRetrograde: transitPlanet.retrograde,
      });

      if (!match) return;
      aspects.push({
        transitPlanet: transitPlanet.name,
        natalPlanet: natalPlanet.name,
        label: match.label,
        category: match.category,
        score100: match.score100,
        exactness: match.exactness,
        deviation: match.deviation,
        eventLabel: match.eventLabel,
        eventType: match.eventType,
      });
    });
  });

  aspects.sort((a, b) => {
    if (b.score100 !== a.score100) return b.score100 - a.score100;
    if (b.exactness !== a.exactness) return b.exactness - a.exactness;
    return a.deviation - b.deviation;
  });

  const events = detectTransitEvents(currentPlanets, natalPlanets).slice(0, 6).map((event) => event.label);
  const focusPlanet = focusPlanetName
    ? transitPlanets.find((planet) => planet.name === focusPlanetName) ?? null
    : null;

  return {
    summary: {
      sunZodiac,
      primaryZodiac,
      ascendantSign: ascendantLongitude === null ? null : getZodiacSignFromLongitude(ascendantLongitude),
      timelineOffsetDays,
      eventHighlights: events,
    },
    focusPlanet,
    transitPlanets,
    natalPlanets: natalPlanetContexts,
    aspects: focusPlanet
      ? aspects.filter((aspect) => aspect.transitPlanet === focusPlanet.name).slice(0, 6)
      : aspects.slice(0, 8),
  };
};

export const buildTarotContext = (cards: string[]): TarotStructuredContext => {
  const cardContexts = cards.map((card) => {
    const upright = getTarotMeaning(card, true);
    const reversed = getTarotMeaning(card, false);
    return {
      card,
      uprightMeaning: upright?.content ?? null,
      reversedMeaning: reversed?.content ?? null,
      tags: Array.from(new Set([...(upright?.tags ?? []), ...(reversed?.tags ?? [])])),
      examples: [...(upright?.examples ?? []), ...(reversed?.examples ?? [])].slice(0, 2),
    } satisfies TarotCardContextItem;
  });

  return {
    cards: cardContexts,
    dominantTags: Array.from(new Set(cardContexts.flatMap((card) => card.tags))).slice(0, 8),
  };
};

export const buildLiuyaoContext = (input: string | LiuyaoChart): LiuyaoStructuredContext => {
  const guaName = typeof input === 'string' ? input : input.mainHexagramName;
  const changedGuaName = typeof input === 'string' ? null : input.changedHexagramName;
  const interpretation = getLiuyaoInterpretation(guaName);
  const changedInterpretation = changedGuaName ? getLiuyaoInterpretation(changedGuaName) : null;
  const liuqin = liuyaoKnowledge
    .filter((entry) => entry.key.startsWith('liuqin.'))
    .slice(0, 5)
    .map((entry) => ({
      title: entry.title,
      content: entry.content,
    }));

  return {
    guaName,
    changedGuaName,
    overview: interpretation?.content ?? null,
    changedOverview: changedInterpretation?.content ?? null,
    tags: interpretation?.tags ?? [],
    examples: interpretation?.examples ?? [],
    movingLines: typeof input === 'string' ? [] : input.movingLines,
    shiLine: typeof input === 'string' ? null : input.shiLine,
    yingLine: typeof input === 'string' ? null : input.yingLine,
    lineRelations: typeof input === 'string'
      ? []
      : input.relations.map((line) => ({
          lineNumber: line.lineNumber,
          relation: line.relation,
          earthlyBranch: line.earthlyBranch,
          element: line.element,
          isShi: line.isShi,
          isYing: line.isYing,
        })),
    liuqin,
  };
};

// Date & Coordinate Utilities

export const getZodiacSignFromLongitude = (longitude: number): string => {
  const normalized = ((longitude % 360) + 360) % 360;
  const index = Math.floor(normalized / 30);
  return zodiacSigns[index];
};

export const getZodiacSign = (input: Date | string | { month: number; day: number }): string => {
  const monthDay = (() => {
    if (input instanceof Date) {
      return {
        month: input.getUTCMonth() + 1,
        day: input.getUTCDate(),
      };
    }

    if (typeof input === 'string') {
      const segments = input.split('-').map(Number);
      if (segments.length >= 3) {
        return { month: segments[1], day: segments[2] };
      }
      if (segments.length === 2) {
        return { month: segments[0], day: segments[1] };
      }
      throw new Error(`Unsupported zodiac date string: ${input}`);
    }

    return input;
  })();

  const { month, day } = monthDay;
  const value = month * 100 + day;

  if (value >= 321 && value <= 419) return '白羊座';
  if (value >= 420 && value <= 520) return '金牛座';
  if (value >= 521 && value <= 621) return '双子座';
  if (value >= 622 && value <= 722) return '巨蟹座';
  if (value >= 723 && value <= 822) return '狮子座';
  if (value >= 823 && value <= 922) return '处女座';
  if (value >= 923 && value <= 1023) return '天秤座';
  if (value >= 1024 && value <= 1122) return '天蝎座';
  if (value >= 1123 && value <= 1221) return '射手座';
  if (value >= 1222 || value <= 119) return '摩羯座';
  if (value >= 120 && value <= 218) return '水瓶座';
  return '双鱼座';
};

/**
 * Calculates the Sun's zodiac sign for a specific date and time
 */
export const calculateSunSign = (date: Date): string => {
  return getZodiacSign(date);
};

const normalizeDegrees = (value: number) => ((value % 360) + 360) % 360;

const CITY_COORDINATE_ALIASES: Record<string, GeoCoordinates> = {
  beijing: { latitude: 39.9042, longitude: 116.4074 },
  shanghai: { latitude: 31.2304, longitude: 121.4737 },
  guangzhou: { latitude: 23.1291, longitude: 113.2644 },
  shenzhen: { latitude: 22.5431, longitude: 114.0579 },
  hangzhou: { latitude: 30.2741, longitude: 120.1551 },
  nanjing: { latitude: 32.0603, longitude: 118.7969 },
  chengdu: { latitude: 30.5728, longitude: 104.0668 },
  chongqing: { latitude: 29.4316, longitude: 106.9123 },
  wuhan: { latitude: 30.5928, longitude: 114.3055 },
  xian: { latitude: 34.3416, longitude: 108.9398 },
  tianjin: { latitude: 39.0842, longitude: 117.2009 },
  suzhou: { latitude: 31.2989, longitude: 120.5853 },
  changsha: { latitude: 28.2282, longitude: 112.9388 },
  zhengzhou: { latitude: 34.7473, longitude: 113.6249 },
  qingdao: { latitude: 36.0671, longitude: 120.3826 },
  xiamen: { latitude: 24.4798, longitude: 118.0894 },
  fuzhou: { latitude: 26.0745, longitude: 119.2965 },
  kunming: { latitude: 25.0389, longitude: 102.7183 },
  harbin: { latitude: 45.8038, longitude: 126.5349 },
  shenyang: { latitude: 41.8057, longitude: 123.4315 },
  hongkong: { latitude: 22.3193, longitude: 114.1694 },
  macau: { latitude: 22.1987, longitude: 113.5439 },
  taipei: { latitude: 25.033, longitude: 121.5654 },
};

const normalizeLocationKeyword = (input: string) =>
  input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/特别行政区/g, '')
    .replace(/自治州|自治县|自治旗|自治区|地区/g, '')
    .replace(/[省市县区盟州]/g, '')
    .replace(/[壮回维吾尔蒙古藏苗土家哈萨克柯尔克孜傣白傈僳拉祜佤纳西景颇布依侗朝鲜黎彝羌哈尼仡佬水锡伯塔吉克普米怒德昂独龙裕京畲瑶]/g, '');

const CITY_COORDINATES_SOURCE = chinaCityCoordinatesData as Record<string, GeoCoordinates>;

const buildCityCoordinateIndex = (source: Record<string, GeoCoordinates>) => {
  const index: Record<string, GeoCoordinates> = {};

  for (const [name, coords] of Object.entries(source)) {
    index[name] = coords;
    index[normalizeLocationKeyword(name)] = coords;
  }

  return index;
};

const CITY_COORDINATES = buildCityCoordinateIndex({
  ...CITY_COORDINATES_SOURCE,
  ...CITY_COORDINATE_ALIASES,
});

const CITY_COORDINATE_KEYS = Object.keys(CITY_COORDINATES)
  .filter((key) => /[\u4e00-\u9fff]/.test(key))
  .sort((left, right) => right.length - left.length);

const resolveCityCoordinates = (keyword: string): GeoCoordinates | null => {
  const trimmed = keyword.trim();
  if (!trimmed) return null;

  const normalizedKeyword = normalizeLocationKeyword(trimmed);
  const directMatch = CITY_COORDINATES[trimmed] ?? CITY_COORDINATES[normalizedKeyword];
  if (directMatch) return directMatch;

  const suffixKey = CITY_COORDINATE_KEYS.find(
    (key) => normalizedKeyword.endsWith(key) || key.endsWith(normalizedKeyword)
  );

  return suffixKey ? CITY_COORDINATES[suffixKey] : null;
};

const parseCoordinatePart = (token: string, fallbackType: 'lat' | 'lon'): number | null => {
  const normalized = token.trim().toUpperCase();
  if (!normalized) return null;

  const match = normalized.match(/^([NSEW])?\s*([+-]?\d+(?:\.\d+)?)\s*([NSEW])?$/);
  if (!match) return null;

  const [, prefixDir, rawValue, suffixDir] = match;
  const direction = suffixDir || prefixDir || '';
  let value = parseFloat(rawValue);
  if (Number.isNaN(value)) return null;

  if (direction === 'S' || direction === 'W') value = -Math.abs(value);
  if (direction === 'N' || direction === 'E') value = Math.abs(value);

  if (!direction && fallbackType === 'lon' && Math.abs(value) <= 90 && normalized.includes(':')) {
    return null;
  }

  return value;
};

export const parseLocationInput = (input: string): GeoCoordinates | null => {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const parts = trimmed
    .split(/[，,;/\s]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length < 2) {
    return resolveCityCoordinates(trimmed);
  }

  let latitude = parseCoordinatePart(parts[0], 'lat');
  let longitude = parseCoordinatePart(parts[1], 'lon');

  const firstHasLonHemisphere = /[EW]/i.test(parts[0]);
  const secondHasLatHemisphere = /[NS]/i.test(parts[1]);
  if (firstHasLonHemisphere && secondHasLatHemisphere) {
    latitude = parseCoordinatePart(parts[1], 'lat');
    longitude = parseCoordinatePart(parts[0], 'lon');
  }

  if (latitude === null || longitude === null) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;

  return { latitude, longitude };
};

export const getPrimaryZodiac = (sunZodiac: string, ascendantLongitude: number | null) => {
  return ascendantLongitude === null ? sunZodiac : getZodiacSignFromLongitude(ascendantLongitude);
};

const getSignElement = (sign: string) => {
  if (['白羊座', '狮子座', '射手座'].includes(sign)) return 'fire';
  if (['金牛座', '处女座', '摩羯座'].includes(sign)) return 'earth';
  if (['双子座', '天秤座', '水瓶座'].includes(sign)) return 'air';
  return 'water';
};

const getSignModality = (sign: string) => {
  if (['白羊座', '巨蟹座', '天秤座', '摩羯座'].includes(sign)) return 'cardinal';
  if (['金牛座', '狮子座', '天蝎座', '水瓶座'].includes(sign)) return 'fixed';
  return 'mutable';
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const getPlanetInfluenceScore = (planetA?: string, planetB?: string) => {
  const scoreA = planetA ? PLANET_INFLUENCE[planetA] ?? 0.8 : 0.8;
  const scoreB = planetB ? PLANET_INFLUENCE[planetB] ?? 0.8 : 0.8;
  return clamp01((scoreA + scoreB) / 2);
};

const getSignCompatibilityScore = (signA?: string, signB?: string) => {
  if (!signA || !signB) return 0.76;

  const elementA = getSignElement(signA);
  const elementB = getSignElement(signB);
  const modalityA = getSignModality(signA);
  const modalityB = getSignModality(signB);

  let compatibility = 0.68;

  if (elementA === elementB) compatibility += 0.2;
  else if (
    (elementA === 'fire' && elementB === 'air') ||
    (elementA === 'air' && elementB === 'fire') ||
    (elementA === 'earth' && elementB === 'water') ||
    (elementA === 'water' && elementB === 'earth')
  ) {
    compatibility += 0.14;
  } else {
    compatibility -= 0.04;
  }

  if (modalityA === modalityB) {
    compatibility += 0.04;
  }

  return clamp01(compatibility);
};

const resolveAspectOrbs = (config?: Partial<AspectOrbConfig>): AspectOrbConfig => ({
  major: config?.major ?? DEFAULT_ORBS.major,
  minor: config?.minor ?? DEFAULT_ORBS.minor,
});

const detectAspectEvent = (match: Omit<AspectMatch, 'eventType' | 'eventLabel' | 'eventIntensity'>, context: AspectContext) => {
  if (context.transitPlanetName === '水星' && context.transitRetrograde) {
    return {
      eventType: 'retrograde' as TransitEventType,
      eventLabel: '水逆窗口',
      eventIntensity: Math.max(0.78, match.score100 / 100),
    };
  }

  if (match.key === 'conjunction' && match.deviation <= 1.1) {
    return {
      eventType: 'conjunction_peak' as TransitEventType,
      eventLabel: '合相峰值',
      eventIntensity: Math.max(0.82, match.score100 / 100),
    };
  }

  if (match.key === 'opposition' && match.deviation <= 1.6) {
    return {
      eventType: 'opposition_peak' as TransitEventType,
      eventLabel: '对冲峰值',
      eventIntensity: Math.max(0.8, match.score100 / 100),
    };
  }

  if (match.key === 'square' && match.deviation <= 1.6) {
    return {
      eventType: 'square_peak' as TransitEventType,
      eventLabel: '刑相峰值',
      eventIntensity: Math.max(0.8, match.score100 / 100),
    };
  }

  if (match.category === 'minor' && match.score100 >= 70) {
    return {
      eventType: 'minor_activation' as TransitEventType,
      eventLabel: '次要相位激活',
      eventIntensity: match.score100 / 100,
    };
  }

  return {
    eventType: null,
    eventLabel: null,
    eventIntensity: 0,
  };
};

// Planet Position Calculations

export const calculatePlanetsForDate = (date: Date): PlanetData[] => {
  const timeAstro = new AstroTime(date);
  const timeAstroLater = new AstroTime(new Date(date.getTime() + 24 * 60 * 60 * 1000));

  const results: PlanetData[] = Object.entries(planetMap).map(([name, body]) => {
    const currentEcliptic = Ecliptic(GeoVector(body, timeAstro, true));
    const laterEcliptic = Ecliptic(GeoVector(body, timeAstroLater, true));

    let currentLon = currentEcliptic.elon;
    let laterLon = laterEcliptic.elon;

    let diff = laterLon - currentLon;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    const retrograde = diff < 0;

    return {
      name: planetNamesCN[name] || name,
      longitude: currentLon,
      retrograde,
    };
  });

  return results;
};

export const fetchPlanetaryData = async (date: string, time: string): Promise<PlanetData[]> => {
  try {
    const dateTimeString = `${date}T${time}:00Z`;
    const targetDate = new Date(dateTimeString);
    return calculatePlanetsForDate(targetDate);
  } catch (error) {
    console.error('Failed to calculate planetary data:', error);
    return [];
  }
};

export const calculateRealTimePlanets = (): PlanetData[] => {
  return calculatePlanetsForDate(new Date());
};

// Aspect Engine

export const getAngularSeparation = (lon1: number, lon2: number) => {
  let diff = Math.abs(lon1 - lon2) % 360;
  if (diff > 180) diff = 360 - diff;
  return diff;
};

export const getAspectMatch = (lon1: number, lon2: number, context: AspectContext = {}): AspectMatch | null => {
  const separation = getAngularSeparation(lon1, lon2);
  const orbs = resolveAspectOrbs(context.orbs);
  let bestMatch: AspectMatch | null = null;

  ALL_ASPECTS.forEach((aspect) => {
    const effectiveOrb = aspect.category === 'major' ? orbs.major : orbs.minor;
    const deviation = Math.abs(separation - aspect.exactAngle);
    if (deviation > effectiveOrb) return;

    const normalizedOrb = 1 - deviation / effectiveOrb;
    const exactness = normalizedOrb ** 1.7;
    const signCompatibility = getSignCompatibilityScore(context.transitZodiac, context.natalZodiac);
    const planetInfluence = getPlanetInfluenceScore(context.transitPlanetName, context.natalPlanetName);
    const retrogradeBoost = context.transitRetrograde ? 0.06 : 0;
    const score100 = Math.round(
      Math.min(
        100,
        normalizedOrb * 52 +
          planetInfluence * 22 +
          signCompatibility * 14 +
          aspect.weight * 8 +
          retrogradeBoost * 100
      )
    );
    const strength = clamp01(score100 / 100 * (0.72 + exactness * 0.28));
    const baseMatch = {
      ...aspect,
      orb: effectiveOrb,
      separation,
      deviation,
      normalizedOrb,
      strength,
      exactness,
      score100,
      signCompatibility,
      planetInfluence,
    };
    const eventMeta = detectAspectEvent(baseMatch, context);
    const match: AspectMatch = {
      ...baseMatch,
      eventType: eventMeta.eventType,
      eventLabel: eventMeta.eventLabel,
      eventIntensity: eventMeta.eventIntensity,
    };

    if (
      !bestMatch ||
      match.score100 > bestMatch.score100 ||
      (match.score100 === bestMatch.score100 && match.priority > bestMatch.priority) ||
      (match.priority === bestMatch.priority && match.exactness > bestMatch.exactness)
    ) {
      bestMatch = match;
    }
  });

  return bestMatch;
};

// Backward-compatible helper
export const getAspect = (lon1: number, lon2: number): string | null => getAspectMatch(lon1, lon2)?.label ?? null;

export const getWholeSignHouseNumber = (longitude: number, ascendantLongitude: number | null) => {
  if (ascendantLongitude === null) return null;
  const ascSignIndex = Math.floor(normalizeDegrees(ascendantLongitude) / 30);
  const planetSignIndex = Math.floor(normalizeDegrees(longitude) / 30);
  return ((planetSignIndex - ascSignIndex + 12) % 12) + 1;
};

export const calculateWholeSignHouses = (ascendantLongitude: number | null, planets: PlanetData[]) => {
  if (ascendantLongitude === null) {
    return {
      houses: [] as WholeSignHouse[],
      placements: [] as HousePlacement[],
    };
  }

  const ascSignIndex = Math.floor(normalizeDegrees(ascendantLongitude) / 30);

  const houses = Array.from({ length: 12 }, (_, index) => {
    const signIndex = (ascSignIndex + index) % 12;
    const startLongitude = signIndex * 30;

    return {
      house: index + 1,
      zodiacSign: zodiacSigns[signIndex],
      startLongitude,
      centerLongitude: normalizeDegrees(startLongitude + 15),
      theme: HOUSE_THEMES[index],
      interpretation: `第${index + 1}宫聚焦${HOUSE_THEMES[index]}`,
    } satisfies WholeSignHouse;
  });

  const placements = planets.map((planet) => {
    const house = getWholeSignHouseNumber(planet.longitude, ascendantLongitude) ?? 1;
    const houseTheme = HOUSE_THEMES[house - 1];
    return {
      planetName: planet.name,
      house,
      zodiacSign: getZodiacSignFromLongitude(planet.longitude),
      longitude: planet.longitude,
      interpretation: `${planet.name}落在第${house}宫，强调${houseTheme}`,
    } satisfies HousePlacement;
  });

  return { houses, placements };
};

export const detectTransitEvents = (
  currentPlanets: PlanetData[],
  natalPlanets: PlanetData[],
  orbs?: Partial<AspectOrbConfig>
) => {
  const events = new Map<string, TransitEvent>();

  currentPlanets.forEach((planet) => {
    if (planet.name === '水星' && planet.retrograde) {
      events.set(`retrograde-${planet.name}`, {
        key: `retrograde-${planet.name}`,
        type: 'retrograde',
        label: '水逆窗口',
        severity: 84,
        color: EVENT_COLORS.retrograde,
        description: '水星逆行中，沟通、出行与设备议题被放大。',
      });
    }
  });

  currentPlanets.forEach((transitPlanet) => {
    natalPlanets.forEach((natalPlanet) => {
      const match = getAspectMatch(transitPlanet.longitude, natalPlanet.longitude, {
        transitPlanetName: transitPlanet.name,
        natalPlanetName: natalPlanet.name,
        transitZodiac: getZodiacSignFromLongitude(transitPlanet.longitude),
        natalZodiac: getZodiacSignFromLongitude(natalPlanet.longitude),
        transitRetrograde: transitPlanet.retrograde,
        orbs,
      });

      if (!match?.eventType || !match.eventLabel) return;

      const key = `${match.eventType}-${transitPlanet.name}-${natalPlanet.name}`;
      const severity = Math.max(72, match.score100);

      events.set(key, {
        key,
        type: match.eventType,
        label: match.eventLabel,
        severity,
        color: EVENT_COLORS[match.eventType],
        description: `${transitPlanet.name} 与 ${natalPlanet.name} 形成 ${match.label}，强度 ${severity}/100。`,
      });
    });
  });

  return Array.from(events.values()).sort((a, b) => b.severity - a.severity);
};

const KNOWLEDGE_HOUSE_TIP_CORES: Record<number, string> = {
  1: '自我抬头',
  2: '财感聚焦',
  3: '思路开闸',
  4: '家庭回响',
  5: '灵感爆灯',
  6: '节奏重排',
  7: '关系来电',
  8: '深层换挡',
  9: '信念扩容',
  10: '主场上镜',
  11: '贵人上线',
  12: '暗潮回响',
};

const buildFallbackShortTipText = (planetName: string, house: number) => {
  const prefix = PLANET_TIP_PREFIX[planetName] ?? planetName.slice(0, 2);
  const theme = HOUSE_TIP_THEMES[house - 1] ?? '能量转场';

  let text = `${prefix}闯入主场`;
  if (house === 1) {
    text = `${prefix}贴脸登场`;
  } else if (house === 10) {
    text = `${prefix}主场上镜`;
  } else if (house === 7) {
    text = `${prefix}靠近你了`;
  } else if (house === 5) {
    text = `${prefix}灵感炸开`;
  } else if (house === 8) {
    text = `${prefix}深水翻涌`;
  } else if (theme) {
    text = `${prefix}${theme}`.slice(0, 10);
  }

  return text.slice(0, 10);
};

const compressTipText = (text: string, minLength = 5, maxLength = 10) => {
  const compact = text.replace(/[，。；：、“”‘’（）()\s]/g, '');
  if (!compact) return '';
  if (compact.length <= maxLength) return compact;
  if (compact.length >= minLength) return compact.slice(0, maxLength);
  return compact;
};

const buildKnowledgeShortTipText = (planetName: string, sign: string, house: number) => {
  const interpretation = getPlanetInterpretation(planetName, sign, house);
  if (!interpretation) return null;

  const prefix = PLANET_TIP_PREFIX[planetName] ?? planetName.slice(0, 2);
  const sourceText = [
    interpretation.title,
    interpretation.content,
    interpretation.tags.join(' '),
    ...(interpretation.relatedEntries?.map((entry) => `${entry.title} ${entry.content}`) ?? []),
  ].join(' ');

  const semanticCandidates: Array<{ pattern: RegExp; core: string }> = [
    { pattern: /事业|社会|公众|角色|目标|名望|上镜/, core: '主场上镜' },
    { pattern: /关系|伴侣|合作|互动|联结|镜像/, core: '关系来电' },
    { pattern: /财富|资源|价值|收益|金钱/, core: '财感聚焦' },
    { pattern: /沟通|学习|信息|表达|思维/, core: '思路开闸' },
    { pattern: /家庭|归属|安全|根基|内在/, core: '家庭回响' },
    { pattern: /创造|恋爱|表现|灵感|玩乐/, core: '灵感爆灯' },
    { pattern: /工作|健康|流程|服务|节律/, core: '节奏重排' },
    { pattern: /共享|转化|危机|深层|重组/, core: '深层换挡' },
    { pattern: /远行|信念|学术|认知|探索/, core: '信念扩容' },
    { pattern: /社群|朋友|平台|愿景|人脉/, core: '贵人上线' },
    { pattern: /潜意识|疗愈|退隐|修复|消耗/, core: '暗潮回响' },
    { pattern: /行动|竞争|推进|欲望|冲突/, core: '高燃推进' },
    { pattern: /情绪|安全感|亲密|感受/, core: '情绪有浪' },
    { pattern: /吸引|审美|关系舒适|价值感/, core: '关系升温' },
    { pattern: /机会|幸运|扩张|成长/, core: '机会放大' },
    { pattern: /责任|结构|边界|考验|成熟/, core: '课题压境' },
    { pattern: /启动|直接|争先|火象/, core: '高燃开场' },
    { pattern: /平衡|协商|审美|风象/, core: '关系校准' },
    { pattern: /稳定|现实|土象|建设/, core: '落地成形' },
    { pattern: /共情|水象|感受|想象/, core: '情绪共振' },
  ];

  const matchedSemanticCore = semanticCandidates.find((item) => item.pattern.test(sourceText))?.core;
  const houseCore = KNOWLEDGE_HOUSE_TIP_CORES[house];
  const core = matchedSemanticCore ?? houseCore;
  if (!core) return null;

  const primaryText = compressTipText(`${prefix}${core}`);
  if (primaryText.length >= 5 && primaryText.length <= 10) {
    return primaryText;
  }

  const fallbackText = compressTipText(core);
  if (fallbackText.length >= 5 && fallbackText.length <= 10) {
    return fallbackText;
  }

  return null;
};

export const buildShortTips = (
  transitPlanets: PlanetData[],
  primaryZodiac: string | null,
  placements: HousePlacement[] = []
): ShortTipData[] => {
  if (!primaryZodiac) return [];

  const placementMap = new Map(placements.map((placement) => [placement.planetName, placement]));

  return transitPlanets
    .filter((planet) => getZodiacSignFromLongitude(planet.longitude) === primaryZodiac)
    .map((planet, index) => {
      const placement = placementMap.get(planet.name);
      const house = placement?.house ?? 1;
      const sign = getZodiacSignFromLongitude(planet.longitude);
      const text =
        buildKnowledgeShortTipText(planet.name, sign, house) ??
        buildFallbackShortTipText(planet.name, house);

      return {
        planetName: planet.name,
        text,
        house,
        longitude: planet.longitude,
        priority: 24 - house + (3 - index),
      } satisfies ShortTipData;
    })
    .sort((a, b) => b.priority - a.priority);
};

// Ascendant Utilities

const getEclipticLongitudeOnHorizon = (date: Date, observer: Observer, azimuth: number) => {
  const horizonVector = VectorFromHorizon(new Spherical(0, azimuth, 1), date, 'normal');
  const eclipticVector = RotateVector(Rotation_HOR_ECL(date, observer), horizonVector);
  const projected = Math.hypot(eclipticVector.x, eclipticVector.y);
  const latitude = Math.atan2(eclipticVector.z, projected) * (180 / Math.PI);
  const longitude = normalizeDegrees(Math.atan2(eclipticVector.y, eclipticVector.x) * (180 / Math.PI));
  return { latitude, longitude };
};

export const calculateAscendantLongitude = (date: Date, coordinates: GeoCoordinates): number | null => {
  try {
    const observer = new Observer(coordinates.latitude, coordinates.longitude, 0);
    let previousAzimuth = 0;
    let previousSample = getEclipticLongitudeOnHorizon(date, observer, previousAzimuth);
    let bestSample = { azimuth: previousAzimuth, ...previousSample };

    for (let azimuth = 1; azimuth <= 180; azimuth += 1) {
      const sample = getEclipticLongitudeOnHorizon(date, observer, azimuth);
      if (Math.abs(sample.latitude) < Math.abs(bestSample.latitude)) {
        bestSample = { azimuth, ...sample };
      }

      if (
        previousSample.latitude === 0 ||
        sample.latitude === 0 ||
        previousSample.latitude * sample.latitude < 0
      ) {
        let low = previousAzimuth;
        let high = azimuth;
        let lowSample = previousSample;
        let highSample = sample;

        for (let i = 0; i < 12; i += 1) {
          const mid = (low + high) / 2;
          const midSample = getEclipticLongitudeOnHorizon(date, observer, mid);
          if (Math.abs(midSample.latitude) < 0.0001) {
            return midSample.longitude;
          }

          if (lowSample.latitude * midSample.latitude <= 0) {
            high = mid;
            highSample = midSample;
          } else {
            low = mid;
            lowSample = midSample;
          }
        }

        return Math.abs(lowSample.latitude) <= Math.abs(highSample.latitude)
          ? lowSample.longitude
          : highSample.longitude;
      }

      previousAzimuth = azimuth;
      previousSample = sample;
    }

    return Math.abs(bestSample.latitude) <= 0.35 ? bestSample.longitude : null;
  } catch (error) {
    console.error('Failed to calculate ascendant longitude:', error);
    return null;
  }
};
