import React, { useMemo, useEffect, useRef, useState, Suspense } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import { EffectComposer, ChromaticAberration, Noise, Vignette, Scanline, Glitch } from '@react-three/postprocessing';
import { BlendFunction, GlitchMode } from 'postprocessing';
import * as THREE from 'three';
import { Planet } from './Planet';
import { ZodiacSign } from './ZodiacSign';
import ZodiacLines from './ZodiacLines';
import { GlitchStars } from './GlitchStars';
import { PlanetData, useAppStore } from '../../store/useAppStore';
import { useMobile } from '../../hooks/useMobile';
import {
  AspectMatch,
  WholeSignHouse,
  buildShortTips,
  calculateWholeSignHouses,
  getAspectMatch,
  getZodiacSignFromLongitude,
  zodiacSigns,
} from '../../api/astrology';
import { generateHalftoneTexture, generateInkTexture } from '../../utils/textureGenerator';

// Core Config
const sceneConfig = {
  orbit: {
    outerPlanetConfig: {
      '太阳': { radius: 8.2, color: '#FFD700', size: 0.8 },
      '月亮': { radius: 7.1, color: '#C0C0C0', size: 0.45 },
      '水星': { radius: 9.5, color: '#A0522D', size: 0.34 },
      '金星': { radius: 10.7, color: '#FFB6C1', size: 0.55 },
      '火星': { radius: 11.9, color: '#FF4500', size: 0.44 },
      '木星': { radius: 13.1, color: '#DEB887', size: 1.0 },
      '土星': { radius: 14.3, color: '#F4A460', size: 0.92 },
    } as Record<string, { radius: number; color: string; size: number }>,
    natalPlanetConfig: {
      '太阳': { radius: 2.0, color: '#B7C8FF', size: 0.38 },
      '月亮': { radius: 2.5, color: '#B7C8FF', size: 0.28 },
      '水星': { radius: 3.1, color: '#8EA8FF', size: 0.22 },
      '金星': { radius: 3.7, color: '#B7C8FF', size: 0.26 },
      '火星': { radius: 4.3, color: '#8EA8FF', size: 0.24 },
      '木星': { radius: 4.9, color: '#B7C8FF', size: 0.34 },
      '土星': { radius: 5.5, color: '#8EA8FF', size: 0.32 },
    } as Record<string, { radius: number; color: string; size: number }>,
  },
  layout: {
    natalChartRatio: 0.5,
    mobileNatalChartRatio: 0.6,
    natalChartRadius: 6.6,
    transitWheelRadius: 15.6,
  },
  visual: {
    palette: {
      ink: '#05050B',
      paper: '#F7F2FF',
      violet: '#A855F7',
      cyan: '#22D3EE',
      magenta: '#FF4FD8',
      yellow: '#FFE45C',
      orange: '#FF7A00',
      hotPink: '#FF2D8D',
    },
    lineJitter: {
      natal: 0.055,
      transit: 0.032,
      zodiac: 0.05,
    },
    print: {
      panelShift: 0.045,
      grainOpacity: 0.08,
      halftoneOpacity: 0.12,
    },
    motionDecor: {
      speedLineOpacity: 0.42,
      speedLinePeakOpacity: 0.58,
    },
  },
  aspect: {
    primaryLimit: 5,
    orbs: {
      major: 8,
      minor: 4,
    },
    peakTopCount: 2,
    peakExactnessThreshold: 0.66,
    peakDeviationThreshold: 2.1,
    triggerExactnessThreshold: 0.82,
    majorEventScoreThreshold: 82,
    score: {
      scoreWeight: 1.1,
      priorityWeight: 14,
      exactnessWeight: 18,
      eventBonus: 16,
      categoryBonus: 8,
      deviationPenalty: 1.4,
    },
    bridge: {
      baseBeamWidth: 0.026,
      strengthBeamWidth: 0.03,
      exactnessBeamWidth: 0.018,
      priorityBeamWidth: 0.002,
      scoreBeamWidth: 0.018,
      eventBeamBoost: 0.024,
      baseParticleScale: 0.82,
      strengthParticleScale: 0.56,
      exactnessParticleScale: 0.24,
      scoreParticleScale: 0.3,
      eventParticleBoost: 0.28,
    },
  },
  energyField: {
    segments: 96,
    fps: 12,
    smoothing: 7.5,
    pulseDecay: 5.2,
    rings: {
      outerRatio: 0.72,
      outerOpacity: 0.82,
      outerScale: 1.15,
      innerRatio: 0.44,
      innerOpacity: 0.74,
      innerScale: 1.02,
    },
  },
  ascendant: {
    markerStartRatio: 0.86,
    markerEndRatio: 1.08,
    markerLabelRatio: 1.18,
    placeholderPanel: {
      outer: { width: 2.55, height: 0.92, opacity: 0.72 },
      inner: { width: 2.35, height: 0.72, opacity: 0.08 },
    },
    placeholderOffset: {
      x: -0.42,
      y: 0.08,
      z: 0.58,
    },
  },
  natalPanel: {
    shadow: { radiusRatio: 0.98, y: -0.15, scaleX: 1.06, scaleZ: 1.06, opacity: 0.66 },
    baseDisc: { radiusRatio: 0.94, y: -0.07, opacity: 0.98 },
    halftoneDisc: { radiusRatio: 0.935, y: -0.066, opacity: 0.06 },
    inkDisc: { radiusRatio: 0.932, y: -0.064, opacity: 0.075 },
    heavyInkDisc: { radiusRatio: 0.928, y: -0.063, opacity: 0.065 },
    outerRing: { innerRatio: 0.9, outerRatio: 0.97, y: -0.062, opacity: 0.9 },
    highlightRing: { innerRatio: 0.905, outerRatio: 0.955, y: -0.058, opacity: 0.98 },
    fillRing: { innerRatio: 0.12, outerRatio: 0.92, y: -0.04, opacity: 0.14 },
  },
  transitFrame: {
    tickInnerOffset: 0.35,
    tickOuterOffset: 0.15,
    labelRadiusOffset: 0.7,
    labelAngleOffset: 15,
    innerRingOffset: 0.6,
  },
  house: {
    labelRadiusRatio: 0.69,
    markerRadiusRatio: 0.79,
    labelYOffset: 0.02,
    markerOpacity: 0.12,
  },
};

// Core Types
type AspectTone = 'tense' | 'harmonic' | 'special';

interface AspectConnectionData {
  key: string;
  label: string;
  points: THREE.Vector3[];
  color: string;
  accent: string;
  opacity: number;
  pulseSpeed: number;
  priority: number;
  tone: AspectTone;
  strength: number;
  exactness: number;
  separation: number;
  deviation: number;
  score: number;
  score100: number;
  beamWidth: number;
  particleScale: number;
  energyLongitude: number;
  category: 'major' | 'minor';
  eventType: string | null;
  eventLabel: string | null;
  eventIntensity: number;
  isPrimary?: boolean;
  isPeak?: boolean;
  isMajorEvent?: boolean;
}

interface SmoothedAspectConnection extends AspectConnectionData {
  points: THREE.Vector3[];
  strength: number;
  exactness: number;
  opacity: number;
  beamWidth: number;
  particleScale: number;
  eventPulse: number;
}

interface EnergyFieldInfluence {
  longitude: number;
  strength: number;
  tone: AspectTone;
  pulseSpeed: number;
  phaseOffset: number;
}

interface EnergyFieldState {
  amplitude: number;
  speed: number;
  jitter: number;
  chaos: number;
  spike: number;
  flow: number;
  influences: EnergyFieldInfluence[];
}

// Engines
// Engine Utilities
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const getAngularDistance = (a: number, b: number) => {
  const diff = Math.abs(a - b) % (Math.PI * 2);
  return diff > Math.PI ? Math.PI * 2 - diff : diff;
};

const getDiscPosition = (radius: number, longitude: number) => {
  const angle = (longitude * Math.PI) / 180;
  return new THREE.Vector3(radius * Math.cos(angle), 0, -radius * Math.sin(angle));
};

