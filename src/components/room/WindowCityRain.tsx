import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLanguage } from '../../contexts/LanguageContext';

interface WindowCityRainProps {
  isDay: boolean;
  reducedMotion: boolean;
  isMobile: boolean;
  isWindowView: boolean;
  onWindowClick: () => void;
  onHoverChange: (label: string | null) => void;
}

interface BuildingSpec {
  z: number;
  width: number;
  height: number;
  depth: number;
  x: number;
  windows: { dy: number; dz: number; color: string }[];
  hasAntenna: boolean;
  billboardColor?: string;
}

interface CarSpec {
  laneX: number;
  dir: 1 | -1;
  startZ: number;
  speed: number;
  bodyColor: string;
}

const _dummy = new THREE.Object3D();

export function WindowCityRain({
  isDay,
  reducedMotion,
  isMobile,
  isWindowView,
  onWindowClick,
  onHoverChange,
}: WindowCityRainProps) {
  const { t } = useLanguage();
  const skyMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const rainMeshRef = useRef<THREE.InstancedMesh>(null);
  const carRefs = useRef<(THREE.Group | null)[]>([]);
  const beaconRefs = useRef<(THREE.Mesh | null)[]>([]);
  const skyTarget = useRef(new THREE.Color());

  const rainCount = isMobile ? 75 : 180;

  // Extended full street skyline stretching far left/right so looking out feels vast
  const buildings = useMemo<BuildingSpec[]>(() => {
    const specs: Array<{ z: number; w: number; h: number; x: number; bb?: string }> = [
      { z: -9.8, w: 1.9, h: 6.2, x: -12.6 },
      { z: -7.4, w: 1.6, h: 7.8, x: -13.4, bb: '#20C8E5' },
      { z: -5.3, w: 1.5, h: 5.4, x: -12.2 },
      { z: -3.2, w: 1.8, h: 8.6, x: -13.6, bb: '#7667FF' },
      { z: -1.1, w: 1.6, h: 6.9, x: -12.4 },
      { z: 0.9, w: 1.9, h: 9.1, x: -13.8, bb: '#EC4899' },
      { z: 3.1, w: 1.7, h: 6.1, x: -12.3 },
      { z: 5.2, w: 1.8, h: 7.6, x: -13.2 },
      { z: 7.5, w: 1.7, h: 5.8, x: -12.5 },
      { z: 9.8, w: 2.0, h: 7.2, x: -13.4 },
    ];
    const colors = ['#20C8E5', '#7667FF', '#FDE68A', '#93C5FD', '#F9A8D4'];

    return specs.map((b, idx) => {
      const windows: { dy: number; dz: number; color: string }[] = [];
      const rows = Math.floor(b.h / 0.58);
      for (let r = 1; r < rows; r++) {
        for (let c = -2; c <= 2; c++) {
          const seed = (idx * 37 + r * 13 + (c + 3) * 7) % 11;
          if (seed < 5) {
            windows.push({
              dy: -b.h / 2 + r * 0.56,
              dz: c * 0.28,
              color: colors[seed % colors.length],
            });
          }
        }
      }
      return {
        z: b.z,
        width: b.w,
        height: b.h,
        depth: 1.35,
        x: b.x,
        windows,
        hasAntenna: idx % 2 === 1,
        billboardColor: b.bb,
      };
    });
  }, []);

  const cars = useMemo<CarSpec[]>(
    () => [
      { laneX: -6.5, dir: -1, startZ: 7.5, speed: 3.4, bodyColor: '#2563EB' },
      { laneX: -6.5, dir: -1, startZ: -2.0, speed: 2.9, bodyColor: '#E2E8F0' },
      { laneX: -6.5, dir: -1, startZ: -9.5, speed: 3.6, bodyColor: '#7C3AED' },
      { laneX: -8.5, dir: 1, startZ: -8.0, speed: 3.2, bodyColor: '#EF4444' },
      { laneX: -8.5, dir: 1, startZ: 0.5, speed: 3.7, bodyColor: '#10B981' },
      { laneX: -8.5, dir: 1, startZ: 8.5, speed: 2.8, bodyColor: '#F59E0B' },
    ],
    []
  );

  const stars = useMemo(
    () =>
      Array.from({ length: isMobile ? 40 : 85 }, (_, i) => {
        const s1 = ((i * 73 + 17) % 100) / 100;
        const s2 = ((i * 41 + 29) % 100) / 100;
        return {
          x: -16.8,
          y: 3.4 + s1 * 5.2,
          z: -14 + s2 * 28,
          size: 0.04 + (s1 % 0.05),
        };
      }),
    [isMobile]
  );

  const rainDrops = useMemo(() => {
    return Array.from({ length: rainCount }, (_, i) => {
      const r1 = ((i * 73) % 100) / 100;
      const r2 = ((i * 41) % 100) / 100;
      const r3 = ((i * 19) % 100) / 100;
      return {
        x: -3.55 - r1 * 5.8,
        y: 0.2 + r2 * 4.4,
        z: -6.0 + r3 * 12.0,
        speed: 3.8 + r1 * 2.8,
        length: 0.16 + r2 * 0.18,
      };
    });
  }, [rainCount]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = clock.getElapsedTime();

    skyTarget.current.set(isDay ? '#7CC4F8' : '#060B1A');
    if (skyMatRef.current) {
      skyMatRef.current.color.lerp(skyTarget.current, 1 - Math.exp(-3.5 * dt));
    }

    // Animate street cars smoothly along the road in both lanes
    if (!reducedMotion) {
      carRefs.current.forEach((group, i) => {
        if (!group) return;
        const car = cars[i];
        const span = 26;
        const offset = ((elapsed * car.speed) % span);
        const z = car.dir === 1
          ? ((car.startZ + 13 + offset) % span) - 13
          : 13 - ((13 - car.startZ + offset) % span);
        group.position.z = z;
      });

      // Subtle aviation beacon blink on tall rooftops
      const blink = Math.sin(elapsed * 3.2) > 0.5 ? 2.4 : 0.25;
      beaconRefs.current.forEach((mesh) => {
        if (!mesh) return;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = blink > 1 ? 1 : 0.2;
      });
    }

    // Falling rain outside window
    const mesh = rainMeshRef.current;
    if (!mesh) return;

    for (let i = 0; i < rainDrops.length; i++) {
      const drop = rainDrops[i];
      if (!reducedMotion && !isDay) {
        drop.y -= drop.speed * dt;
        if (drop.y < 0.05) {
          drop.y = 4.6;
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

  const roadBaseY = -0.35;

  return (
    <group name="window-city-rain">
      {/* Window Frame Outer & Mullions */}
      <group position={[-3.26, 1.95, -0.4]}>
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[0.26, 0.09, 2.7]} />
          <meshStandardMaterial color="#0D1324" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[0.06, -0.8, 0]}>
          <boxGeometry args={[0.36, 0.09, 2.76]} />
          <meshStandardMaterial color="#161F38" roughness={0.4} metalness={0.4} />
        </mesh>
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
        {/* Interactive clear window glass (click to stand up & look outside!) */}
        <mesh
          position={[-0.02, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
          onClick={(e) => {
            e.stopPropagation();
            if (!isWindowView) onWindowClick();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (!isWindowView) {
              onHoverChange(t.room.windowView);
              document.body.style.cursor = 'pointer';
            }
          }}
          onPointerOut={() => {
            onHoverChange(null);
            document.body.style.cursor = 'auto';
          }}
        >
          <planeGeometry args={[2.56, 1.56]} />
          <meshStandardMaterial
            color={isDay ? '#E0F2FE' : '#1E2A4A'}
            transparent
            opacity={isWindowView ? 0.08 : isDay ? 0.14 : 0.18}
            roughness={0.12}
            metalness={0.2}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Vast Sky Backdrop outside window */}
      <mesh position={[-17.5, 4.2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[34, 14]} />
        <meshBasicMaterial ref={skyMatRef} color="#060B1A" />
      </mesh>

      {/* Moon (Night) / Sun (Day) */}
      <mesh position={[-16.4, 5.4, -2.5]}>
        <sphereGeometry args={[0.55, 20, 20]} />
        <meshBasicMaterial color={isDay ? '#FEF08A' : '#E2ECFF'} />
      </mesh>

      {/* Night stars */}
      {!isDay &&
        stars.map((s, i) => (
          <mesh key={i} position={[s.x, s.y, s.z]}>
            <sphereGeometry args={[s.size, 6, 6]} />
            <meshBasicMaterial color="#E0E7FF" />
          </mesh>
        ))}

      {/* Day fluffy clouds */}
      {isDay &&
        [-6, -1.5, 3.2, 7.5].map((cz, i) => (
          <group key={i} position={[-15.5, 4.4 + (i % 2) * 0.65, cz]}>
            <mesh scale={[0.8, 0.45, 1.2]}>
              <sphereGeometry args={[0.8, 12, 10]} />
              <meshBasicMaterial color="#F8FAFC" transparent opacity={0.85} />
            </mesh>
            <mesh position={[0, -0.1, 0.7]} scale={[0.7, 0.38, 0.9]}>
              <sphereGeometry args={[0.68, 12, 10]} />
              <meshBasicMaterial color="#F1F5F9" transparent opacity={0.82} />
            </mesh>
          </group>
        ))}

      {/* Street ground, asphalt road, sidewalks & dashed lane markings */}
      <group position={[0, roadBaseY, 0]}>
        {/* Outer base ground */}
        <mesh position={[-10.5, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16, 30]} />
          <meshStandardMaterial color={isDay ? '#64748B' : '#090D18'} roughness={0.95} />
        </mesh>
        {/* Near sidewalk */}
        <mesh position={[-4.55, 0.06, 0]}>
          <boxGeometry args={[2.0, 0.12, 28]} />
          <meshStandardMaterial color={isDay ? '#94A3B8' : '#1E2538'} roughness={0.88} />
        </mesh>
        {/* Far sidewalk */}
        <mesh position={[-10.45, 0.06, 0]}>
          <boxGeometry args={[1.9, 0.12, 28]} />
          <meshStandardMaterial color={isDay ? '#94A3B8' : '#1E2538'} roughness={0.88} />
        </mesh>
        {/* Asphalt 2-lane street */}
        <mesh position={[-7.5, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.0, 28]} />
          <meshStandardMaterial color={isDay ? '#334155' : '#0E1320'} roughness={0.82} />
        </mesh>
        {/* Dashed center road markings */}
        {Array.from({ length: 14 }, (_, i) => -12 + i * 1.9).map((mz) => (
          <mesh key={mz} position={[-7.5, 0.02, mz]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.1, 0.95]} />
            <meshBasicMaterial color="#FDE047" />
          </mesh>
        ))}

        {/* Streetlamps along both sidewalks */}
        {[-9, -5.4, -1.8, 1.8, 5.4, 9].map((lz) =>
          [-5.25, -9.8].map((lx, si) => (
            <group key={`${lz}-${si}`} position={[lx, 0.12, lz]}>
              <mesh position={[0, 1.25, 0]}>
                <cylinderGeometry args={[0.04, 0.06, 2.5, 8]} />
                <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.7} />
              </mesh>
              <mesh position={[si === 0 ? -0.25 : 0.25, 2.48, 0]}>
                <boxGeometry args={[0.52, 0.06, 0.09]} />
                <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
              </mesh>
              <mesh position={[si === 0 ? -0.45 : 0.45, 2.42, 0]}>
                <sphereGeometry args={[0.09, 10, 10]} />
                <meshBasicMaterial color={isDay ? '#E2E8F0' : '#FDE68A'} />
              </mesh>
              {!isDay && si === 0 && (
                <mesh position={[-0.45, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[1.15, 16]} />
                  <meshBasicMaterial color="#FDE68A" transparent opacity={0.12} depthWrite={false} />
                </mesh>
              )}
            </group>
          ))
        )}

        {/* Stylized Street Trees on far sidewalk */}
        {[-7.2, -3.5, 0.2, 3.8, 7.2].map((tz, i) => (
          <group key={i} position={[-10.45, 0.12, tz]}>
            <mesh position={[0, 0.52, 0]}>
              <cylinderGeometry args={[0.09, 0.13, 1.04, 8]} />
              <meshStandardMaterial color="#4A3222" roughness={0.92} />
            </mesh>
            <mesh position={[0, 1.38, 0]}>
              <dodecahedronGeometry args={[0.58, 0]} />
              <meshStandardMaterial color={isDay ? '#16A34A' : '#0F3D3E'} roughness={0.85} />
            </mesh>
          </group>
        ))}

        {/* Animated Passing Street Cars */}
        {cars.map((car, i) => (
          <group
            key={i}
            ref={(el) => {
              carRefs.current[i] = el;
            }}
            position={[car.laneX, 0.24, car.startZ]}
            rotation={[0, car.dir === 1 ? 0 : Math.PI, 0]}
          >
            {/* Main car body */}
            <mesh position={[0, 0.08, 0]}>
              <boxGeometry args={[0.72, 0.26, 1.5]} />
              <meshStandardMaterial color={car.bodyColor} roughness={0.3} metalness={0.55} />
            </mesh>
            {/* Cabin */}
            <mesh position={[0, 0.28, -0.08]}>
              <boxGeometry args={[0.6, 0.22, 0.82]} />
              <meshStandardMaterial color="#0F172A" roughness={0.15} metalness={0.8} />
            </mesh>
            {/* Wheels */}
            {[
              [-0.36, -0.45],
              [0.36, -0.45],
              [-0.36, 0.45],
              [0.36, 0.45],
            ].map(([wx, wz], wi) => (
              <mesh key={wi} position={[wx, -0.08, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.14, 0.14, 0.08, 12]} />
                <meshStandardMaterial color="#090D16" roughness={0.8} />
              </mesh>
            ))}
            {/* Glowing White Headlights (+Z front) */}
            {[-0.22, 0.22].map((hx) => (
              <group key={hx} position={[hx, 0.08, 0.76]}>
                <mesh>
                  <boxGeometry args={[0.14, 0.07, 0.03]} />
                  <meshBasicMaterial color="#FEFCE8" />
                </mesh>
                {!isDay && (
                  <mesh position={[0, -0.04, 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.24, 1.65]} />
                    <meshBasicMaterial color="#FEF08A" transparent opacity={0.16} depthWrite={false} />
                  </mesh>
                )}
              </group>
            ))}
            {/* Glowing Red Taillights (-Z rear) */}
            {[-0.22, 0.22].map((tx) => (
              <mesh key={tx} position={[tx, 0.08, -0.76]}>
                <boxGeometry args={[0.15, 0.07, 0.03]} />
                <meshBasicMaterial color="#EF4444" />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Distant Full City Skyline */}
      {buildings.map((b, i) => (
        <group key={i} position={[b.x, b.height / 2 + roadBaseY, b.z]}>
          <mesh>
            <boxGeometry args={[b.depth, b.height, b.width]} />
            <meshStandardMaterial
              color={isDay ? '#475569' : '#0B1224'}
              roughness={0.86}
              metalness={0.14}
            />
          </mesh>
          {/* Glowing apartment windows */}
          {b.windows.map((win, wi) => (
            <mesh
              key={wi}
              position={[b.depth / 2 + 0.015, win.dy, win.dz]}
              rotation={[0, Math.PI / 2, 0]}
            >
              <planeGeometry args={[0.14, 0.2]} />
              <meshBasicMaterial
                color={isDay ? '#E2E8F0' : win.color}
                transparent
                opacity={isDay ? 0.52 : 0.88}
              />
            </mesh>
          ))}
          {/* Rooftop Neon Billboard */}
          {b.billboardColor && !isDay && (
            <mesh
              position={[b.depth / 2 + 0.03, b.height / 2 - 0.55, 0]}
              rotation={[0, Math.PI / 2, 0]}
            >
              <planeGeometry args={[0.92, 0.34]} />
              <meshBasicMaterial color={b.billboardColor} />
            </mesh>
          )}
          {/* Rooftop Antenna + Blinking Aviation Beacon */}
          {b.hasAntenna && (
            <group position={[0, b.height / 2, 0]}>
              <mesh position={[0, 0.5, 0]}>
                <cylinderGeometry args={[0.02, 0.04, 1.0, 6]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
              <mesh
                ref={(el) => {
                  beaconRefs.current[i] = el;
                }}
                position={[0, 1.02, 0]}
              >
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshBasicMaterial color="#EF4444" transparent opacity={1} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Falling rain streaks across the street */}
      <instancedMesh
        ref={rainMeshRef}
        args={[undefined, undefined, rainCount]}
        visible={!isDay}
        frustumCulled={false}
      >
        <boxGeometry args={[0.012, 1, 0.012]} />
        <meshBasicMaterial color="#7DD3FC" transparent opacity={0.44} />
      </instancedMesh>
    </group>
  );
}
