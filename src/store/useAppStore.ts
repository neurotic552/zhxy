import { create } from 'zustand';
import type { BaziChart, BaziGender } from '../api/bazi';
import type { LiuyaoChart } from '../api/liuyao';

export interface PlanetData {
  name: string;
  longitude: number;
  retrograde: boolean;
}

export interface PlanetInSector {
  name: string;
  degree: number; // Relative degree within the 30-degree sector
}

export interface PlanetInfo {
  name: string;
  zodiacSign: string;
  retrograde: boolean;
  isZodiac?: boolean;
  advice: string | null;
  loading: boolean;
  planetsInSector?: PlanetInSector[]; // Detailed planet information in this sector
}

export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

export interface HousePlacement {
  planetName: string;
  house: number;
  zodiacSign: string;
  longitude: number;
  interpretation: string;
}

export interface ShortTipData {
  planetName: string;
  text: string;
  house: number;
  longitude: number;
  priority: number;
}

export type AscendantStatus =
  | 'idle'
  | 'needs_location'
  | 'needs_birth_time'
  | 'needs_coordinates'
  | 'ready';

type DivinationMode = 'life' | 'tarot' | 'liuyao' | null;
export type EventInsightMethod = 'tarot' | 'liuyao';

export interface EventInsightEntry {
  text: string;
  updatedAt: number;
}

export interface EventInsightRecord {
  tarot?: EventInsightEntry;
  liuyao?: EventInsightEntry;
}

interface AppState {
  // User Profile State
  birthDate: string;
  birthTime: string;
  birthLocation: string;
  gender: BaziGender;
  timeUnknown: boolean;

  // Chart State
  natalPlanets: PlanetData[]; // Fixed birth chart planets
  basePlanets: PlanetData[]; // The planets at offset 0 (for comparison)
  currentPlanets: PlanetData[]; // The planets at the current offset
  ascendantStatus: AscendantStatus;
  ascendantCoordinates: GeoCoordinates | null;
  ascendantLongitude: number | null; // Requires birth location; reserved for bi-wheel ascendant marker
  sunZodiac: string | null; // The user's actual sun sign
  userZodiac: string | null; // The locked primary zodiac: ascendant first, sun sign fallback
  currentHouses: HousePlacement[];
  shortTips: ShortTipData[];
  baziChart: BaziChart | null;
  liuyaoChart: LiuyaoChart | null;

  // Timeline State
  isRealTime: boolean;
  targetDate: Date | null;
  timelineOffsetDays: number; // Supports fractional day offsets for smooth scrubbing/playback
  isTimelinePlaying: boolean;
  timelinePlaybackSpeed: number;

  // UI State
  isInputWindowOpen: boolean;
  selectedPlanet: PlanetInfo | null;
  activeSector: string | null; // Stage 1: The zodiac sign name whose sector is lit blue
  isMagnified: boolean; // Stage 2: True if the zodiac/planet is zoomed in
  isPopupCollapsed: boolean; // True if the analysis box is minimized
  isTimelineOpen: boolean; // True if the timeline window is open
  isTimelineDragging: boolean; // True if user is dragging the timeline
  showAspects: boolean;
  
  // Divination State
  divinationResult: string | null;
  isDivining: boolean;
  divinationMode: DivinationMode;
  eventInsightHistory: Record<string, EventInsightRecord>;

  // User Profile Actions
  setBirthDate: (date: string) => void;
  setBirthTime: (time: string) => void;
  setBirthLocation: (location: string) => void;
  setGender: (gender: BaziGender) => void;
  setTimeUnknown: (unknown: boolean) => void;

  // Chart Actions
  setNatalPlanets: (planets: PlanetData[]) => void;
  setBasePlanets: (planets: PlanetData[]) => void;
  setCurrentPlanets: (planets: PlanetData[]) => void;
  setAscendantStatus: (status: AscendantStatus) => void;
  setAscendantCoordinates: (coordinates: GeoCoordinates | null) => void;
  setAscendantLongitude: (longitude: number | null) => void;
  setSunZodiac: (zodiac: string | null) => void;
  setUserZodiac: (zodiac: string | null) => void;
  setCurrentHouses: (houses: HousePlacement[]) => void;
  setShortTips: (tips: ShortTipData[]) => void;
  setBaziChart: (chart: BaziChart | null) => void;
  setLiuyaoChart: (chart: LiuyaoChart | null) => void;

  // Timeline Actions
  setIsRealTime: (isRealTime: boolean) => void;
  setTargetDate: (date: Date | null) => void;
  setTimelineOffsetDays: (days: number) => void;
  setIsTimelinePlaying: (isPlaying: boolean) => void;
  setTimelinePlaybackSpeed: (speed: number) => void;

  // UI Actions
  setIsInputWindowOpen: (isOpen: boolean) => void;
  setSelectedPlanet: (info: PlanetInfo | null) => void;
  setActiveSector: (sectorName: string | null) => void;
  setIsMagnified: (isMagnified: boolean) => void;
  setIsPopupCollapsed: (isCollapsed: boolean) => void;
  setIsTimelineOpen: (isOpen: boolean) => void;
  setIsTimelineDragging: (isDragging: boolean) => void;
  setShowAspects: (show: boolean) => void;