const aspectEngine = {
  calculateScore(aspectMatch: AspectMatch) {
    return (
      aspectMatch.score100 * sceneConfig.aspect.score.scoreWeight +
      aspectMatch.priority * sceneConfig.aspect.score.priorityWeight +
      aspectMatch.exactness * sceneConfig.aspect.score.exactnessWeight +
      (aspectMatch.eventType ? sceneConfig.aspect.score.eventBonus : 0) +
      (aspectMatch.category === 'major' ? sceneConfig.aspect.score.categoryBonus : 0) -
      aspectMatch.deviation * sceneConfig.aspect.score.deviationPenalty
    );
  },

  classify(aspectMatch: AspectMatch, isRetrograde: boolean) {
    const { key, strength, eventType, eventIntensity, category } = aspectMatch;
    const retrogradeBoost = isRetrograde ? 0.04 : 0;
    const eventBoost = eventType ? eventIntensity * 0.16 : 0;

    if (key === 'conjunction') {
      return {
        color: eventType ? '#F97316' : '#F59E0B',
        accent: '#FBBF24',
        opacity: 0.6 + strength * 0.18 + retrogradeBoost + eventBoost,
        pulseSpeed: 2.1 + strength * 1.15 + eventIntensity * 0.7,
        priority: 4,
        tone: 'special' as AspectTone,
      };
    }

    if (key === 'square' || key === 'opposition') {
      return {
        color: eventType ? '#DC2626' : '#FF4D4F',
        accent: eventType ? '#FB7185' : '#F97316',
        opacity: 0.64 + strength * 0.18 + retrogradeBoost * 0.5 + eventBoost,
        pulseSpeed: 3.1 + strength * 1.9 + eventIntensity * 0.8,
        priority: 3,
        tone: 'tense' as AspectTone,
      };
    }

    return {
      color: category === 'minor' ? '#A855F7' : '#22D3EE',
      accent: category === 'minor' ? '#C084FC' : '#06B6D4',
      opacity: 0.48 + strength * 0.16 + eventBoost * 0.8,
      pulseSpeed: 1.9 + strength * 1.2 + eventIntensity * 0.55,
      priority: category === 'minor' ? 0 : 1,
      tone: category === 'minor' ? ('special' as AspectTone) : ('harmonic' as AspectTone),
    };
  },

  buildConnections(currentPlanets: PlanetData[], natalPlanets: PlanetData[], natalRadiusScale: number = 1) {
    const items: AspectConnectionData[] = [];

    currentPlanets.forEach((transitPlanet) => {
      const transitConfig = sceneConfig.orbit.outerPlanetConfig[transitPlanet.name];
      if (!transitConfig) return;

      natalPlanets.forEach((natalPlanet) => {
        const natalConfig = sceneConfig.orbit.natalPlanetConfig[natalPlanet.name];
        if (!natalConfig) return;

        const aspectMatch = getAspectMatch(transitPlanet.longitude, natalPlanet.longitude, {
          transitPlanetName: transitPlanet.name,
          natalPlanetName: natalPlanet.name,
          transitZodiac: getZodiacSignFromLongitude(transitPlanet.longitude),
          natalZodiac: getZodiacSignFromLongitude(natalPlanet.longitude),
          transitRetrograde: transitPlanet.retrograde,
          orbs: sceneConfig.aspect.orbs,
        });
        if (!aspectMatch) return;

        const style = aspectEngine.classify(aspectMatch, transitPlanet.retrograde);
        const transitPos = getDiscPosition(transitConfig.radius, transitPlanet.longitude);
        const natalPos = getDiscPosition(natalConfig.radius * natalRadiusScale, natalPlanet.longitude);
        const score = aspectEngine.calculateScore(aspectMatch);

        items.push({
          key: `${transitPlanet.name}-${natalPlanet.name}-${aspectMatch.key}`,
          label: aspectMatch.label,
          points: [transitPos, natalPos],
          color: style.color,
          accent: style.accent,
          opacity: style.opacity,
          pulseSpeed: style.pulseSpeed,
          priority: style.priority,
          tone: style.tone,
          strength: aspectMatch.strength,
          exactness: aspectMatch.exactness,
          separation: aspectMatch.separation,
          deviation: aspectMatch.deviation,
          score,
          score100: aspectMatch.score100,
          beamWidth:
            sceneConfig.aspect.bridge.baseBeamWidth +
            aspectMatch.strength * sceneConfig.aspect.bridge.strengthBeamWidth +
            aspectMatch.exactness * sceneConfig.aspect.bridge.exactnessBeamWidth +
            aspectMatch.priority * sceneConfig.aspect.bridge.priorityBeamWidth +
            (aspectMatch.score100 / 100) * sceneConfig.aspect.bridge.scoreBeamWidth +
            aspectMatch.eventIntensity * sceneConfig.aspect.bridge.eventBeamBoost,
          particleScale:
            sceneConfig.aspect.bridge.baseParticleScale +
            aspectMatch.strength * sceneConfig.aspect.bridge.strengthParticleScale +
            aspectMatch.exactness * sceneConfig.aspect.bridge.exactnessParticleScale +
            (aspectMatch.score100 / 100) * sceneConfig.aspect.bridge.scoreParticleScale +
            aspectMatch.eventIntensity * sceneConfig.aspect.bridge.eventParticleBoost,
          energyLongitude: natalPlanet.longitude,
          category: aspectMatch.category,
          eventType: aspectMatch.eventType,
          eventLabel: aspectMatch.eventLabel,
          eventIntensity: aspectMatch.eventIntensity,
        });
      });
    });

    return items
      .sort((a, b) => b.score - a.score)
      .map((item, index) => ({
        ...item,
        isPrimary: index < sceneConfig.aspect.primaryLimit,
        isPeak:
          index < sceneConfig.aspect.peakTopCount &&
          item.exactness > sceneConfig.aspect.peakExactnessThreshold &&
          item.deviation < sceneConfig.aspect.peakDeviationThreshold,
        isMajorEvent:
          Boolean(item.eventType) &&
          (item.score100 >= sceneConfig.aspect.majorEventScoreThreshold || item.eventIntensity > 0.78),
      }));
  },
};

