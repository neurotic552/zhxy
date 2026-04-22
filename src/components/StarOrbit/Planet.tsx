import React, { useRef, useState, useEffect, useMemo } from 'react';
import { generateHalftoneTexture, generateInkTexture } from '../../utils/textureGenerator';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { buildAstrologyContext, getZodiacSignFromLongitude } from '../../api/astrology';
import { getFortuneAdvice } from '../../api/openai';

// Mapping planet names to public stable texture URLs
const textureMap: Record<string, string> = {
  '太阳': 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@master/examples/textures/planets/sun.jpg',
  '月亮': 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@master/examples/textures/planets/moon_1024.jpg',
  '水星': 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@master/examples/textures/planets/mercury.jpg',
  '金星': 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@master/examples/textures/planets/venus_surface.jpg',
  '火星': 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@master/examples/textures/planets/mars_1k_color.jpg',
  '木星': 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@master/examples/textures/planets/jupiter.jpg',
  '土星': 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@master/examples/textures/planets/saturn.jpg',
};

interface PlanetProps {
  name: string;
  radius: number;
  longitude: number;
  retrograde: boolean;
  color?: string;
  size?: number;
}

const getLongitudeDistance = (a: number, b: number) => {
  let diff = Math.abs(a - b) % 360;
  if (diff > 180) diff = 360 - diff;
  return diff;
};

const PlanetShortTip: React.FC<{
  name: string;
  longitude: number;
  radius: number;
  size: number;
  text: string;
  allTips: Array<{ planetName: string; longitude: number }>;
  onClick: (e: any) => void;
  isHighlighted: boolean;
}> = ({ name, longitude, radius, size, text, allTips, onClick, isHighlighted }) => {
  const lineGeometryRef = useRef<THREE.BufferGeometry>(null);

  const layout = useMemo(() => {
    const orderedTips = [...allTips].sort((a, b) => a.longitude - b.longitude);
    const currentIndex = orderedTips.findIndex((item) => item.planetName === name);
    const previousTips = orderedTips.slice(0, currentIndex);
    const collisionIndex = previousTips.filter((item) => getLongitudeDistance(item.longitude, longitude) < 22).length;
    const direction = currentIndex % 2 === 0 ? 1 : -1;
    const angleOffsetDeg = 58 + collisionIndex * 30;
    const polarAngle = ((longitude + direction * angleOffsetDeg) * Math.PI) / 180;
    const distanceOffset = size * 1.8;
    const tipScaleRatio = THREE.MathUtils.clamp(radius * 0.009, 0.09, 0.12);
    const visualScale = THREE.MathUtils.clamp(tipScaleRatio / 0.1, 0.9, 1.2);
    const anchor = new THREE.Vector3(
      Math.cos(polarAngle) * distanceOffset,
      0.32 + collisionIndex * 0.05,
      -Math.sin(polarAngle) * distanceOffset
    );
    const lineTarget = new THREE.Vector3(anchor.x * 0.88, anchor.y * 0.72, anchor.z * 0.88);

    return {
      anchor,
      lineTarget,
      visualScale,
    };
  }, [allTips, longitude, name, radius, size]);

  useEffect(() => {
    if (!lineGeometryRef.current) return;
    lineGeometryRef.current.setFromPoints([new THREE.Vector3(0, 0, 0), layout.lineTarget]);
  }, [layout]);

  return (
    <group>
      <line>
        <bufferGeometry ref={lineGeometryRef} />
        <lineBasicMaterial color={isHighlighted ? '#FF2D55' : '#000000'} transparent opacity={1} />
      </line>

      <Html position={layout.anchor.toArray()} center distanceFactor={12} zIndexRange={[110, 0]}>
        <button
          type="button"
          onClick={onClick}
          className={`pointer-events-auto relative min-w-[92px] px-4 py-2 rounded-[999px] border-[4px] border-black text-white font-black italic tracking-[0.12em] shadow-[7px_7px_0px_#000] stepped-transition whitespace-nowrap ${
            isHighlighted ? 'bg-[#FF2D55] shadow-[8px_8px_0px_#00E5FF]' : 'bg-[#0A0A12]'
          }`}
          style={{ transform: `translate3d(0, -50%, 0) scale(${layout.visualScale})` }}
          aria-label={`${name}短提示`}
        >
          <span className="pointer-events-none absolute inset-[3px] rounded-[999px] bg-white/10" />
          <span className="pointer-events-none absolute -top-1 left-4 w-2.5 h-2.5 rotate-12 rounded-sm bg-[#00E5FF]" />
          <span className="pointer-events-none absolute -top-1 right-5 w-2 h-2 -rotate-12 rounded-sm bg-[#FFE600]" />
          <span className={`pointer-events-none absolute -bottom-1 left-6 w-2.5 h-2.5 rotate-45 border-r-[4px] border-b-[4px] border-black ${isHighlighted ? 'bg-[#FF2D55]' : 'bg-[#0A0A12]'}`} />
          <span className="pointer-events-none relative block text-[10px] leading-none text-center drop-shadow-[1px_1px_0px_#000]">{text}</span>
        </button>
      </Html>
    </group>
  );
};