  // Divination Actions
  setDivinationResult: (result: string | null) => void;
  appendDivinationResult: (delta: string) => void;
  setIsDivining: (isDivining: boolean) => void;
  setDivinationMode: (mode: DivinationMode) => void;
  upsertEventInsight: (eventKey: string, method: EventInsightMethod, text: string) => void;
  updateSelectedPlanetAdvice: (advice: string) => void;
  appendSelectedPlanetAdvice: (delta: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // User Profile State
  birthDate: '',
  birthTime: '',
  birthLocation: '',
  gender: 'female',
  timeUnknown: false,

  // Chart State
  natalPlanets: [],
  basePlanets: [],
  currentPlanets: [],
  ascendantStatus: 'idle',
  ascendantCoordinates: null,
  ascendantLongitude: null,
  sunZodiac: null,
  userZodiac: null,
  currentHouses: [],
  shortTips: [],
  baziChart: null,
  liuyaoChart: null,

  // Timeline State
  isRealTime: true,
  targetDate: null,
  timelineOffsetDays: 0,
  isTimelinePlaying: false,
  timelinePlaybackSpeed: 1,

  // UI State
  isInputWindowOpen: true,
  selectedPlanet: null,
  activeSector: null,
  isMagnified: false,
  isPopupCollapsed: false,
  isTimelineOpen: true,
  isTimelineDragging: false,
  showAspects: true,
  
  divinationResult: null,
  isDivining: false,
  divinationMode: null,
  eventInsightHistory: {},

  // User Profile Actions
  setBirthDate: (date) => set({ birthDate: date }),
  setBirthTime: (time) => set({ birthTime: time }),
  setBirthLocation: (birthLocation) => set({ birthLocation }),
  setGender: (gender) => set({ gender }),
  setTimeUnknown: (unknown) => set({ timeUnknown: unknown }),

  // Chart Actions
  setNatalPlanets: (planets) => set({ natalPlanets: planets }),
  setBasePlanets: (planets) => set({ basePlanets: planets }),
  setCurrentPlanets: (planets) => set({ currentPlanets: planets }),
  setAscendantStatus: (ascendantStatus) => set({ ascendantStatus }),
  setAscendantCoordinates: (ascendantCoordinates) => set({ ascendantCoordinates }),
  setAscendantLongitude: (ascendantLongitude) => set({ ascendantLongitude }),
  setSunZodiac: (sunZodiac) => set({ sunZodiac }),
  setUserZodiac: (zodiac) => set({ userZodiac: zodiac }),
  setCurrentHouses: (currentHouses) => set({ currentHouses }),
  setShortTips: (shortTips) => set({ shortTips }),
  setBaziChart: (baziChart) => set({ baziChart }),
  setLiuyaoChart: (liuyaoChart) => set({ liuyaoChart }),

  // Timeline Actions
  setIsRealTime: (isRealTime) => set({ isRealTime }),
  setTargetDate: (date) => set({ targetDate: date }),
  setTimelineOffsetDays: (days) => set({ timelineOffsetDays: days }),
  setIsTimelinePlaying: (isTimelinePlaying) => set({ isTimelinePlaying }),
  setTimelinePlaybackSpeed: (timelinePlaybackSpeed) => set({ timelinePlaybackSpeed }),

  // UI Actions
  setIsInputWindowOpen: (isOpen) => set({ isInputWindowOpen: isOpen }),
  setSelectedPlanet: (info) => set({ selectedPlanet: info }),
  setActiveSector: (sectorName) => set({ activeSector: sectorName }),
  setIsMagnified: (isMagnified) => set({ isMagnified }),
  setIsPopupCollapsed: (isPopupCollapsed) => set({ isPopupCollapsed }),
  setIsTimelineOpen: (isTimelineOpen) => set({ isTimelineOpen }),
  setIsTimelineDragging: (isTimelineDragging) => set({ isTimelineDragging }),
  setShowAspects: (showAspects) => set({ showAspects }),

  // Divination Actions
  setDivinationResult: (result) => set({ divinationResult: result }),
  appendDivinationResult: (delta) => set((state) => ({
    divinationResult: (state.divinationResult || '') + delta
  })),
  setIsDivining: (isDivining) => set({ isDivining }),
  setDivinationMode: (mode) => set({ divinationMode: mode }),
  upsertEventInsight: (eventKey, method, text) => set((state) => ({
    eventInsightHistory: {
      ...state.eventInsightHistory,
      [eventKey]: {
        ...state.eventInsightHistory[eventKey],
        [method]: {
          text,
          updatedAt: Date.now(),
        },
      },
    },
  })),
  updateSelectedPlanetAdvice: (advice) => set((state) => ({
    selectedPlanet: state.selectedPlanet ? { ...state.selectedPlanet, advice, loading: false } : null
  })),
  appendSelectedPlanetAdvice: (delta) => set((state) => ({
    selectedPlanet: state.selectedPlanet
      ? {
          ...state.selectedPlanet,
          advice: (state.selectedPlanet.advice || '') + delta,
          loading: false,
        }
      : null
  })),
}));