const energyFieldEngine = {
  createIdleState(): EnergyFieldState {
    return {
      amplitude: 0.18,
      speed: 0.28,
      jitter: 0.0055,
      chaos: 0.08,
      spike: 0.05,
      flow: 0.22,
      influences: [],
    };
  },

  buildState(connections: AspectConnectionData[]): EnergyFieldState {
    const primaryConnections = connections.filter((connection) => connection.isPrimary).slice(0, 4);

    if (primaryConnections.length === 0) {
      return energyFieldEngine.createIdleState();
    }

    const totals = primaryConnections.reduce(
      (acc, connection) => {
        const weightedStrength = connection.strength * (1 + (connection.priority - 1) * 0.18);
        acc.total += weightedStrength;
        acc[connection.tone] += weightedStrength;
        return acc;
      },
      { total: 0, tense: 0, harmonic: 0, special: 0 }
    );

    const normalize = (value: number) => clamp01(value / Math.max(totals.total, 1));
    const tenseRatio = normalize(totals.tense);
    const harmonicRatio = normalize(totals.harmonic);
    const specialRatio = normalize(totals.special);
    const densityBoost = clamp01(primaryConnections.length / 4);

    return {
      amplitude: clamp01(0.34 + totals.total * 0.32),
      speed: 0.28 + tenseRatio * 0.46 + harmonicRatio * 0.2 + specialRatio * 0.34 + densityBoost * 0.1,
      jitter: 0.006 + tenseRatio * 0.026 + specialRatio * 0.018 + harmonicRatio * 0.005,
      chaos: 0.16 + tenseRatio * 0.42 + specialRatio * 0.48,
      spike: 0.12 + specialRatio * 0.98,
      flow: 0.26 + harmonicRatio * 0.7,
      influences: primaryConnections.map((connection, index) => ({
        longitude: connection.energyLongitude,
        strength: connection.strength,
        tone: connection.tone,
        pulseSpeed: connection.pulseSpeed,
        phaseOffset: index * 0.83 + connection.energyLongitude * 0.014,
      })),
    };
  },

  buildOrbitPoints(radius: number, isNatal: boolean) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= sceneConfig.energyField.segments; i++) {
      const angle = (i / sceneConfig.energyField.segments) * Math.PI * 2;
      const roughRadius = isNatal
        ? radius + Math.sin(angle * 6) * 0.035 + Math.cos(angle * 11) * 0.02
        : radius;
      pts.push(new THREE.Vector3(roughRadius * Math.cos(angle), 0, -roughRadius * Math.sin(angle)));
    }
    return pts;
  },

  calculateOffset({
    angle,
    index,
    steppedTime,
    phase,
    energyScale,
    energyField,
  }: {
    angle: number;
    index: number;
    steppedTime: number;
    phase: number;
    energyScale: number;
    energyField: EnergyFieldState;
  }) {
    const breathing =
      Math.sin(steppedTime * (0.36 + energyField.speed * 0.12) + phase) *
      (0.014 + energyField.amplitude * 0.012);

    let radiusOffset = breathing;

    energyField.influences.forEach((influence) => {
      const influenceAngle = (influence.longitude * Math.PI) / 180;
      const angularDistance = getAngularDistance(angle, influenceAngle);
      const width = influence.tone === 'harmonic' ? 0.44 : influence.tone === 'special' ? 0.34 : 0.22;
      const falloff = Math.exp(-((angularDistance / width) ** 2));
      const localizedFalloff = falloff ** 0.58;
      const hotspotBoost = 1 + localizedFalloff * 0.9;
      const drivenTime = steppedTime * influence.pulseSpeed * 0.68 + influence.phaseOffset + phase;

      if (influence.tone === 'tense') {
        const jaggedWave =
          Math.sin(drivenTime * 1.35 + angularDistance * 9) * 0.65 +
          Math.sin(drivenTime * 3.1 + angularDistance * 15) * 0.35;
        radiusOffset +=
          localizedFalloff *
          influence.strength *
          energyScale *
          hotspotBoost *
          (0.082 + energyField.amplitude * 0.12) *
          jaggedWave;
        radiusOffset +=
          localizedFalloff *
          influence.strength *
          energyField.jitter *
          1.2 *
          Math.sin(drivenTime * 6.6 + index * 0.92);
        return;
      }

      if (influence.tone === 'harmonic') {
        const smoothWave = Math.sin(drivenTime * 0.82 + angularDistance * 4.2);
        radiusOffset +=
          localizedFalloff *
          influence.strength *
          energyScale *
          hotspotBoost *
          (0.052 + energyField.flow * 0.07) *
          smoothWave;
        return;
      }

      const recoveryPulse = Math.sin(drivenTime * 1.12 + angularDistance * 5.5);
      const spike = Math.max(0, Math.sin(drivenTime * 2.7 + influence.phaseOffset * 1.7));
      const scramble = Math.sin(drivenTime * 5.1 + angularDistance * 12.5) * energyField.chaos * 0.42;
      radiusOffset +=
        localizedFalloff *
        influence.strength *
        energyScale *
        hotspotBoost *
        (0.062 + energyField.amplitude * 0.082) *
        (recoveryPulse * 0.65 + spike * energyField.spike * 0.55 + scramble);
    });

    return radiusOffset;
  },

  calculateAmbientJitter({
    angle,
    steppedTime,
    phase,
    energyField,
  }: {
    angle: number;
    steppedTime: number;
    phase: number;
    energyField: EnergyFieldState;
  }) {
    return (
      Math.sin(angle * 11 + steppedTime * (1.5 + energyField.speed * 0.7) + phase) * energyField.jitter * 0.6 +
      Math.cos(angle * 17 - steppedTime * 1.9 + phase) * energyField.jitter * 0.4
    );
  },

  syncSmoothedConnections(
    map: Map<string, SmoothedAspectConnection>,
    connections: AspectConnectionData[]
  ) {
    const nextKeys = new Set(connections.map((connection) => connection.key));

    connections.forEach((connection) => {
      const existing = map.get(connection.key);
      if (!existing) {
        map.set(connection.key, {
          ...connection,
          points: connection.points.map((point) => point.clone()),
          eventPulse: 0,
        });
        return;
      }

      existing.label = connection.label;
      existing.color = connection.color;
      existing.accent = connection.accent;
      existing.pulseSpeed = connection.pulseSpeed;
      existing.priority = connection.priority;
      existing.tone = connection.tone;
      existing.separation = connection.separation;
      existing.deviation = connection.deviation;
      existing.score = connection.score;
      existing.energyLongitude = connection.energyLongitude;
      existing.isPrimary = connection.isPrimary;
      existing.isPeak = connection.isPeak;
    });

    Array.from(map.keys()).forEach((key) => {
      if (!nextKeys.has(key)) {
        map.delete(key);
      }
    });
  },

  stepSmoothedConnections({
    map,
    connections,
    delta,
  }: {
    map: Map<string, SmoothedAspectConnection>;
    connections: AspectConnectionData[];
    delta: number;
  }) {
    const smoothing = 1 - Math.exp(-delta * sceneConfig.energyField.smoothing);
    const pulseDecay = 1 - Math.exp(-delta * sceneConfig.energyField.pulseDecay);
    let changed = false;

    connections.forEach((targetConnection) => {
      const smoothed = map.get(targetConnection.key);
      if (!smoothed) return;

      smoothed.points.forEach((point, index) => {
        point.lerp(targetConnection.points[index], smoothing);
      });
      smoothed.strength += (targetConnection.strength - smoothed.strength) * smoothing;
      smoothed.exactness += (targetConnection.exactness - smoothed.exactness) * smoothing;
      smoothed.opacity += (targetConnection.opacity - smoothed.opacity) * smoothing;
      smoothed.beamWidth += (targetConnection.beamWidth - smoothed.beamWidth) * smoothing;
      smoothed.particleScale += (targetConnection.particleScale - smoothed.particleScale) * smoothing;

      const shouldTriggerPulse =
        targetConnection.isPeak &&
        targetConnection.exactness > sceneConfig.aspect.triggerExactnessThreshold &&
        smoothed.exactness <= sceneConfig.aspect.triggerExactnessThreshold;

      if (shouldTriggerPulse) {
        smoothed.eventPulse = 1;
      } else {
        smoothed.eventPulse += (0 - smoothed.eventPulse) * pulseDecay;
      }

      changed = true;
    });

    return changed;
  },
};

