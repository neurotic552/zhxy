import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';

export const GlitchStars: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);

  // Stepped animation (even slower stop-motion feel at ~0.8fps for 10x reduction)
  const fps = 0.8;
  const step = 1 / fps;

  useFrame((state, delta) => {
    if (groupRef.current) {
      if (state.clock.elapsedTime % step < delta) {
        groupRef.current.rotation.y -= 0.005;
        groupRef.current.rotation.x += 0.001;

        // Occasional random "glitch" jump (less frequent)
        if (Math.random() > 0.99) {
          groupRef.current.position.x = (Math.random() - 0.5) * 3;
          groupRef.current.position.y = (Math.random() - 0.5) * 3;
        } else {
          groupRef.current.position.set(0, 0, 0);
        }
      }
    }
  });

  return (
    <group ref={groupRef}>
      {/* 1. Base stars only: keep the backdrop quiet so the chart remains readable */}
      <Stars radius={150} depth={50} count={2200} factor={3.2} saturation={0.8} fade speed={0} />

      {/* 2. Secondary star fields with slight color offsets for print misregistration */}
      <group position={[1, 0, 0]}>
        <Stars radius={180} depth={80} count={420} factor={4.6} saturation={0.55} fade speed={0} />
      </group>
      <group position={[-1.5, 0.5, -2]}>
        <Stars radius={160} depth={60} count={180} factor={5.2} saturation={1} fade speed={0} />
      </group>
      <group position={[2.2, -0.8, -4]}>
        <Stars radius={170} depth={70} count={160} factor={4.8} saturation={0.2} fade speed={0} />
      </group>
    </group>
  );
};
