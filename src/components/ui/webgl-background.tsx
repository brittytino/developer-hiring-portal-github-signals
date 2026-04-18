"use client";

import { useTheme } from "next-themes";
import { Canvas, useFrame } from "@react-three/fiber";
import { Points, PointMaterial } from "@react-three/drei";
import { useRef, useMemo } from "react";
import * as THREE from "three";

function ParticleField({ theme }: { theme: string }) {
  const ref = useRef<THREE.Points>(null);
  const color = theme === "dark" ? "#3b82f6" : "#2563eb";
  
  // Create a random sphere of points
  const positions = useMemo(() => {
    const count = 3000;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const radius = 25;
      // eslint-disable-next-line react-hooks/purity
      const theta = 2 * Math.PI * Math.random();
      // eslint-disable-next-line react-hooks/purity
      const phi = Math.acos(2 * Math.random() - 1);
      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
    }
    return pos;
  }, []);

  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.x -= delta / 20;
      ref.current.rotation.y -= delta / 30;
    }
  });

  return (
    <group rotation={[0, 0, Math.PI / 4]}>
      <Points ref={ref} positions={positions} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          color={color}
          size={0.05}
          sizeAttenuation={true}
          depthWrite={false}
          opacity={theme === "dark" ? 0.4 : 0.2}
        />
      </Points>
    </group>
  );
}

export function WebGLBackground() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";

  return (
    <div className="fixed inset-0 z-[-1] pointer-events-none opacity-50 dark:opacity-40 mix-blend-screen dark:mix-blend-plus-lighter">
      <Canvas camera={{ position: [0, 0, 15] }}>
        <ParticleField theme={theme} />
      </Canvas>
    </div>
  );
}
