// Tarot Data
export type TarotDrawOrientation = '正位' | '逆位';

export interface TarotDrawResult {
  card: string;
  orientation: TarotDrawOrientation;
}

const TAROT_CARD_DATA = [
  "愚者", "魔术师", "女祭司", "皇后", "皇帝", "教皇", "恋人", "战车", 
  "力量", "隐士", "命运之轮", "正义", "倒吊人", "死神", "节制", "恶魔", 
  "高塔", "星星", "月亮", "太阳", "审判", "世界"
];

// Hexagram / LiuYao Data
const HEXAGRAM_DATA = [
  "乾为天", "坤为地", "水雷屯", "山水蒙", "水天需", "天水讼", "地水师", "地天泰",
  "天地否", "天火同人", "火天大有", "地山谦", "雷地豫", "泽雷随", "山风蛊", "地泽临",
  "风地观", "火雷噬嗑", "山火贲", "山地剥", "地雷复", "天雷无妄", "山天大畜", "山雷颐",
  "泽风大过", "坎为水", "离为火", "泽山咸", "雷风恒", "天山遁", "雷天大壮", "火地晋",
  "地火明夷", "风火家人", "火泽睽", "水山蹇", "地水解", "山泽损", "风雷益", "泽天夬",
  "天风姤", "泽地萃", "地风升", "泽水困", "地风井", "泽火革", "火风鼎", "震为雷",
  "艮为山", "风山渐", "雷泽归妹", "雷火丰", "火山旅", "巽为风", "兑为泽", "风水涣",
  "水泽节", "风泽中孚", "雷山小过", "水火既济", "火水未济"
];

// Prompt Resource Helpers
const promptResourceHelpers = {
  cloneList<T>(items: readonly T[]) {
    return [...items];
  },
  randomIndex(randomSource: () => number, maxExclusive: number) {
    return Math.floor(randomSource() * maxExclusive);
  },
  shuffleList<T>(items: readonly T[], randomSource: () => number) {
    const cloned = [...items];
    for (let index = cloned.length - 1; index > 0; index -= 1) {
      const swapIndex = promptResourceHelpers.randomIndex(randomSource, index + 1);
      [cloned[index], cloned[swapIndex]] = [cloned[swapIndex], cloned[index]];
    }
    return cloned;
  },
};

// Data Exports
export const tarotCards = promptResourceHelpers.cloneList(TAROT_CARD_DATA);

export const hexagrams = promptResourceHelpers.cloneList(HEXAGRAM_DATA);

export const drawRandomTarotCards = (
  count = 3,
  randomSource: () => number = Math.random
) => {
  const safeCount = Math.max(0, Math.min(count, TAROT_CARD_DATA.length));
  return promptResourceHelpers.shuffleList(TAROT_CARD_DATA, randomSource).slice(0, safeCount);
};

export const drawRandomTarotSpread = (
  count = 3,
  randomSource: () => number = Math.random
): TarotDrawResult[] =>
  drawRandomTarotCards(count, randomSource).map((card) => ({
    card,
    // Preserve the original 50/50 independent upright/reversed draw.
    orientation: randomSource() < 0.5 ? '正位' : '逆位',
  }));