// Visual Components
// Scene Primitives
const Earth: React.FC = () => {
  const earthRef = useRef<THREE.Mesh>(null);
  
  // Hand-drawn Ink & Halftone textures
  const { halftoneTex, inkTex } = useMemo(() => ({
    halftoneTex: generateHalftoneTexture(256, 3, 10, '#0000FF'), // Blue dots for Earth
    inkTex: generateInkTexture(512, 0.6)
  }), []);

  // Stop-motion rotation
  const fps = 8;
  const step = 1 / fps;
  const offsetRef = useRef(Math.random() * step);
  const lastTimeRef = useRef(0);

  useFrame((state) => {
    const time = state.clock.elapsedTime - offsetRef.current;
    if (time - lastTimeRef.current > step) {
      if (earthRef.current) earthRef.current.rotation.y += 0.05;
      lastTimeRef.current = time - (time % step);
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* 1. Ink Outline */}
      <mesh scale={1.15}>
        <sphereGeometry args={[1.0, 16, 16]} />
        <meshBasicMaterial color="#000000" side={THREE.BackSide} />
      </mesh>

      {/* 2. Main Stylized Earth with Halftone */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[1.0, 32, 32]} />
        <meshStandardMaterial 
          color="#1E90FF" 
          roughness={1}
          metalness={0}
          map={inkTex} // Apply hand-drawn ink texture
          bumpMap={inkTex}
          bumpScale={0.02}
        />
        {/* Halftone Layer */}
        <mesh scale={1.01}>
          <sphereGeometry args={[1.0, 32, 32]} />
          <meshPhongMaterial 
            transparent 
            opacity={0.4} 
            color="#000000"
            alphaMap={halftoneTex} // Apply Ben-Day dots via alpha map
            side={THREE.DoubleSide}
          />
        </mesh>
      </mesh>

      <Html distanceFactor={15} position={[0, 1.4, 0]} center zIndexRange={[100, 0]}>
        <div
          className={`transition-all duration-300 pointer-events-none px-3 py-1 rounded-sm bg-comic-black border-[3px] border-black text-xs font-black italic tracking-widest text-white shadow-[6px_6px_0px_#000] halftone-bg-light opacity-80`}
          style={{ transform: 'translate3d(0, -50%, 0) skewX(-12deg)' }}
        >
          地球 (OBSERVER)
        </div>
      </Html>
    </group>
  );
};

const OrbitRing: React.FC<{ radius: number; variant?: 'natal' | 'transit'; hideWhiteStroke?: boolean }> = ({
  radius,
  variant = 'transit',
  hideWhiteStroke = false,
}) => {
  const halftoneTex = useMemo(() => generateHalftoneTexture(128, 2, 8, '#FFFFFF'), []);
  const isNatal = variant === 'natal';
  
  const points = useMemo(() => energyFieldEngine.buildOrbitPoints(radius, isNatal), [radius, isNatal]);
  const accentPoints = useMemo(
    () =>
      points.map((point, index) => {
        const clone = point.clone();
        clone.x += Math.sin(index * 0.8) * sceneConfig.visual.lineJitter[isNatal ? 'natal' : 'transit'] * 0.9;
        clone.z += Math.cos(index * 0.65) * sceneConfig.visual.lineJitter[isNatal ? 'natal' : 'transit'] * 0.9;
        return clone;
      }),
    [points, isNatal]
  );

  const lineGeometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points]);
  const accentGeometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(accentPoints), [accentPoints]);
  
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.028, 0]}>
        <ringGeometry args={[radius - 0.14, radius + 0.14, 128]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={isNatal ? 0.16 : 0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Halftone print band to separate the chart from the background */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <ringGeometry args={[radius - 0.08, radius + 0.08, 128]} />
        <meshBasicMaterial
          color={sceneConfig.visual.palette.paper}
          transparent
          opacity={isNatal ? sceneConfig.visual.print.halftoneOpacity : sceneConfig.visual.print.halftoneOpacity * 0.46}
          alphaMap={halftoneTex}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* 1. Dark Ink Base */}
      <primitive object={new THREE.Line(lineGeometry, new THREE.LineBasicMaterial({ 
        color: '#000000', 
        transparent: true, 
        opacity: isNatal ? 0.78 : 0.24,
        linewidth: 4
      }))} />
      
      {/* 2. White comic stroke */}
      {!hideWhiteStroke && (
        <primitive object={new THREE.Line(lineGeometry, new THREE.LineBasicMaterial({ 
          color: sceneConfig.visual.palette.paper, 
          transparent: true, 
          opacity: isNatal ? 0.74 : 0.18,
          linewidth: 2
        }))} />
      )}

      {/* 3. CMYK print stroke */}
      <primitive object={new THREE.Line(accentGeometry, new THREE.LineDashedMaterial({ 
        color: sceneConfig.visual.palette.magenta, 
        transparent: true, 
        opacity: isNatal ? 0.22 : 0.08,
        dashSize: 0.12,
        gapSize: 0.18,
        scale: 1
      }))} />
      <primitive object={new THREE.Line(accentGeometry, new THREE.LineDashedMaterial({ 
        color: sceneConfig.visual.palette.cyan, 
        transparent: true, 
        opacity: isNatal ? 0.14 : 0.06,
        dashSize: 0.08,
        gapSize: 0.22,
        scale: 1
      }))} />
    </group>
  );
};

