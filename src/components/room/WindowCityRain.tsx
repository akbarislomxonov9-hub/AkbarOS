import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface WindowCityRainProps {
  isDay: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
}

interface BuildingSpec {
  z: number;
  width: number;
  height: number;
  depth: number;
  x: number;
  windows: { dy: number; dz: number; color: string }[];
}

const _dummy = new THREE.Object3D();

export function WindowCityRain({ isDay, reducedMotion, isMobile }: WindowCityRainProps) {
  const skyMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rainMeshRef = useRef<THREE.InstancedMesh>(null);
  const skyTarget = useRef(new THREE.Color());

  const rainCount = isMobile ? 55 : 130;

  const buildings = useMemo<BuildingSpec[]>(() => {
    const specs: { z: number; w: number; h: number; x: number }[] = [
      { z: -2.4, w: 0.72, h: 2.8, x: -5.5 },
      { z: -1.65, w: 0.62, h: 3.6, x: -6.1 },
      { z: -1.05, w: 0.56, h: 2.4, x: -5.3 },
      { z: -0.4, w: 0.78, h: 3.9, x: -6.4 },
      { z: 0.28, w: 0.64, h: 2.95, x: -5.6 },
      { z: 0.95, w: 0.7, h: 3.35, x: -6.0 },
      { z: 1.6, w: 0.8, h: 2.5, x: -5.4 },
    ];
    const colors = ['#20C8E5', '#7667FF', '#FDE68A', '#93C5FD'];

    return specs.map((b, idx) => {
      const windows: { dy: number; dz: number; color: string }[] = [];
      const rows = Math.floor(b.h / 0.36);
      for (let r = 1; r < rows; r++) {
        for (let c = -1; c <= 1; c++) {
          const seed = (idx * 37 + r * 13 + (c + 2) * 7) % 11;
          if (seed < 5) {
            windows.push({
              dy: -b.h / 2 + r * 0.34,
              dz: c * 0.16,
              color: colors[seed % colors.length],
            });
          }
        }
      }
      return {
        z: b.z,
        width: b.w,
        height: b.h,
        depth: 0.65,
        x: b.x,
        windows,
      };
    });
  }, []);

  const rainDrops = useMemo(() => {
    return Array.from({ length: rainCount }, (_, i) => {
      const r1 = ((i * 73) % 100) / 100;
      const r2 = ((i * 41) % 100) / 100;
      const r3 = ((i * 19) % 100) / 100;
      return {
        x: -3.55 - r1 * 1.15,
        y: 0.7 + r2 * 2.5,
        z: -1.65 + r3 * 2.55,
        speed: 3.2 + (r1 * 2.4),
        length: 0.16 + r2 * 0.14,
      };
    });
  }, [rainCount]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    skyTarget.current.set(isDay ? '#88BBEF' : '#090F22');
    if (skyMatRef.current) {
      skyMatRef.current.color.lerp(skyTarget.current, 1 - Math.exp(-3.5 * dt));
    }

    const mesh = rainMeshRef.current;
    if (!mesh) return;

    for (let i = 0; i < rainDrops.length; i++) {
      const drop = rainDrops[i];
      if (!reducedMotion && !isDay) {
        drop.y -= drop.speed * dt;
        if (drop.y < 0.7) {
          drop.y = 3.1;
        }
      }
      _dummy.position.set(drop.x, drop.y, drop.z);
      _dummy.rotation.set(0.08, 0, 0);
      _dummy.scale.set(1, drop.length, 1);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="window-city-rain">
      {/* Window Frame Outer & Mullions */}
      <group position={[-3.26, 1.95, -0.4]}>
        {/* Top frame */}
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[0.26, 0.09, 2.7]} />
          <meshStandardMaterial color="#0D1324" roughness={0.45} metalness={0.5} />
        </mesh>
        {/* Bottom sill */}
        <mesh position={[0.06, -0.8, 0]}>
          <boxGeometry args={[0.36, 0.09, 2.76]} />
          <meshStandardMaterial color="#161F38" roughness={0.4} metalness={0.4} />
        </mesh>
        {/* Vertical sides */}
        <mesh position={[0, 0, -1.3]}>
          <boxGeometry args={[0.26, 1.68, 0.09]} />
          <meshStandardMaterial color="#0D1324" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 1.3]}>
          <boxGeometry args={[0.26, 1.68, 0.09]} />
          <meshStandardMaterial color="#0D1324" roughness={0.45} metalness={0.5} />
        </mesh>
        {/* Center vertical mullion */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.14, 1.56, 0.055]} />
          <meshStandardMaterial color="#10182B" roughness={0.45} metalness={0.5} />
        </mesh>
        {/* Subtle horizontal mullion */}
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.14, 0.045, 2.54]} />
          <meshStandardMaterial color="#10182B" roughness={0.45} metalness={0.5} />
        </mesh>
        {/* Translucent window glass */}
        <mesh position={[-0.02, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.56, 1.56]} />
          <meshStandardMaterial
            color={isDay ? '#E0F2FE' : '#1E2A4A'}
            transparent
            opacity={isDay ? 0.16 : 0.22}
            roughness={0.12}
            metalness={0.2}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Sky Backdrop outside window */}
      <mesh position={[-7.6, 2.1, -0.4]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[8.4, 5.6]} />
        <meshBasicMaterial ref={skyMatRef} color="#090F22" />
      </mesh>

      {/* Moon (Night) / Sun (Day) */}
      <mesh position={[-7.1, 2.95, 0.55]}>
        <sphereGeometry args={[0.24, 16, 16]} />
        <meshBasicMaterial color={isDay ? '#FEF08A' : '#DCE7FF'} />
      </mesh>

      {/* Low-poly city skyline */}
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, b.height / 2 + 0.1, b.z]}>
          <mesh>
            <boxGeometry args={[b.depth, b.height, b.width]} />
            <meshStandardMaterial
              color={isDay ? '#64748B' : '#0E1529'}
              roughness={0.85}
              metalness={0.12}
            />
          </mesh>
          {/* Glowing apartment windows on the side facing the room (+X) */}
          {b.windows.map((win, wi) => (
            <mesh key={wi} position={[b.depth / 2 + 0.01, win.dy, win.dz]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.09, 0.11]} />
              <meshBasicMaterial
                color={isDay ? '#E2E8F0' : win.color}
                transparent
                opacity={isDay ? 0.55 : 0.9}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Falling rain streaks outside window (visible at night) */}
      <instancedMesh
        ref={rainMeshRef}
        args={[undefined, undefined, rainCount]}
        visible={!isDay}
        frustumCulled={false}
      >
        <boxGeometry args={[0.012, 1, 0.012]} />
        <meshBasicMaterial color="#7DD3FC" transparent opacity={0.48} />
      </instancedMesh>
    </group>
  );
}
