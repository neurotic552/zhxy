import React, { useRef, useMemo } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore } from '../../store/useAppStore';
import { buildAstrologyContext } from '../../api/astrology';
import { getFortuneAdvice } from '../../api/openai';
import { constellationData } from '../../api/constellations';
import { getZodiacSignFromLongitude } from '../../api/astrology';
import { generateHalftoneTexture } from '../../utils/textureGenerator';

interface ZodiacSignProps {
  name: string;
  radius: number;
  longitude: number; // Center longitude of the sign
  index: number;     // 0-11 for the sign index
}

export const ZodiacSign: React.FC<ZodiacSignProps> = ({ name, radius, longitude, index }) => {
  const groupRef = useRef<THREE.Group>(null);

  const halftoneTex = useMemo(() => generateHalftoneTexture(128, 2, 8, '#FFFFFF'), []);

  const setSelectedPlanet = useAppStore((state) => state.setSelectedPlanet);
  const selectedPlanet = useAppStore((state) => state.selectedPlanet);
  const updateSelectedPlanetAdvice = useAppStore((state) => state.updateSelectedPlanetAdvice);
  const appendSelectedPlanetAdvice = useAppStore((state) => state.appendSelectedPlanetAdvice);
  const activeSector = useAppStore((state) => state.activeSector);
  const setActiveSector = useAppStore((state) => state.setActiveSector);
  const isMagnified = useAppStore((state) => state.isMagnified);
  const setIsMagnified = useAppStore((state) => state.setIsMagnified);
  const currentPlanets = useAppStore((state) => state.currentPlanets);

  // Convert longitude to radians
  const angle = (longitude * Math.PI) / 180;
  const x = radius * Math.cos(angle);
  const z = -radius * Math.sin(angle);

  const isActive = activeSector === name;
  const isSelected = selectedPlanet?.name === name && isMagnified;

  const handleClick = async (e: any) => {
    e.stopPropagation();
    
    // If already magnified, second click on it should return to star map (Zoom Out)
    if (isMagnified && selectedPlanet?.name === name) {
      setSelectedPlanet(null);
      setIsMagnified(false);
      setActiveSector(null);
      window.dispatchEvent(new CustomEvent('resetCamera'));
      return;
    }

    // First Click: Highlight sector
    if (!isActive) {
      setActiveSector(name);
      return;
    }

    // Second Click: Zoom in and show AI advice
    if (isActive && !isMagnified) {
      setIsMagnified(true);
      
      // Zoom camera towards this constellation
      const zoomDist = radius * 1.3;
      const targetX = zoomDist * Math.cos(angle);
      const targetZ = -zoomDist * Math.sin(angle);
      
      const event = new CustomEvent('zoomToConstellation', {
        detail: { x: targetX, y: 3, z: targetZ, lookAtX: x, lookAtZ: z }
      });
      window.dispatchEvent(event);

      // Find planets in this sector and calculate their relative degrees
      const startLongitude = index * 30;
      const planetsInSector = currentPlanets
        .filter(p => getZodiacSignFromLongitude(p.longitude) === name)
        .map(p => ({
          name: p.name,
          degree: parseFloat(((p.longitude - startLongitude + 360) % 30).toFixed(2))
        }));

      // Set the selected zodiac immediately with loading state
      setSelectedPlanet({
        name,
        zodiacSign: name,
        retrograde: false,
        isZodiac: true,
        advice: null,
        loading: true,
        planetsInSector,
      });

      const timelineOffsetDays = useAppStore.getState().timelineOffsetDays;
      const store = useAppStore.getState();
      const astrologyContext = buildAstrologyContext({
        currentPlanets: store.currentPlanets,
        natalPlanets: store.natalPlanets.length > 0 ? store.natalPlanets : store.currentPlanets,
        ascendantLongitude: store.ascendantLongitude,
        currentHouses: store.currentHouses,
        primaryZodiac: store.userZodiac,
        timelineOffsetDays,
      });

      // Fetch advice from AI with streaming
      let streamed = false;
      const advice = await getFortuneAdvice(
        name, 
        name, 
        false, 
        true, 
        timelineOffsetDays, 
        0, 
        '', 
        planetsInSector,
        astrologyContext,
        {
          onDelta: (delta) => {
            streamed = true;
            appendSelectedPlanetAdvice(delta);
          }
        }
      );

      if (!streamed) {
        updateSelectedPlanetAdvice(advice);
      }
      return;
    }

    // If already magnified, second click on it should do nothing (popup handles back)
  };

  // Generate Constellation Geometry
  const data = constellationData[name];
  const { points, lines } = useMemo(() => {
    if (!data) return { points: [], lines: [] };
    
    const scale = 0.8;
    const pts = data.points.map(([px, py]) => {
      return new THREE.Vector3(
        -px * scale * Math.sin(angle), 
        py * scale, 
        -px * scale * Math.cos(angle)
      );
    });

    const lns: THREE.Vector3[] = [];
    data.lines.forEach(([i, j]) => {
      lns.push(pts[i], pts[j]);
    });

    return { points: pts, lines: lns };
  }, [data, angle]);

  const lineGeometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(lines), [lines]);

  // Float animation with step (8fps)
  const fps = 8;
  const step = 1 / fps;
  const offsetRef = useRef(Math.random() * step);
  const lastTimeRef = useRef(0);

  useFrame((state) => {
    if (groupRef.current && !isMagnified) {
      const time = state.clock.elapsedTime - offsetRef.current;
      if (time - lastTimeRef.current > step) {
        groupRef.current.position.y = Math.sin(time + longitude) * 0.15;
        lastTimeRef.current = time - (time % step);
      }
    }
  });

  return (
    <group>
      {/* Sector Light Blue Halftone Glow (Stage 1) */}
      <mesh 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, -0.1, 0]}
        visible={isActive}
      >
        <ringGeometry 
          args={[0, radius + 1.5, 32, 1, (index * 30 * Math.PI) / 180, (30 * Math.PI) / 180]} 
        />
        <meshBasicMaterial 
          color="#87CEFA" 
          transparent 
          opacity={0.12} 
          side={THREE.DoubleSide} 
          depthWrite={false}
          alphaMap={halftoneTex} // Use halftone for sector glow
        />
      </mesh>

      <group position={[x, 0, z]} ref={groupRef}>
        {/* Outer Ink Border Ring */}
        <mesh rotation={[Math.PI / 2, 0, angle + Math.PI / 2]}>
          <ringGeometry args={[1.08, 1.27, 64]} />
          <meshBasicMaterial 
            color="#000000" 
            transparent 
            opacity={0.96} 
            side={THREE.DoubleSide} 
          />
        </mesh>

        {/* White chart ring */}
        <mesh rotation={[Math.PI / 2, 0, angle + Math.PI / 2]} scale={1.05}>
          <ringGeometry args={[1.13, 1.22, 64]} />
          <meshBasicMaterial 
            color="#F8F7FF" 
            transparent 
            opacity={0.8} 
            side={THREE.DoubleSide} 
          />
        </mesh>

        {/* Violet print glow */}
        <mesh rotation={[Math.PI / 2, 0, angle + Math.PI / 2]} scale={1.11}>
          <ringGeometry args={[1.16, 1.24, 64]} />
          <meshBasicMaterial 
            color="#A855F7" 
            transparent 
            opacity={0.16} 
            side={THREE.DoubleSide} 
          />
        </mesh>

        {/* Constellation Lines (Stylized Ink) */}
        {lines.length > 0 && (
          <primitive object={new THREE.LineSegments(
            lineGeometry, 
            new THREE.LineBasicMaterial({ 
              color: '#B7C8FF', 
              transparent: true, 
              opacity: 0.92,
              linewidth: 2
            })
          )} />
        )}

        {/* Constellation Stars (Halftone dots) */}
        {points.map((pt, idx) => (
          <group key={idx} position={pt}>
            <mesh scale={2.2}>
              <sphereGeometry args={[0.05, 8, 8]} />
              <meshBasicMaterial color="#8EA8FF" transparent opacity={0.22} />
            </mesh>
            <mesh scale={[1.14, 1.04, 1.1]}>
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshBasicMaterial color="#050505" side={THREE.BackSide} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshBasicMaterial color="#B7C8FF" />
            </mesh>
          </group>
        ))}

        {/* Invisible interaction area */}
        <mesh
          onClick={handleClick}
          position={[0, 0, 0]}
        >
          <sphereGeometry args={[1.2, 16, 16]} />
          <meshBasicMaterial color="#000000" transparent opacity={0} />
        </mesh>
        
        {/* Label for the Zodiac Sign */}
        <Html distanceFactor={18} position={[0, 1.5, 0]} center zIndexRange={[100, 0]}>
          <div
            className={`transition-all duration-1500 pointer-events-none px-4 py-2 rounded-sm bg-comic-black border-[3px] border-black text-[16px] font-black italic tracking-[0.18em] text-[#F3F0F8] shadow-[8px_8px_0px_#111827] halftone-bg-light ${
              isActive || isMagnified ? 'opacity-100 scale-123 shadow-[9px_9px_0px_#0F172A]' : 'opacity-95 scale-118 shadow-[8px_8px_0px_#111827]'
            }`}
            style={{ transform: 'translate3d(0, -50%, 0) skewX(-15deg)', textShadow: '0 0 2px rgba(248,247,255,0.32), 0 1px 0 rgba(0,0,0,0.85)' }}
          >
            {name}
          </div>
        </Html>
      </group>
    </group>
  );
};