const TransitWheelFrame: React.FC = () => {
  const tickGeometry = useMemo(() => {
    const items: Array<{ points: THREE.Vector3[]; sign: string; labelPos: THREE.Vector3 }> = [];

    zodiacSigns.forEach((sign, index) => {
      const angleDeg = index * 30;
      const start = getDiscPosition(
        sceneConfig.layout.transitWheelRadius - sceneConfig.transitFrame.tickInnerOffset,
        angleDeg
      );
      const end = getDiscPosition(
        sceneConfig.layout.transitWheelRadius + sceneConfig.transitFrame.tickOuterOffset,
        angleDeg
      );
      const labelPos = getDiscPosition(
        sceneConfig.layout.transitWheelRadius + sceneConfig.transitFrame.labelRadiusOffset,
        angleDeg + sceneConfig.transitFrame.labelAngleOffset
      );
      items.push({ points: [start, end], sign, labelPos });
    });

    return items;
  }, []);

  return (
    <group>
      <OrbitRing radius={sceneConfig.layout.transitWheelRadius} variant="transit" />
      <OrbitRing
        radius={sceneConfig.layout.transitWheelRadius - sceneConfig.transitFrame.innerRingOffset}
        variant="transit"
      />
      {tickGeometry.map((tick) => {
        const geometry = new THREE.BufferGeometry().setFromPoints(tick.points);
        const line = new THREE.Line(
          geometry,
          new THREE.LineBasicMaterial({ color: '#F3F0F8', transparent: true, opacity: 0.28, depthWrite: false })
        );
        return (
          <group key={tick.sign}>
            <primitive object={line} />
            <Html distanceFactor={20} position={[tick.labelPos.x, 0.08, tick.labelPos.z]} center zIndexRange={[80, 0]}>
              <div className="pointer-events-none text-[10px] font-black italic tracking-[0.18em] text-[#D8D4E8] opacity-70">
                {tick.sign}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
};

const MainZodiacBadge: React.FC = () => {
  const isMobile = useMobile();
  const sunZodiac = useAppStore((state) => state.sunZodiac);
  const userZodiac = useAppStore((state) => state.userZodiac);
  const ascendantLongitude = useAppStore((state) => state.ascendantLongitude);

  if (!sunZodiac) return null;

  const ascendantSign = ascendantLongitude === null ? null : getZodiacSignFromLongitude(ascendantLongitude);

  return (
    <div className={`pointer-events-none absolute z-20 border-[4px] border-black bg-comic-black/95 halftone-bg-light shadow-[8px_8px_0px_#000] ${
      isMobile ? 'left-3 top-3 w-[170px] px-3 py-2' : 'left-6 top-6 w-[230px] px-4 py-3'
    }`}>
      <div className="relative flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div
            className="inline-block w-fit px-2 py-1 text-[9px] font-black italic tracking-[0.18em] text-white border-[3px] border-black shadow-[4px_4px_0px_#111827]"
            style={{ backgroundColor: '#8B5CF6' }}
          >
            SUN SIGN
          </div>
          {(ascendantSign || (userZodiac && userZodiac !== sunZodiac)) && (
            <div className="inline-block w-fit px-2 py-1 text-[9px] font-black italic tracking-[0.16em] text-white border-[3px] border-black shadow-[4px_4px_0px_#111827] bg-comic-black">
              ASC {(ascendantSign || userZodiac || '').replace('座', '')}
            </div>
          )}
        </div>

        <div className={`${isMobile ? 'text-[20px]' : 'text-[28px]'} leading-none font-black italic text-white tracking-[0.04em]`}>
          {sunZodiac}
        </div>

        <div className={`${isMobile ? 'text-[8px]' : 'text-[10px]'} leading-tight font-black italic tracking-[0.14em] text-white/72 uppercase`}>
          {ascendantSign ? `RISING ${ascendantSign.replace('座', '')}` : 'SOLAR-LED DISPLAY'}
        </div>
      </div>
    </div>
  );
};

const SpeedLines: React.FC = () => {
  const isDragging = useAppStore((state) => state.isTimelineDragging);
  const isMagnified = useAppStore((state) => state.isMagnified);
  const isTimelinePlaying = useAppStore((state) => state.isTimelinePlaying);
  const groupRef = useRef<THREE.Group>(null);
  
  const lines = useMemo(() => {
    const pts = [];
    for (let i = 0; i < 50; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 5 + Math.random() * 20;
      const length = 5 + Math.random() * 10;
      pts.push(
        new THREE.Vector3(radius * Math.cos(angle), radius * Math.sin(angle), -50),
        new THREE.Vector3(radius * Math.cos(angle), radius * Math.sin(angle), -50 + length)
      );
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);

  useFrame((state) => {
    if (groupRef.current) {
      const visible = isDragging || isTimelinePlaying || isMagnified;
      groupRef.current.visible = visible;
      if (visible) {
        groupRef.current.children.forEach((child: any) => {
          child.material.opacity =
            (isDragging ? sceneConfig.visual.motionDecor.speedLinePeakOpacity : sceneConfig.visual.motionDecor.speedLineOpacity) *
            (0.65 + Math.random() * 0.35);
        });
      }
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ 
        color: sceneConfig.visual.palette.paper, 
        transparent: true, 
        opacity: 0, 
        linewidth: 2 
      }))} />
    </group>
  );
};

const TransitPlanetLayer: React.FC<{ planets: PlanetData[] }> = ({ planets }) => {
  return (
    <>
      {planets.map((planet) => {
        const config = sceneConfig.orbit.outerPlanetConfig[planet.name];
        if (!config) return null;

        return (
          <group key={planet.name}>
            <OrbitRing radius={config.radius} variant="transit" />
            <Suspense fallback={null}>
              <Planet
                name={planet.name}
                radius={config.radius}
                longitude={planet.longitude}
                retrograde={planet.retrograde}
                color={config.color}
                size={config.size}
              />
            </Suspense>
          </group>
        );
      })}
    </>
  );
};

const ScenePostEffects: React.FC = () => {
  const isMobile = useMobile();
  const [isComposerReady, setIsComposerReady] = useState(false);

  useEffect(() => {
    // Delay composer mounting by one tick to avoid addPass running during transient WebGL context loss.
    const timeoutId = window.setTimeout(() => {
      setIsComposerReady(true);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, []);

  if (!isComposerReady) {
    return null;
  }

  return (
    <EffectComposer enableNormalPass={false}>
      {!isMobile && (
        <>
          <ChromaticAberration
            offset={new THREE.Vector2(0.0028, 0.0018)}
            blendFunction={BlendFunction.ADD}
            radialModulation={false}
            modulationOffset={0}
          />

          <Glitch
            delay={new THREE.Vector2(3.5, 8.0)}
            duration={new THREE.Vector2(0.05, 0.2)}
            strength={new THREE.Vector2(0.1, 0.2)}
            mode={GlitchMode.SPORADIC}
            active
            ratio={0.1}
          />

          <Scanline
            blendFunction={BlendFunction.OVERLAY}
            density={2.6}
            opacity={0.16}
          />

          <Noise
            blendFunction={BlendFunction.OVERLAY}
            opacity={0.3}
            premultiply
          />
        </>
      )}

      <Vignette eskil={false} offset={0.02} darkness={1.15} />
    </EffectComposer>
  );
};


// Natal Layer
// Composes imported `ZodiacLines` and `ZodiacSign` visuals inside the natal chart shell.
const NatalPlanetMarker: React.FC<{ planet: PlanetData; dotRadius: number; radiusScale?: number }> = ({
  planet,
  dotRadius,
  radiusScale = 1,
}) => {
  const config = sceneConfig.orbit.natalPlanetConfig[planet.name];
  if (!config) return null;

  const position = getDiscPosition(config.radius * radiusScale, planet.longitude);

  return (
    <group position={position.toArray()}>
      <mesh>
        <sphereGeometry args={[dotRadius, 12, 12]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
    </group>
  );
};

const HouseMarkers: React.FC<{ houses: WholeSignHouse[]; natalChartRadius: number }> = ({ houses, natalChartRadius }) => {
  if (!houses.length) return null;

  return (
    <group>
      {houses.map((house) => {
        const markerPosition = getDiscPosition(natalChartRadius * sceneConfig.house.markerRadiusRatio, house.centerLongitude);
        const labelPosition = getDiscPosition(natalChartRadius * sceneConfig.house.labelRadiusRatio, house.centerLongitude);

        return (
          <group key={`house-${house.house}`}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[markerPosition.x, -0.03, markerPosition.z]}>
              <ringGeometry args={[0.12, 0.2, 24]} />
              <meshBasicMaterial
                color={house.house === 1 ? '#FBBF24' : '#F3F0F8'}
                transparent
                opacity={house.house === 1 ? sceneConfig.house.markerOpacity + 0.1 : sceneConfig.house.markerOpacity}
                side={THREE.DoubleSide}
              />
            </mesh>
            <Html
              distanceFactor={9}
              position={[labelPosition.x, sceneConfig.house.labelYOffset, labelPosition.z]}
              center
              zIndexRange={[90, 0]}
            >
              <div className="pointer-events-none px-1.5 py-0.5 rounded-sm bg-comic-black/90 border-[2px] border-black text-[9px] font-black italic tracking-[0.18em] text-[#F3F0F8] shadow-[3px_3px_0px_#111827]">
                H{house.house}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
};

const NatalChartCore: React.FC<{
  natalPlanets: PlanetData[];
  ascendantLongitude: number | null;
  energyField: EnergyFieldState;
  houses: WholeSignHouse[];
  showNatalDots: boolean;
  natalDotRadius: number;
  natalChartRadius: number;
  natalRadiusScale: number;
}> = ({
  natalPlanets,
  ascendantLongitude,
  energyField,
  houses,
  showNatalDots,
  natalDotRadius,
  natalChartRadius,
  natalRadiusScale,
}) => {
  const panelHalftoneTex = useMemo(() => generateHalftoneTexture(256, 1.2, 12, '#D9D3EB'), []);
  const panelInkTex = useMemo(() => generateInkTexture(512, 0.08), []);
  const panelHeavyInkTex = useMemo(() => generateInkTexture(512, 0.14), []);
  const printShift = sceneConfig.visual.print.panelShift;

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, sceneConfig.natalPanel.shadow.y, 0]}
        scale={[sceneConfig.natalPanel.shadow.scaleX, 1, sceneConfig.natalPanel.shadow.scaleZ]}
      >
        <circleGeometry args={[natalChartRadius * sceneConfig.natalPanel.shadow.radiusRatio, 128]} />
        <meshBasicMaterial color="#000000" transparent opacity={sceneConfig.natalPanel.shadow.opacity} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sceneConfig.natalPanel.baseDisc.y, 0]}>
        <circleGeometry args={[natalChartRadius * sceneConfig.natalPanel.baseDisc.radiusRatio, 128]} />
        <meshBasicMaterial color="#070811" transparent opacity={sceneConfig.natalPanel.baseDisc.opacity} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[printShift, sceneConfig.natalPanel.baseDisc.y + 0.002, -printShift]}>
        <circleGeometry args={[natalChartRadius * sceneConfig.natalPanel.baseDisc.radiusRatio * 0.998, 128]} />
        <meshBasicMaterial color={sceneConfig.visual.palette.cyan} transparent opacity={0.045} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-printShift * 0.92, sceneConfig.natalPanel.baseDisc.y + 0.003, printShift * 0.9]}>
        <circleGeometry args={[natalChartRadius * sceneConfig.natalPanel.baseDisc.radiusRatio * 0.998, 128]} />
        <meshBasicMaterial color={sceneConfig.visual.palette.hotPink} transparent opacity={0.04} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sceneConfig.natalPanel.halftoneDisc.y, 0]}>
        <circleGeometry args={[natalChartRadius * sceneConfig.natalPanel.halftoneDisc.radiusRatio, 128]} />
        <meshBasicMaterial
          color="#F5F2FF"
          transparent
          opacity={sceneConfig.natalPanel.halftoneDisc.opacity}
          alphaMap={panelHalftoneTex}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sceneConfig.natalPanel.inkDisc.y, 0]}>
        <circleGeometry args={[natalChartRadius * sceneConfig.natalPanel.inkDisc.radiusRatio, 128]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={sceneConfig.natalPanel.inkDisc.opacity}
          alphaMap={panelInkTex}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sceneConfig.natalPanel.heavyInkDisc.y, 0]}>
        <circleGeometry args={[natalChartRadius * sceneConfig.natalPanel.heavyInkDisc.radiusRatio, 128]} />
        <meshBasicMaterial
          color="#0E0F17"
          transparent
          opacity={sceneConfig.natalPanel.heavyInkDisc.opacity}
          alphaMap={panelHeavyInkTex}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sceneConfig.natalPanel.outerRing.y, 0]}>
        <ringGeometry
          args={[
            natalChartRadius * sceneConfig.natalPanel.outerRing.innerRatio,
            natalChartRadius * sceneConfig.natalPanel.outerRing.outerRatio,
            128,
          ]}
        />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={sceneConfig.natalPanel.outerRing.opacity}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sceneConfig.natalPanel.highlightRing.y, 0]}>
        <ringGeometry
          args={[
            natalChartRadius * sceneConfig.natalPanel.highlightRing.innerRatio,
            natalChartRadius * sceneConfig.natalPanel.highlightRing.outerRatio,
            128,
          ]}
        />
        <meshBasicMaterial
          color="#F8F7FF"
          transparent
          opacity={sceneConfig.natalPanel.highlightRing.opacity}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sceneConfig.natalPanel.fillRing.y, 0]}>
        <ringGeometry
          args={[
            natalChartRadius * sceneConfig.natalPanel.fillRing.innerRatio,
            natalChartRadius * sceneConfig.natalPanel.fillRing.outerRatio,
            128,
          ]}
        />
        <meshBasicMaterial
          color="#F6F3FF"
          transparent
          opacity={sceneConfig.natalPanel.fillRing.opacity}
          side={THREE.DoubleSide}
        />
      </mesh>

      <group position={[0, -0.02, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 9]}>
          <planeGeometry args={[natalChartRadius * 1.4, 0.08]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.05} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 4.8]}>
          <planeGeometry args={[natalChartRadius * 1.2, 0.06]} />
          <meshBasicMaterial color={sceneConfig.visual.palette.hotPink} transparent opacity={0.032} depthWrite={false} />
        </mesh>
      </group>

      <OrbitRing radius={natalChartRadius} variant="natal" />
      <OrbitRing
        radius={natalChartRadius * sceneConfig.energyField.rings.outerRatio}
        variant="natal"
        hideWhiteStroke
      />
      <EnergyFieldStroke
        radius={natalChartRadius * sceneConfig.energyField.rings.outerRatio}
        energyField={energyField}
        opacity={sceneConfig.energyField.rings.outerOpacity}
        energyScale={sceneConfig.energyField.rings.outerScale}
      />
      <OrbitRing
        radius={natalChartRadius * sceneConfig.energyField.rings.innerRatio}
        variant="natal"
        hideWhiteStroke
      />
      <EnergyFieldStroke
        radius={natalChartRadius * sceneConfig.energyField.rings.innerRatio}
        energyField={energyField}
        opacity={sceneConfig.energyField.rings.innerOpacity}
        energyScale={sceneConfig.energyField.rings.innerScale}
      />
      <ZodiacLines radius={natalChartRadius} />
      <HouseMarkers houses={houses} natalChartRadius={natalChartRadius} />

      {zodiacSigns.map((sign, index) => {
        const longitude = index * 30 + 15;
        return (
          <ZodiacSign
            key={`natal-${sign}`}
            name={sign}
            radius={natalChartRadius}
            longitude={longitude}
            index={index}
          />
        );
      })}

      {showNatalDots &&
        natalPlanets.map((planet) => (
          <NatalPlanetMarker
            key={`natal-planet-${planet.name}`}
            planet={planet}
            dotRadius={natalDotRadius}
            radiusScale={natalRadiusScale}
          />
        ))}
      {ascendantLongitude !== null && <AscendantMarker longitude={ascendantLongitude} natalChartRadius={natalChartRadius} />}
    </group>
  );
};