// Stylized Planet with Ink Outlines and Halftone Shading
export const Planet: React.FC<PlanetProps> = ({ name, radius, longitude, retrograde, color = '#ffffff', size = 0.4 }) => {
  // Store Mapping
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const outlineRef = useRef<THREE.Mesh>(null);
  const displayLongitudeRef = useRef(longitude);
  const [hovered, setHovered] = useState(false);
  const inkStrokeScale = useMemo<[number, number, number]>(() => {
    const base = 1.14;
    return [
      base + Math.sin(radius + size) * 0.035,
      base + Math.cos(radius * 0.7) * 0.05,
      base + Math.sin(radius * 1.3) * 0.03,
    ];
  }, [radius, size]);
  const inkStrokeScaleOffset = useMemo<[number, number, number]>(() => {
    const base = 1.09;
    return [
      base + Math.cos(radius + size * 2) * 0.03,
      base + Math.sin(radius * 0.9) * 0.045,
      base + Math.cos(radius * 1.4) * 0.028,
    ];
  }, [radius, size]);

  // Hand-drawn Ink & Halftone textures
  const { halftoneTex, inkTex } = useMemo(() => ({
    halftoneTex: generateHalftoneTexture(128, 2, 8, color), // Dot color matches planet
    inkTex: generateInkTexture(256, 0.5)
  }), [color]);

  const { 
    setSelectedPlanet, 
    updateSelectedPlanetAdvice, 
    appendSelectedPlanetAdvice,
    activeSector,
    isTimelinePlaying,
    timelinePlaybackSpeed,
    isTimelineDragging,
    isMagnified,
    setIsMagnified,
    selectedPlanet,
    setActiveSector,
    shortTips,
  } = useAppStore();

  // Planet Motion
  const sign = getZodiacSignFromLongitude(longitude);
  const isHighlighted = activeSector === sign;
  const currentTip = shortTips.find((tip) => tip.planetName === name);

  const fps = 8;
  const step = 1 / fps;
  const offsetRef = useRef(Math.random() * step);
  const lastTimeRef = useRef(0);

  const playbackSpeedScale = 0.75;

  const planetMotion = {
    getDisplayPosition(displayLongitude: number) {
      const displayAngle = (displayLongitude * Math.PI) / 180;
      return {
        x: radius * Math.cos(displayAngle),
        z: -radius * Math.sin(displayAngle),
      };
    },
    getFollowStrength() {
      return isTimelinePlaying ? (5 + timelinePlaybackSpeed * 1.8) * playbackSpeedScale : 10;
    },
  };

  useEffect(() => {
    if (!groupRef.current) return;
    if (isTimelineDragging || !isTimelinePlaying) {
      displayLongitudeRef.current = longitude;
      const snappedPosition = planetMotion.getDisplayPosition(longitude);
      groupRef.current.position.set(snappedPosition.x, 0, snappedPosition.z);
    }
  }, [longitude, isTimelineDragging, isTimelinePlaying]);

  useFrame((state, delta) => {
    if (isTimelineDragging) {
      displayLongitudeRef.current = longitude;
      if (groupRef.current) {
        const dragPosition = planetMotion.getDisplayPosition(longitude);
        groupRef.current.position.set(dragPosition.x, 0, dragPosition.z);
      }
      return;
    }

    const currentLongitude = displayLongitudeRef.current;
    const deltaLongitude = ((longitude - currentLongitude + 540) % 360) - 180;
    const followStrength = planetMotion.getFollowStrength();
    displayLongitudeRef.current = (currentLongitude + deltaLongitude * Math.min(1, delta * followStrength) + 360) % 360;

    if (groupRef.current) {
      const displayPosition = planetMotion.getDisplayPosition(displayLongitudeRef.current);
      groupRef.current.position.set(displayPosition.x, 0, displayPosition.z);
    }

    const time = state.clock.elapsedTime - offsetRef.current;
    if (time - lastTimeRef.current > step) {
      if (meshRef.current) meshRef.current.rotation.y += 0.05;
      if (outlineRef.current) outlineRef.current.rotation.y += 0.05;
      lastTimeRef.current = time - (time % step);
    }
  });

  // Popup Trigger
  const popupTrigger = {
    closeSelectedPlanet() {
      setSelectedPlanet(null);
      setIsMagnified(false);
      setActiveSector(null);
      window.dispatchEvent(new CustomEvent('resetCamera'));
    },
    openSelectedPlanet() {
      setIsMagnified(true);
      setSelectedPlanet({
        name,
        zodiacSign: sign,
        retrograde,
        advice: null,
        loading: true,
      });
    },
    dispatchZoom() {
      const displayAngle = (displayLongitudeRef.current * Math.PI) / 180;
      const zoomDist = radius * 1.3;
      const targetX = zoomDist * Math.cos(displayAngle);
      const targetZ = -zoomDist * Math.sin(displayAngle);
      const lookAtX = radius * Math.cos(displayAngle);
      const lookAtZ = -radius * Math.sin(displayAngle);
      window.dispatchEvent(new CustomEvent('zoomToConstellation', {
        detail: { x: targetX, y: 3, z: targetZ, lookAtX, lookAtZ }
      }));
    },
    getAdviceContext() {
      const store = useAppStore.getState();
      const basePlanet = store.basePlanets.find(p => p.name === name);
      let deltaLon = 0;

      if (basePlanet) {
        deltaLon = longitude - basePlanet.longitude;
        if (deltaLon > 180) deltaLon -= 360;
        if (deltaLon < -180) deltaLon += 360;
      }

      let notableAspects = '';
      store.currentPlanets.forEach(p => {
        if (p.name !== name) {
          let diff = Math.abs(longitude - p.longitude);
          if (diff > 180) diff = 360 - diff;
          if (diff < 10) notableAspects += `${p.name} (合相) `;
        }
      });

      return {
        timelineOffsetDays: store.timelineOffsetDays,
        deltaLon,
        notableAspects,
        astrologyContext: buildAstrologyContext({
          currentPlanets: store.currentPlanets,
          natalPlanets: store.natalPlanets.length > 0 ? store.natalPlanets : store.currentPlanets,
          ascendantLongitude: store.ascendantLongitude,
          currentHouses: store.currentHouses,
          primaryZodiac: store.userZodiac,
          focusPlanetName: name,
          timelineOffsetDays: store.timelineOffsetDays,
        }),
      };
    },
    async requestAdvice() {
      const { timelineOffsetDays, deltaLon, notableAspects, astrologyContext } = popupTrigger.getAdviceContext();
      let streamed = false;

      const advice = await getFortuneAdvice(
        name,
        sign,
        retrograde,
        false,
        timelineOffsetDays,
        deltaLon,
        notableAspects,
        [],
        astrologyContext,
        {
          onDelta: (delta) => {
            streamed = true;
            appendSelectedPlanetAdvice(delta);
          },
        }
      );

      if (!streamed) {
        updateSelectedPlanetAdvice(advice);
      }
    },
  };

  // Interactions
  const interactions = {
    handlePointerOver(e: any) {
      e.stopPropagation();
      setHovered(true);
      document.body.style.cursor = 'pointer';
    },
    handlePointerOut(e: any) {
      e.stopPropagation();
      setHovered(false);
      document.body.style.cursor = 'auto';
    },
    async handleClick(e: any) {
      e.stopPropagation();

      if (isMagnified && selectedPlanet?.name === name) {
        popupTrigger.closeSelectedPlanet();
        return;
      }

      popupTrigger.openSelectedPlanet();
      popupTrigger.dispatchZoom();
      await popupTrigger.requestAdvice();
    },
  };

  // Visual Rendering
  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} scale={[1.7, 1, 1.25]}>
        <circleGeometry args={[size * 1.45, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      <mesh scale={1.95}>
        <sphereGeometry args={[size, 18, 18]} />
        <meshBasicMaterial color={hovered || isHighlighted ? '#00E5FF' : color} transparent opacity={0.12} />
      </mesh>

      {/* 1. Ink Outline (Bold Black Border) */}
      <mesh ref={outlineRef} scale={inkStrokeScale}>
        <sphereGeometry args={[size, 16, 16]} />
        <meshBasicMaterial color="#000000" side={THREE.BackSide} />
      </mesh>
      <mesh scale={inkStrokeScaleOffset}>
        <sphereGeometry args={[size, 14, 14]} />
        <meshBasicMaterial color="#050505" side={THREE.BackSide} />
      </mesh>

      {/* 2. Main Stylized Planet with Halftone */}
      <mesh
        ref={meshRef}
        onPointerOver={interactions.handlePointerOver}
        onPointerOut={interactions.handlePointerOut}
        onClick={interactions.handleClick}
        scale={hovered ? 1.2 : 1}
      >
        <sphereGeometry args={[size, 32, 32]} />
        <meshPhongMaterial
          color={color}
          flatShading
          map={inkTex} // Hand-drawn ink overlay
        />
        {/* Halftone Overlay Layer */}
        <mesh scale={[1.012, 1.004, 1.016]}>
          <sphereGeometry args={[size, 32, 32]} />
          <meshPhongMaterial 
            transparent 
            opacity={0.52} 
            color="#000000"
            alphaMap={halftoneTex} // Ben-Day dots
            side={THREE.DoubleSide}
          />
        </mesh>
      </mesh>

      <mesh position={[size * 0.9, size * 0.42, size * 0.25]}>
        <sphereGeometry args={[size * 0.18, 10, 10]} />
        <meshBasicMaterial color="#FFE600" transparent opacity={0.95} />
      </mesh>

      <mesh position={[-size * 0.85, -size * 0.5, -size * 0.1]}>
        <sphereGeometry args={[size * 0.14, 10, 10]} />
        <meshBasicMaterial color="#00E5FF" transparent opacity={0.82} />
      </mesh>
      
      {/* Label for the planet with comic-style styling */}
      <Html distanceFactor={15} position={[0, size * 1.5, 0]} center zIndexRange={[100, 0]}>
        <div
          className={`transition-all duration-1500 pointer-events-none px-3 py-1 rounded-sm bg-comic-black border-[3px] border-black text-xs font-black italic tracking-widest text-white shadow-[6px_6px_0px_#000] halftone-bg-light ${
            hovered || isHighlighted ? 'opacity-100 scale-115 shadow-[7px_7px_0px_#22D3EE]' : 'opacity-78 scale-100 shadow-[5px_5px_0px_#1F2937]'
          }`}
          style={{ transform: 'translate3d(0, -50%, 0) skewX(-12deg)' }}
        >
          {name}
        </div>
      </Html>

      {currentTip && (
        <PlanetShortTip
          name={name}
          longitude={longitude}
          radius={radius}
          size={size}
          text={currentTip.text}
          allTips={shortTips.map((tip) => ({ planetName: tip.planetName, longitude: tip.longitude }))}
          onClick={interactions.handleClick}
          isHighlighted={hovered || isHighlighted}
        />
      )}
    </group>
  );
};
