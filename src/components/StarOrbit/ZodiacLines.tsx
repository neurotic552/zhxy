import React, { useMemo } from 'react';
import * as THREE from 'three';

interface ZodiacLinesProps {
  radius: number;
}

// 避开 TS 将小写 <line> 误判为 SVG 标签，显式作为 R3F intrinsic 使用。
const ThreeLine = 'line' as unknown as React.ElementType;

const ZodiacLines: React.FC<ZodiacLinesProps> = ({ radius }) => {
  // Create geometry for each line at the boundaries (cusps) of the 12 signs (0, 30, 60, ...)
  const lines = useMemo(() => {
    return Array.from({ length: 12 }).map((_, index) => {
      const longitude = index * 30; // Line at the boundary between signs
      const angle = (longitude * Math.PI) / 180;
      const x = radius * Math.cos(angle);
      const z = -radius * Math.sin(angle);
      
      const points = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(x, 0, z)
      ];
      
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      // Essential for dashed lines to render correctly
      const line = new THREE.Line(geometry);
      line.computeLineDistances();
      return { geometry: line.geometry, angle };
    });
  }, [radius]);

  return (
    <group>
      {lines.map((line, idx) => (
        <group key={idx} position={[(Math.sin(idx * 1.7) * 0.012), 0, (Math.cos(idx * 1.3) * 0.012)]}>
          <ThreeLine geometry={line.geometry}>
            <lineBasicMaterial
              color="#000000"
              transparent
              opacity={0.16}
              depthWrite={false}
            />
          </ThreeLine>

          {/* Main ink shadow to keep the wheel readable against the background */}
          <ThreeLine geometry={line.geometry}>
            <lineBasicMaterial
              color="#000000"
              transparent
              opacity={0.36}
              depthWrite={false}
            />
          </ThreeLine>

          <ThreeLine geometry={line.geometry}>
            <lineDashedMaterial 
              color="#000000" 
              transparent 
              opacity={0.84} 
              dashSize={1.0} 
              gapSize={0.08} 
              scale={1}
              depthWrite={false}
              linewidth={4}
            />
          </ThreeLine>

          {/* White chart divider */}
          <ThreeLine geometry={line.geometry}>
            <lineDashedMaterial 
              color="#F6F3FF" 
              transparent 
              opacity={0.82} 
              dashSize={0.78} 
              gapSize={0.12} 
              scale={1}
              depthWrite={false}
            />
          </ThreeLine>

          {/* Violet print accent */}
          <ThreeLine 
            geometry={line.geometry}
            position={[0.004, 0.002, 0]}
          >
            <lineBasicMaterial 
              color="#C084FC" 
              transparent 
              opacity={0.22} 
              depthWrite={false}
            />
          </ThreeLine>

          <ThreeLine
            geometry={line.geometry}
            position={[-0.005, 0.0015, 0.002]}
          >
            <lineDashedMaterial
              color="#22D3EE"
              transparent
              opacity={0.14}
              dashSize={0.24}
              gapSize={0.2}
              scale={1}
              depthWrite={false}
            />
          </ThreeLine>
        </group>
      ))}
    </group>
  );
};

export default ZodiacLines;