// Ascendant Layer
const AscendantMarker: React.FC<{ longitude: number; natalChartRadius: number }> = ({ longitude, natalChartRadius }) => {
  const start = getDiscPosition(natalChartRadius * sceneConfig.ascendant.markerStartRatio, longitude);
  const end = getDiscPosition(natalChartRadius * sceneConfig.ascendant.markerEndRatio, longitude);
  const labelPos = getDiscPosition(natalChartRadius * sceneConfig.ascendant.markerLabelRatio, longitude);
  const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints([start, end]), [start, end]);
  const line = useMemo(
    () => new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#F8F7FF', transparent: true, opacity: 0.88 })),
    [geometry]
  );

  return (
    <group>
      <primitive object={line} />
      <mesh position={end.toArray()} scale={0.18}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color="#F8F7FF" />
      </mesh>
      <Html distanceFactor={10} position={[labelPos.x, 0.1, labelPos.z]} center zIndexRange={[100, 0]}>
        <div className="pointer-events-none px-2 py-0.5 rounded-sm bg-comic-black border-[2px] border-black text-[10px] font-black italic tracking-[0.2em] text-[#F3F0F8] shadow-[4px_4px_0px_#111827] halftone-bg-light">
          ASC
        </div>
      </Html>
    </group>
  );
};

// Aspect & Energy Layer
const EnergyFieldStroke: React.FC<{
  radius: number;
  energyField: EnergyFieldState;
  opacity: number;
  energyScale: number;
}> = ({ radius, energyField, opacity, energyScale }) => {
  const geometryRef = useRef<THREE.BufferGeometry>(null);
  const materialRef = useRef<THREE.LineBasicMaterial>(null);
  const phaseRef = useRef(Math.random() * Math.PI * 2);
  const lastStepRef = useRef(-1);
  const basePoints = useMemo(() => energyFieldEngine.buildOrbitPoints(radius, true), [radius]);
  const animatedPoints = useMemo(() => basePoints.map((point) => point.clone()), [basePoints]);

  useEffect(() => {
    if (!geometryRef.current) return;
    geometryRef.current.setFromPoints(animatedPoints);
  }, [animatedPoints]);

  useFrame((state) => {
    if (!geometryRef.current || !materialRef.current) return;

    const steppedTime =
      Math.floor(state.clock.elapsedTime * sceneConfig.energyField.fps) / sceneConfig.energyField.fps;
    if (Math.abs(steppedTime - lastStepRef.current) < Number.EPSILON) return;
    lastStepRef.current = steppedTime;

    const phase = phaseRef.current;

    animatedPoints.forEach((point, index) => {
      const angle = (index / sceneConfig.energyField.segments) * Math.PI * 2;
      const baseRadius = basePoints[index].length();
      const radiusOffset = energyFieldEngine.calculateOffset({
        angle,
        index,
        steppedTime,
        phase,
        energyScale,
        energyField,
      });
      const ambientJitter = energyFieldEngine.calculateAmbientJitter({
        angle,
        steppedTime,
        phase,
        energyField,
      });
      const nextRadius = baseRadius + radiusOffset + ambientJitter;
      point.set(nextRadius * Math.cos(angle), 0, -nextRadius * Math.sin(angle));
    });

    geometryRef.current.setFromPoints(animatedPoints);
    geometryRef.current.attributes.position.needsUpdate = true;
    materialRef.current.opacity = opacity + Math.sin(steppedTime * (0.46 + energyField.speed * 0.08) + phase) * 0.05;
  });

  return (
    <line>
      <bufferGeometry ref={geometryRef} />
      <lineBasicMaterial ref={materialRef} color="#F6F3FF" transparent opacity={opacity} />
    </line>
  );
};

const AspectPrimaryBridge: React.FC<{
  points: THREE.Vector3[];
  color: string;
  accent: string;
  opacity: number;
  pulseSpeed: number;
  thickness: number;
  particleScale: number;
  exactness: number;
  eventPulse: number;
  isPeak?: boolean;
}> = ({ points, color, accent, opacity, pulseSpeed, thickness, particleScale, exactness, eventPulse, isPeak = false }) => {
  const groupRef = useRef<THREE.Group>(null);
  const particleRefs = useRef<THREE.Mesh[]>([]);
  const beaconRef = useRef<THREE.Mesh>(null);
  const rippleRef = useRef<THREE.Mesh>(null);

  const curve = useMemo(() => {
    const [start, end] = points;
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 0.55;
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }, [points]);

  const tubeGeometry = useMemo(() => new THREE.TubeGeometry(curve, 48, thickness, 10, false), [curve, thickness]);
  const particleOffsets = useMemo(() => [0.04, 0.19, 0.36, 0.58, 0.79], []);
  const particleMeta = useMemo(
    () => [
      { speed: 0.13, size: 0.12, squash: [1.3, 0.8, 1], opacity: 0.22 },
      { speed: 0.16, size: 0.09, squash: [0.85, 1.25, 1], opacity: 0.18 },
      { speed: 0.18, size: 0.11, squash: [1.2, 0.9, 1], opacity: 0.2 },
      { speed: 0.145, size: 0.08, squash: [0.9, 1.35, 1], opacity: 0.16 },
      { speed: 0.17, size: 0.1, squash: [1.15, 0.85, 1], opacity: 0.19 },
    ],
    []
  );

  useFrame((state) => {
    const pulse = 0.78 + 0.22 * Math.sin(state.clock.elapsedTime * pulseSpeed);
    const eventGlow = eventPulse * (0.68 + 0.32 * Math.sin(state.clock.elapsedTime * (pulseSpeed * 1.12)));
    if (groupRef.current) {
      const tubeMaterial = groupRef.current.children[0] as THREE.Mesh;
      if (tubeMaterial?.material && 'opacity' in tubeMaterial.material) {
        (tubeMaterial.material as THREE.MeshBasicMaterial).opacity =
          opacity * pulse + exactness * (isPeak ? 0.1 : 0.04) * eventGlow;
      }
    }

    if (beaconRef.current) {
      const beaconPulse = 0.55 + 0.45 * Math.sin(state.clock.elapsedTime * (pulseSpeed * 0.92));
      const beaconScale =
        (isPeak ? 0.34 : 0.22) +
        beaconPulse * (isPeak ? 0.18 : 0.08) +
        exactness * (isPeak ? 0.2 : 0.08) * eventGlow;
      beaconRef.current.position.copy(curve.getPoint(0.5));
      beaconRef.current.scale.setScalar(beaconScale);
      const beaconMaterial = beaconRef.current.material as THREE.MeshBasicMaterial;
      beaconMaterial.opacity =
        (isPeak ? 0.18 : 0.08) +
        beaconPulse * (isPeak ? 0.12 : 0.04) +
        exactness * (isPeak ? 0.16 : 0.05) * eventGlow;
    }

    if (rippleRef.current) {
      rippleRef.current.position.copy(curve.getPoint(0.5));
      const rippleScale =
        0.42 + eventGlow * (0.34 + exactness * 0.48) + (isPeak ? exactness * 0.18 : exactness * 0.06);
      rippleRef.current.scale.set(rippleScale * 1.45, 1, rippleScale);
      const rippleMaterial = rippleRef.current.material as THREE.MeshBasicMaterial;
      rippleMaterial.opacity = exactness * (isPeak ? 0.22 : 0.08) * eventGlow;
    }

    particleRefs.current.forEach((particle, index) => {
      if (!particle) return;
      const meta = particleMeta[index];
      const t = (state.clock.elapsedTime * meta.speed + particleOffsets[index]) % 1;
      const position = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const wobble = Math.sin(state.clock.elapsedTime * (pulseSpeed + index)) * 0.035;
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).multiplyScalar(wobble);
      particle.position.copy(position);
      particle.position.add(normal);
      const scale =
        (meta.size + 0.04 * Math.sin(state.clock.elapsedTime * pulseSpeed + index)) *
        particleScale *
        (1 + exactness * 0.16 * eventGlow);
      particle.scale.set(scale * meta.squash[0], scale * meta.squash[1], scale * meta.squash[2]);
      particle.rotation.z = state.clock.elapsedTime * (0.5 + index * 0.15);
    });
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={tubeGeometry}>
        <meshBasicMaterial color={color} transparent opacity={opacity} />
      </mesh>
      {particleOffsets.map((_, index) => (
        <mesh
          key={index}
          ref={(node) => {
            if (node) particleRefs.current[index] = node;
          }}
        >
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshBasicMaterial color={accent} transparent opacity={particleMeta[index].opacity} />
        </mesh>
      ))}
      <mesh ref={beaconRef}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial color={accent} transparent opacity={0.1} />
      </mesh>
      <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.92, 48]} />
        <meshBasicMaterial color={accent} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
};

const AspectConnectionLine: React.FC<{ connection: AspectConnectionData }> = ({ connection }) => {
  const lineMaterialRef = useRef<THREE.Material | null>(null);
  const nodeRefs = useRef<Array<THREE.Mesh | null>>([]);
  const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(connection.points), [connection.points]);
  const tubeCurve = useMemo(() => {
    const [start, end] = connection.points;
    return new THREE.LineCurve3(start, end);
  }, [connection.points]);
  const tubeGeometry = useMemo(
    () => new THREE.TubeGeometry(tubeCurve, 24, Math.max(connection.beamWidth, 0.02), 8, false),
    [connection.beamWidth, tubeCurve]
  );
  const line = useMemo(() => {
    const isPrimary = Boolean(connection.isPrimary);
    const material = isPrimary
      ? new THREE.LineBasicMaterial({
          color: connection.color,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      : new THREE.MeshBasicMaterial({
          color: connection.color,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
    lineMaterialRef.current = material;
    return isPrimary ? new THREE.Line(geometry, material) : new THREE.Mesh(tubeGeometry, material);
  }, [connection.color, connection.isPrimary, geometry, tubeGeometry]);

  useEffect(() => {
    return () => {
      lineMaterialRef.current?.dispose();
      geometry.dispose();
      tubeGeometry.dispose();
    };
  }, [geometry, tubeGeometry]);

  useFrame((state) => {
    const pulse = connection.isPrimary ? 0.76 + 0.24 * Math.sin(state.clock.elapsedTime * connection.pulseSpeed) : 1;
    const eventBoost = connection.eventIntensity * (0.75 + 0.25 * pulse);
    const lineOpacity = connection.isPrimary
      ? connection.opacity *
        (0.22 +
          connection.strength * 0.18 +
          connection.exactness * 0.08 +
          (connection.isPeak ? 0.08 : 0) +
          eventBoost * 0.16)
      : connection.opacity * (0.08 + connection.strength * 0.05 + eventBoost * 0.08);
    const nodeOpacity = connection.isPrimary
      ? 0.06 +
        connection.strength * 0.05 +
        connection.exactness * 0.04 +
        pulse * (connection.isPeak ? 0.06 : 0.04) +
        eventBoost * 0.08
      : 0.02 + connection.strength * 0.025 + eventBoost * 0.04;
    const nodeScale = connection.isPrimary
      ? 0.16 +
        connection.strength * 0.08 +
        connection.exactness * 0.045 +
        pulse * (connection.isPeak ? 0.08 : 0.05) +
        eventBoost * 0.12
      : 0.08 + connection.strength * 0.035 + eventBoost * 0.06;

    if (lineMaterialRef.current && 'opacity' in lineMaterialRef.current) {
      lineMaterialRef.current.opacity = lineOpacity;
    }

    nodeRefs.current.forEach((node) => {
      if (!node) return;
      node.scale.setScalar(nodeScale);
      const material = node.material as THREE.MeshBasicMaterial;
      material.opacity = nodeOpacity;
    });
  });

  return (
    <group>
      <primitive object={line} />
      {connection.points.map((point, idx) => (
        <mesh
          key={`${connection.key}-${idx}`}
          ref={(node) => {
            nodeRefs.current[idx] = node;
          }}
          position={point.toArray()}
          scale={0.01}
        >
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshBasicMaterial color={connection.accent} transparent opacity={0} />
        </mesh>
      ))}
    </group>
  );
};

const AspectConnections: React.FC<{ connections: AspectConnectionData[] }> = ({ connections }) => {
  return (
    <group>
      {connections.map((connection) => (
        <group key={connection.key}>
          {connection.isPrimary && (
            <AspectPrimaryBridge
              points={connection.points}
              color={connection.color}
              accent={connection.accent}
              opacity={connection.opacity}
              pulseSpeed={connection.pulseSpeed}
              thickness={connection.beamWidth}
              particleScale={connection.particleScale}
              exactness={connection.exactness}
              eventPulse={connection.eventIntensity}
              isPeak={connection.isPeak}
            />
          )}
          <AspectConnectionLine connection={connection} />
        </group>
      ))}
    </group>
  );
};

// Interactions
const CameraController = () => {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  const targetPosition = useRef(new THREE.Vector3(0, 8, 15));
  const lookAtTarget = useRef(new THREE.Vector3(0, 0, 0));
  const isZooming = useRef(false);

  useEffect(() => {
    const handleZoom = (e: any) => {
      const { x, y, z, lookAtX, lookAtZ } = e.detail;
      targetPosition.current.set(x, y, z);
      lookAtTarget.current.set(lookAtX, 0, lookAtZ);
      isZooming.current = true;
      if (controlsRef.current) {
        controlsRef.current.autoRotate = false;
      }
    };

    window.addEventListener('zoomToConstellation', handleZoom);
    return () => window.removeEventListener('zoomToConstellation', handleZoom);
  }, []);

  useEffect(() => {
    const resetCamera = () => {
      targetPosition.current.set(0, 8, 15);
      lookAtTarget.current.set(0, 0, 0);
      isZooming.current = true;
    };

    window.addEventListener('resetCamera', resetCamera);
    return () => window.removeEventListener('resetCamera', resetCamera);
  }, []);

  useFrame((state) => {
    if (isZooming.current && controlsRef.current) {
      if (controlsRef.current.active) {
        isZooming.current = false;
        return;
      }

      const lerpFactor = 0.008;
      state.camera.position.lerp(targetPosition.current, lerpFactor);
      controlsRef.current.target.lerp(lookAtTarget.current, lerpFactor);
      controlsRef.current.update();

      if (state.camera.position.distanceTo(targetPosition.current) < 0.1) {
        isZooming.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableZoom={true}
      maxDistance={50}
      minDistance={2}
      autoRotate={false}
      dampingFactor={0.05}
      enableDamping={true}
      rotateSpeed={0.5}
      zoomSpeed={1.2}
      onStart={() => {
        isZooming.current = false;
      }}
    />
  );
};

// Scene Assembly
export const StarOrbit: React.FC = () => {
  const isMobile = useMobile();
  // Scene Assembly: store reads
  const birthDate = useAppStore((state) => state.birthDate);
  const natalPlanets = useAppStore((state) => state.natalPlanets);
  const currentPlanets = useAppStore((state) => state.currentPlanets);
  const ascendantLongitude = useAppStore((state) => state.ascendantLongitude);
  const showAspects = useAppStore((state) => state.showAspects);
  const sunZodiac = useAppStore((state) => state.sunZodiac);
  const setCurrentHouses = useAppStore((state) => state.setCurrentHouses);
  const setShortTips = useAppStore((state) => state.setShortTips);

  // Scene Assembly: derived scene state
  const hasUserIdentity = Boolean(birthDate && sunZodiac && natalPlanets.length > 0);
  const shouldRenderAspects = showAspects && hasUserIdentity;
  const natalRadiusScale = isMobile
    ? sceneConfig.layout.mobileNatalChartRatio / sceneConfig.layout.natalChartRatio
    : 1;
  const natalChartRadius = sceneConfig.layout.natalChartRadius * natalRadiusScale;
  const displayNatalPlanets = natalPlanets.length > 0 ? natalPlanets : currentPlanets;
  const aspectConnections = useMemo(
    () => (shouldRenderAspects ? aspectEngine.buildConnections(currentPlanets, displayNatalPlanets, natalRadiusScale) : []),
    [currentPlanets, displayNatalPlanets, natalRadiusScale, shouldRenderAspects]
  );
  const maxAspectBeamWidth = useMemo(() => {
    const fallback =
      sceneConfig.aspect.bridge.baseBeamWidth +
      sceneConfig.aspect.bridge.strengthBeamWidth +
      sceneConfig.aspect.bridge.scoreBeamWidth;
    const thickest = aspectConnections.reduce((max, connection) => Math.max(max, connection.beamWidth), 0);
    return thickest > 0 ? thickest : fallback;
  }, [aspectConnections]);
  const houseData = useMemo(
    () => calculateWholeSignHouses(ascendantLongitude, currentPlanets),
    [ascendantLongitude, currentPlanets]
  );
  const energyField = useMemo(() => energyFieldEngine.buildState(aspectConnections), [aspectConnections]);

  useEffect(() => {
    setCurrentHouses(houseData.placements);
    setShortTips(buildShortTips(currentPlanets, sunZodiac, houseData.placements));
  }, [currentPlanets, houseData.placements, setCurrentHouses, setShortTips, sunZodiac]);

  return (
    <div className="absolute inset-0 w-full h-full bg-comic-black z-0">
      <MainZodiacBadge />
      <Canvas camera={{ position: [0, 8, 15], fov: 60 }} dpr={isMobile ? [1, 1.5] : [1, 2]}>
        {/* Scene Assembly: environment */}
        {/* Environment and Lighting */}
        <ambientLight intensity={0.16} />
        <directionalLight position={[10, 10, 5]} intensity={0.95} color="#ffffff" />
        <pointLight position={[0, 0, 0]} intensity={0.12} color="#6A0DAD" />
        
        {/* Scene Assembly: primitives */}
        {/* Background Stars with Glitch/Stop-Motion */}
        <GlitchStars />
        
        {/* Center "Earth" marker for geocentric view */}
        <Suspense fallback={null}>
          <Earth />
        </Suspense>

        <SpeedLines />

        {/* Scene Assembly: layered chart */}
        {/* Fixed inner natal chart: about 50% of the full scene diameter */}
        <NatalChartCore
          natalPlanets={displayNatalPlanets}
          ascendantLongitude={ascendantLongitude}
          energyField={energyField}
          houses={houseData.houses}
          showNatalDots={shouldRenderAspects}
          natalDotRadius={maxAspectBeamWidth}
          natalChartRadius={natalChartRadius}
          natalRadiusScale={natalRadiusScale}
        />

        {/* Aspect bridge between natal chart and live transits */}
        {shouldRenderAspects && <AspectConnections connections={aspectConnections} />}

        {/* Transit wheel frame / bi-wheel outer structure */}
        <TransitWheelFrame />

        {/* Dynamic outer transit orbits */}
        <TransitPlanetLayer planets={currentPlanets} />

        {/* Scene Assembly: interactions */}
        {/* Controls */}
        <CameraController />

        {/* Scene Assembly: post effects */}
        {/* Post Processing for Spider-Verse Comic Style - MAX Aggressive */}
        <ScenePostEffects />
      </Canvas>
    </div>
  );
};
